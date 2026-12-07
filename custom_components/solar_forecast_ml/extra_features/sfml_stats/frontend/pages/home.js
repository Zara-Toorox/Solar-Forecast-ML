// Solar Command Center — Home Page V17 (Solar Dashboard)
// (C) 2026 Zara-Toorox

const HomePage = ((Vue) => {
const { ref, reactive, computed, onMounted, onUnmounted, watch, nextTick } = Vue;

function getThemeColor(varName, fallback) {
    try {
        const val = getComputedStyle(document.documentElement).getPropertyValue(varName).trim();
        return val || fallback;
    } catch (e) {
        return fallback;
    }
}

const WEATHER_SYMBOLS = {
    'clear-night': '🌙',
    'cloudy': '☁',
    'exceptional': '❕',
    'fog': '🌫',
    'hail': '🧊',
    'lightning': '⚡',
    'lightning-rainy': '⛈',
    'partlycloudy': '⛅',
    'pouring': '🌧',
    'rainy': '🌦',
    'snowy': '❄',
    'snowy-rainy': '🌨',
    'sunny': '☀',
    'windy': '💨',
    'windy-variant': '🌬',
};

function forecastBandColor(errorPercent) {
    if (errorPercent == null || Number.isNaN(errorPercent)) return '#8b949e';
    const error = Math.abs(errorPercent);
    if (error <= 15) return (window.sfmlThemeColor?.("--success") || "#22c55e");
    if (error <= 25) return (window.sfmlThemeColor?.("--solar") || "#eab308");
    if (error <= 35) return (window.sfmlThemeColor?.("--house") || "#f97316");
    return (window.sfmlThemeColor?.("--danger") || "#ef4444");
}

function forecastBandColorFromAccuracy(accuracyPercent) {
    if (accuracyPercent == null || Number.isNaN(accuracyPercent)) return '#8b949e';
    return forecastBandColor(100 - accuracyPercent);
}

function yieldDeviationColor(deviation) {
    if (deviation == null || Number.isNaN(deviation)) return '#8b949e';
    if (deviation >= 0) return deviation > 0 ? (window.sfmlThemeColor?.("--success") || "#22c55e") : (window.sfmlThemeColor?.("--accent") || "#38bdf8");
    return forecastBandColor(deviation);
}

const STATUS_TRANSLATIONS = {
    de: {
        producing: 'Aktiv',
        idle: 'Inaktiv',
        charging: 'Laden',
        discharging: 'Entladen',
        standby: 'Standby',
        grid_import: 'Netzbezug',
        grid_export: 'Einspeisung',
        grid_neutral: 'Neutral',
        home_desc: 'Hausverbrauch',
        solar: 'SOLAR',
        home: 'BEDARF',
        battery: 'AKKU',
        grid: 'NETZ',
        car: 'AUTO',
        peakToday: 'PEAK HEUTE',
        alltime: 'ALLTIME',
        house: 'Haus',
        storage: 'Speicher',
        heatpump: 'Wärmepumpe',
        wallbox: 'Wallbox',
        solarLabel: 'Solar',
        gridLabel: 'Netz',
        chargingCar: 'lädt das Auto',
        ready: 'bereit',
        heating: 'heizt',
        off: 'aus',
        rod: 'Heizstab',
        fromGrid: 'davon aus dem Netz',
        peakTodayLabel: 'Peak heute',
        record: 'Rekord',
        ownSupply: 'Eigenversorgung',
        ownSupplyHint: 'Hausbedarf ohne Netzbezug',
        production: 'Produktion',
        productionHint: 'Erzeugungszeit heute',
        sceneAria: 'Energiefluss am Haus',
    },
    en: {
        producing: 'Active',
        idle: 'Inactive',
        charging: 'Charging',
        discharging: 'Discharging',
        standby: 'Standby',
        grid_import: 'Grid Import',
        grid_export: 'Grid Export',
        grid_neutral: 'Neutral',
        home_desc: 'House Consumption',
        solar: 'SOLAR',
        home: 'DEMAND',
        battery: 'BATTERY',
        grid: 'GRID',
        car: 'CAR',
        peakToday: 'PEAK TODAY',
        alltime: 'ALLTIME',
        house: 'Home',
        storage: 'Storage',
        heatpump: 'Heat pump',
        wallbox: 'Wallbox',
        solarLabel: 'Solar',
        gridLabel: 'Grid',
        chargingCar: 'charging the car',
        ready: 'ready',
        heating: 'heating',
        off: 'off',
        rod: 'Heating rod',
        fromGrid: 'from the grid',
        peakTodayLabel: 'Peak today',
        record: 'Record',
        ownSupply: 'Self-supply',
        ownSupplyHint: 'Home demand without grid import',
        production: 'Production',
        productionHint: 'Generation time today',
        sceneAria: 'Energy flow at the house',
    },
    pl: {
        producing: 'Aktywna',
        idle: 'Nieaktywna',
        charging: 'Ładowanie',
        discharging: 'Rozładowywanie',
        standby: 'Czuwanie',
        grid_import: 'Pobór z sieci',
        grid_export: 'Oddawanie do sieci',
        grid_neutral: 'Neutralny',
        home_desc: 'Zużycie domu',
        solar: 'SOLAR',
        home: 'POBÓR',
        battery: 'AKU',
        grid: 'SIEĆ',
        car: 'AUTO',
        peakToday: 'SZCZYT DZIŚ',
        alltime: 'ALLTIME',
        house: 'Dom',
        storage: 'Magazyn',
        heatpump: 'Pompa ciepła',
        wallbox: 'Wallbox',
        solarLabel: 'Solar',
        gridLabel: 'Sieć',
        chargingCar: 'ładuje auto',
        ready: 'gotowy',
        heating: 'grzeje',
        off: 'wył.',
        rod: 'Grzałka',
        fromGrid: 'z sieci',
        peakTodayLabel: 'Szczyt dziś',
        record: 'Rekord',
        ownSupply: 'Samowystarczalność',
        ownSupplyHint: 'Zużycie domu bez poboru z sieci',
        production: 'Produkcja',
        productionHint: 'Czas produkcji dziś',
        sceneAria: 'Przepływ energii w domu',
    }
};

// Live flow on the photo: anchors measured in the noon image (1672 x 941 px).
const LIVE_FLOW_IMAGES = {
    dawn: '/api/sfml_stats/static/modern/assets/tomorrow-dawn-v1.webp',
    morning: '/api/sfml_stats/static/modern/assets/tomorrow-morning-v1.webp',
    noon: '/api/sfml_stats/static/modern/assets/tomorrow-noon-v1.webp',
    afternoon: '/api/sfml_stats/static/modern/assets/tomorrow-afternoon-v1.webp',
    evening: '/api/sfml_stats/static/modern/assets/tomorrow-evening-v1.webp',
    night: '/api/sfml_stats/static/modern/assets/tomorrow-night-v1.webp',
};
// Pixel offset of each variant against the noon image, measured by edge correlation.
const LIVE_FLOW_OFFSETS = { dawn: [2, -3], morning: [1, 0], noon: [0, 0], afternoon: [-1, 1], evening: [1, -3], night: [2, -3] };
const LIVE_FLOW_ROUTES = {
    solar: [[1044, 418], [1119, 478], [1119, 569]],
    house: [[1094, 636], [998, 631]],
    heatpump: [[1141, 688], [1290, 683]],
    wallbox: [[1094, 692], [860, 698], [852, 690], [505, 690], [505, 622]],
    car: [[505, 650], [492, 672], [470, 668], [452, 652]],
    grid: [[1238, 941], [1138, 716], [1119, 702]],
};

function liveFlowImage(hour) {
    if (hour >= 5 && hour < 7) return 'dawn';
    if (hour >= 7 && hour < 10) return 'morning';
    if (hour >= 10 && hour < 14) return 'noon';
    if (hour >= 14 && hour < 17) return 'afternoon';
    if (hour >= 17 && hour < 20) return 'evening';
    return 'night';
}

function liveFlowPath(points, reverse = false) {
    const list = reverse ? [...points].reverse() : points;
    return 'M ' + list.map((point) => point.join(' ')).join(' L ');
}

function liveFlowWidth(power) {
    return Math.max(4, Math.min(9, 3 + Math.sqrt(Math.abs(power)) / 14));
}

function liveFlowDuration(power) {
    return `${Math.round(Math.max(0.9, 3.2 - Math.abs(power) / 2500) * 100) / 100}s`;
}

const _HomePage = {
    props: {
        liveData: { type: Object, required: true },
        config: { type: Object, default: () => ({}) },
    },
    emits: ['navigate'],

    template: `
    <div class="page page-home">

        <!-- ========== SECTION 1: 3D ISOMETRIC ENERGY FLOW + INFO PANEL ========== -->
        <div class="energy-flow-container" style="min-height: 45vh">
            <div class="chart-header">
                <div style="display:flex; align-items:center; gap:var(--space-sm); flex-wrap:wrap;">
                    <span class="chart-title">{{ $t('home.energyFlow') }}</span>
                    <div class="weather-badges" v-if="infoData.outdoorTemp != null || infoData.outdoorClouds != null">
                        <div class="weather-badge temp-badge" v-if="infoData.outdoorTemp != null" :title="$t('weather.temperature')">
                            <span class="badge-icon">🌡️</span>
                            <span class="badge-val">{{ $n(infoData.outdoorTemp, 1) }}°C</span>
                        </div>
                        <div class="weather-badge clouds-badge" v-if="infoData.outdoorClouds != null" :title="$t('weather.cloudCover')">
                            <span class="badge-icon">{{ getWeatherSymbol(infoData.outdoorCondition, infoData.outdoorClouds) }}</span>
                            <span class="badge-val">{{ $n(infoData.outdoorClouds, 0) }}% {{ $t('weather.cloudCover') }}</span>
                        </div>
                        <div class="weather-badge source-badge" v-if="infoData.outdoorSource === 'forecast'">
                            <span class="badge-val">{{ $t('common.forecast') }}</span>
                        </div>
                        <div
                            v-for="chip in flowStatusChips"
                            :key="chip.entity_id"
                            class="weather-badge flow-status-chip"
                            :class="statusChipClass(chip)"
                            :title="statusChipTitle(chip)"
                        >
                            <span class="badge-val">{{ chip.label }}</span>
                            <span class="badge-chip-value">{{ chip.display }}</span>
                        </div>
                    </div>
                </div>
                <div class="time-badge">
                    <span class="badge-icon">🕒</span>
                    <span class="flow-time">{{ currentTime }}</span>
                </div>
            </div>
            <div class="live-flow">
                <div class="live-flow-stage">
                    <svg class="live-flow-scene" :viewBox="liveFlow.viewBox" preserveAspectRatio="xMidYMid slice" role="img" :aria-label="liveFlow.aria">
                        <defs>
                            <filter id="liveFlowGlow" x="-20%" y="-20%" width="140%" height="140%">
                                <feGaussianBlur stdDeviation="6"/>
                            </filter>
                        </defs>
                        <image :href="liveFlow.image" x="0" y="0" width="1672" height="941" preserveAspectRatio="none"/>
                        <g :transform="liveFlow.offset">
                            <g v-if="liveFlow.socHeight != null" class="live-flow-soc">
                                <rect x="1101" :y="697 - liveFlow.socHeight" width="36" :height="liveFlow.socHeight" rx="3" class="live-flow-soc-fill"/>
                                <rect x="1101" :y="697 - liveFlow.socHeight" width="36" height="3" class="live-flow-soc-edge"/>
                            </g>
                            <g v-for="cable in liveFlow.cables" :key="cable.id">
                                <path :d="cable.d" class="live-flow-track"/>
                                <template v-if="cable.active">
                                    <path :d="cable.d" class="live-flow-glow" :class="'tone-' + cable.tone" :stroke-width="cable.width * 3.2"/>
                                    <path :d="cable.d" class="live-flow-line" :class="'tone-' + cable.tone" :stroke-width="cable.width"/>
                                    <path :d="cable.d" class="live-flow-pulse" :stroke-width="Math.max(2.5, cable.width * 0.55)" :style="{ animationDuration: cable.duration }"/>
                                </template>
                            </g>
                            <circle v-for="port in liveFlow.ports" :key="port.id" :cx="port.x" :cy="port.y" r="7" class="live-flow-port" :class="'tone-' + port.tone"/>
                            <g v-for="item in liveFlow.callouts" :key="item.id" class="live-flow-callout">
                                <path :d="item.leader" class="live-flow-leader"/>
                                <rect :x="item.x" :y="item.y" width="236" height="104" rx="18" class="live-flow-callout-bg"/>
                                <circle :cx="item.x + 26" :cy="item.y + 30" r="8" class="live-flow-dot" :class="'tone-' + item.tone"/>
                                <text :x="item.x + 42" :y="item.y + 36" class="live-flow-callout-label">{{ item.label }}</text>
                                <text :x="item.x + 20" :y="item.y + 72" class="live-flow-callout-value">{{ item.value }}</text>
                                <text :x="item.x + 20" :y="item.y + 95" class="live-flow-callout-sub">{{ item.sub }}</text>
                            </g>
                        </g>
                    </svg>
                </div>
                <div class="live-flow-tiles">
                    <div v-for="item in liveFlow.callouts" :key="'tile-' + item.id" class="live-flow-tile">
                        <span><i :class="'tone-' + item.tone"></i>{{ item.label }}</span>
                        <b>{{ item.value }}</b>
                        <small>{{ item.sub }}</small>
                    </div>
                </div>
                <div class="live-flow-kpis">
                    <div class="live-flow-kpi"><span>{{ localText('peakTodayLabel') }}</span><b>{{ infoData.peakTodayW != null ? fmtW(infoData.peakTodayW) : '--' }}</b><small>{{ infoData.peakTodayTime || '--' }}</small></div>
                    <div class="live-flow-kpi"><span>{{ localText('record') }}</span><b>{{ infoData.peakAlltimeW != null ? fmtW(infoData.peakAlltimeW) : '--' }}</b><small>{{ infoData.peakAlltimeDate || '--' }}</small></div>
                    <div class="live-flow-kpi"><span>{{ localText('ownSupply') }}</span><b>{{ liveFlow.ownSupply != null ? $n(liveFlow.ownSupply, 0) + ' %' : '--' }}</b><small>{{ localText('ownSupplyHint') }}</small></div>
                    <div class="live-flow-kpi"><span>{{ localText('production') }}</span><b>{{ infoData.productionHours ? infoData.productionHours + ' h' : '--' }}</b><small>{{ localText('productionHint') }}</small></div>
                </div>
            </div><!-- /live-flow -->
        </div>

        <section v-if="hubbleView" class="hubble-card" :aria-label="$t('home.hubble.title')">
            <div class="hubble-header">
                <div class="hubble-sensor-ring-container">
                    <svg class="hubble-sensor-ring" viewBox="0 0 100 100">
                        <circle class="ring-bg" cx="50" cy="50" r="40" />
                        <circle class="ring-active" cx="50" cy="50" r="40" :class="hubbleView.moment_key" />
                    </svg>
                    <img class="hubble-persona" :class="{ pulse: hubbleView.is_pulsing }" src="/api/sfml_stats/static/modern/assets/hubble-persona-portrait.jpg" alt="" width="34" height="34">
                </div>
                <div class="hubble-heading">
                    <span class="hubble-kicker">{{ $t('home.hubble.agent') }}</span>
                    <span class="chart-title">{{ hubbleView.title }}</span>
                    <span class="hubble-moment">{{ hubbleView.moment }}</span>
                </div>
                <div
                    v-if="hubbleView.dayBalance"
                    class="hubble-day-balance"
                    :class="hubbleView.dayBalance.dataQuality"
                    :aria-label="$t('home.hubble.dayBalance.aria')"
                >
                    <div class="hubble-day-balance-heading">
                        <span class="hubble-day-balance-title">{{ $t('home.hubble.dayBalance.title') }}</span>
                        <span class="hubble-day-balance-total">
                            <strong>{{ hubbleView.dayBalance.homeConsumption }}</strong>
                            <span>kWh</span>
                        </span>
                    </div>
                    <div class="hubble-day-balance-subtitle">{{ $t('home.hubble.dayBalance.householdDemand') }}</div>
                    <div class="hubble-day-balance-bar" aria-hidden="true">
                        <span
                            v-for="source in hubbleView.dayBalance.activeSources"
                            :key="source.key"
                            class="hubble-day-balance-segment"
                            :class="source.key"
                            :style="{ width: source.percent + '%' }"
                        ></span>
                    </div>
                    <div class="hubble-day-balance-sources">
                        <span v-for="source in hubbleView.dayBalance.sources" :key="source.key" class="hubble-day-balance-source">
                            <span class="hubble-day-balance-dot" :class="source.key"></span>
                            <span class="hubble-day-balance-source-label">{{ source.label }}</span>
                            <strong>{{ source.kwh }} kWh</strong>
                            <span class="hubble-day-balance-percent">{{ source.percent }}%</span>
                        </span>
                    </div>
                </div>
                <div v-if="devOn && hubbleView.systemStatus" class="hubble-system-status" :class="hubbleView.systemStatus.variant">
                    <span class="hubble-system-title">{{ hubbleView.systemStatus.title }}</span>
                    <span class="hubble-system-meta">{{ hubbleView.systemStatus.meta }}</span>
                </div>
            </div>
            <div
                v-if="hubbleView.energyChain"
                class="hubble-energy-chain"
                :class="hubbleView.energyChain.dataQuality"
                :aria-label="$t('home.hubble.energyChain.aria')"
            >
                <div class="hubble-energy-chain-heading">
                    <div>
                        <span class="hubble-energy-chain-kicker">{{ $t('home.hubble.energyChain.title') }}</span>
                        <span class="hubble-energy-chain-subtitle">{{ $t('home.hubble.energyChain.subtitle') }}</span>
                    </div>
                    <span class="hubble-energy-chain-status">{{ hubbleView.energyChain.qualityLabel }}</span>
                </div>
                <div class="hubble-energy-chain-focus">
                    <div class="hubble-energy-chain-converter">
                        <span class="hubble-energy-chain-converter-label">{{ $t('home.hubble.energyChain.conversion') }}</span>
                        <div
                            class="hubble-energy-chain-ring"
                            :style="{ '--chain-progress': hubbleView.energyChain.progress + 'deg' }"
                        >
                            <strong>{{ hubbleView.energyChain.systemEfficiency }}</strong>
                        </div>
                    </div>
                </div>
                <div class="hubble-energy-chain-summary">
                    <div class="hubble-energy-chain-branches">
                        <span class="hubble-energy-chain-branch solar" :class="{ pending: !hubbleView.energyChain.pv.available }">
                            <span>{{ $t('home.hubble.energyChain.pvPath') }}</span>
                            <strong>{{ hubbleView.energyChain.pv.label }}</strong>
                        </span>
                        <span
                            v-if="hubbleView.energyChain.battery"
                            class="hubble-energy-chain-branch battery"
                            :class="{ pending: !hubbleView.energyChain.battery.available }"
                        >
                            <span>{{ $t('home.hubble.energyChain.batteryPath') }}</span>
                            <strong>{{ hubbleView.energyChain.battery.label }}</strong>
                        </span>
                        <span
                            v-if="hubbleView.energyChain.mixed"
                            class="hubble-energy-chain-branch mixed"
                            :class="{ pending: !hubbleView.energyChain.mixed.available }"
                        >
                            <span>{{ $t('home.hubble.energyChain.mixedPath') }}</span>
                            <strong>{{ hubbleView.energyChain.mixed.label }}</strong>
                        </span>
                    </div>
                    <div class="hubble-energy-chain-kpis">
                        <span>
                            <small>{{ $t('home.hubble.energyChain.netAutarky') }}</small>
                            <strong>{{ hubbleView.energyChain.netAutarky }}</strong>
                        </span>
                        <span>
                            <small>
                                {{ $t('home.hubble.energyChain.adjustedAutarky') }}
                                <button
                                    type="button"
                                    class="hubble-metric-help"
                                    :aria-label="$t('home.hubble.energyChain.adjustedAutarkyHelp')"
                                    :data-tooltip="$t('home.hubble.energyChain.adjustedAutarkyHelp')"
                                >i</button>
                            </small>
                            <strong>{{ hubbleView.energyChain.adjustedAutarky }}</strong>
                        </span>
                    </div>
                </div>
            </div>
            <div v-if="devOn" class="hubble-chip-row">
                <span v-for="chip in hubbleView.chips" :key="chip.key" class="hubble-chip" :title="chip.title || null">
                    <span class="hubble-chip-label">{{ chip.label }}</span>
                    <span class="hubble-chip-value">{{ chip.value }}</span>
                </span>
            </div>
            
            <div class="hubble-dialog-row">
                <div class="hubble-dialog-avatar" :class="{ pulse: hubbleView.is_pulsing }" aria-hidden="true">
                    <img class="hubble-dialog-persona" src="/api/sfml_stats/static/modern/assets/hubble-persona-portrait.jpg" alt="" width="108" height="108">
                </div>
                <div class="hubble-speech-bubble">
                    <p class="hubble-lead">{{ hubbleView.lead }}</p>
                    <p v-if="hubbleView.tip" class="hubble-tip">{{ hubbleView.tip }}</p>
                </div>
            </div>

            <div class="hubble-actions" :aria-label="$t('home.hubble.quick.title')">
                <button
                    v-for="action in hubbleView.quickActions"
                    :key="action.key"
                    type="button"
                    class="hubble-action"
                    :class="{ active: hubbleQuestion === action.key }"
                    @click="hubbleQuestion = hubbleQuestion === action.key ? null : action.key"
                >
                    {{ action.label }}
                </button>
                <a
                    :href="handbookUrl"
                    target="_blank"
                    rel="noopener"
                    class="hubble-action docs-link"
                    style="text-decoration: none; display: inline-flex; align-items: center; justify-content: center; gap: 4px;"
                >
                    📖 {{ $t('home.hubble.quick.docs') || 'Handbuch' }}
                </a>
            </div>
            <div v-if="hubbleView.answer" class="hubble-answer">
                <span class="hubble-answer-label">{{ hubbleView.answer.label }}</span>
                <div v-if="devOn && hubbleView.answer.chips" class="hubble-chip-row">
                    <span v-for="chip in hubbleView.answer.chips" :key="chip.key" class="hubble-chip">
                        <span class="hubble-chip-label">{{ chip.label }}</span>
                        <span class="hubble-chip-value">{{ chip.value }}</span>
                    </span>
                </div>
                <template v-if="hubbleView.answer.paragraphs">
                    <p v-for="paragraph in hubbleView.answer.paragraphs" :key="paragraph">{{ paragraph }}</p>
                </template>
                <div v-else-if="hubbleView.answer.isHelpers" class="hubble-helpers-quick-create">
                    <p>{{ hubbleView.answer.text }}</p>
                    <div v-for="c in hubbleView.answer.consumers" :key="c.config_key" class="hubble-helper-action-row">
                        <div class="hubble-helper-info">
                            <span class="hubble-helper-name">{{ getConsumerName(c.config_key) }}</span>
                            <span class="hubble-helper-desc">
                                <span v-if="c.mode === 'sensor'">{{ $t('home.hubble.answer.consumerSensorMode') || 'Nutzt Zählersensor' }}: {{ c.daily_entity_id }}</span>
                                <span v-else>{{ $t('home.hubble.answer.consumerIntegratedMode') || 'Integrierter Leistungssensor' }}: {{ c.power_entity_id }}</span>
                            </span>
                        </div>
                    </div>
                </div>
                <p v-else>{{ hubbleView.answer.text }}</p>
            </div>
            <div v-if="devOn" class="hubble-report-toggle-row">
                <button type="button" class="hubble-toggle" @click="hubbleExpanded = !hubbleExpanded">
                    {{ hubbleExpanded ? $t('home.hubble.reportClose') : $t('home.hubble.reportOpen') }}
                </button>
            </div>
            <div v-if="devOn && hubbleExpanded" class="hubble-details">
                <div class="hubble-story-grid">
                    <template v-for="block in hubbleView.story" :key="block.key">
                        <div v-if="block.type === 'tile'" class="hubble-story-tile" :class="block.key">
                            <div class="hubble-tile-header">
                                <span class="hubble-tile-icon">{{ block.icon }}</span>
                                <span class="hubble-tile-title">{{ block.title }}</span>
                            </div>
                            <div class="hubble-tile-body">
                                <p v-for="p in block.paragraphs" :key="p">{{ p }}</p>
                            </div>
                        </div>
                    </template>
                </div>
                <p class="hubble-updated">{{ hubbleView.updated }}</p>
            </div>
        </section>

        <!-- ========== SECTION 2: PROGNOSE-CHART ========== -->
        <div class="chart-card" style="margin-top: var(--space-lg)">
            <div class="chart-header forecast-card-title-row">
                    <span class="chart-title">{{ $t('home.dayForecastVsActual') }}</span>
                    <span v-if="quality30Sentence" class="public-result-line">{{ quality30Sentence }}</span>
                <div class="day-history-nav">
                    <button class="day-nav-button" type="button" @click="selectPreviousDay" :title="$t('home.previousDay')">&lsaquo;</button>
                    <span class="day-nav-label">{{ selectedDayLabel }}</span>
                    <button class="day-nav-button" type="button" @click="selectNextDay" :disabled="!canSelectNextDay" :title="$t('home.nextDay')">&rsaquo;</button>
                    <button v-if="!isSelectedToday" class="day-nav-today" type="button" @click="selectToday">{{ $t('common.today') }}</button>
                </div>
            </div>
            <!-- Hubble-Vertrauensband: ±Band um die Prognose, Dot-Skala, ein Begleiter-Satz -->
            <div class="hubble-trust-band" :class="'state-' + trustBand.state" role="status" :aria-label="$t('home.trustBand.title')">
                <span class="hubble-trust-dot" :class="trustBand.state" :title="$t('home.trustBand.state.' + trustBand.state)"></span>
                <span class="hubble-trust-title">{{ $t('home.trustBand.title') }}</span>
                <span class="hubble-trust-value" :title="$t('home.trustBand.valueTitle')">{{ trustBand.label }}</span>
                <span v-if="trustBand.bandPct != null" class="hubble-trust-meter" aria-hidden="true">
                    <span class="hubble-trust-meter-band" :style="{ left: trustBand.bandLeft + '%', width: trustBand.bandWidth + '%' }"></span>
                    <span class="hubble-trust-meter-center"></span>
                    <span v-if="trustBand.markerLeft != null" class="hubble-trust-meter-marker" :class="trustBand.state" :style="{ left: trustBand.markerLeft + '%' }"></span>
                </span>
                <span v-if="trustBand.devLabel" class="hubble-trust-dev">{{ trustBand.devLabel }}</span>
                <span class="hubble-trust-sentence">{{ trustBand.sentence }}</span>
            </div>
            <div class="forecast-metrics-wrapper">
                <!-- Links: Qualitätsmetriken (Evaluierung) -->
                <div class="forecast-metrics-column eval-column">
                    <div v-if="todayForecastAccuracyPercent != null" class="metric-badge-card">
                        <span class="metric-badge-icon">🎯</span>
                        <div class="metric-badge-info">
                            <span class="metric-badge-value" :style="{ color: forecastBandColorFromAccuracy(todayForecastAccuracyPercent) }">{{ $n(todayForecastAccuracyPercent, 1) }}%</span>
                            <span class="metric-badge-label">{{ dayQualityLabel }}</span>
                        </div>
                    </div>
                    <div v-if="todayForecastErrorLabel" class="metric-badge-card">
                        <span class="metric-badge-icon">{{ todayForecastErrorIcon }}</span>
                        <div class="metric-badge-info">
                            <span class="metric-badge-value" :style="{ color: yieldDeviationColor(todayForecastErrorPercent) }">{{ todayForecastErrorLabel }}</span>
                            <span class="metric-badge-label">{{ dayErrorLabel }}</span>
                        </div>
                    </div>
                    <div v-if="devOn && todayLearningBasisLabel" class="metric-badge-card">
                        <span class="metric-badge-icon">⏱️</span>
                        <div class="metric-badge-info">
                            <span class="metric-badge-value" style="color: var(--solar, #fbbf24)">{{ todayLearningBasisLabel }}</span>
                            <span class="metric-badge-label">{{ dayLearningBasisLabel }}</span>
                        </div>
                    </div>
                    <div v-if="devOn && todayDiscardedLearningLabel" class="metric-badge-card" :title="todayDiscardedLearningLabel">
                        <span class="metric-badge-icon">🗑️</span>
                        <div class="metric-badge-info">
                            <span class="metric-badge-value" style="color: var(--danger, #f87171)">{{ todayDiscardedLearningLabel }}</span>
                            <span class="metric-badge-label">{{ dayDiscardedLabel }}</span>
                        </div>
                    </div>
                </div>
                <!-- Rechts: Ertragsmetriken (Absolute Werte) -->
                <div class="forecast-metrics-column values-column">
                    <div class="metric-badge-card" :title="$t('home.forecastActualKpiTitle')">
                        <span class="metric-badge-icon">📈</span>
                        <div class="metric-badge-info">
                            <span class="metric-badge-value" style="color: var(--chart-actual, #22c55e)">{{ $n(actualTotal, 1) }} <span class="unit">kWh</span></span>
                            <span class="metric-badge-label">{{ $t('home.forecastActualKpi') }}</span>
                        </div>
                    </div>
                    <div class="metric-badge-card" :title="usesHybridDayTotal ? $t('home.forecastDayKpiHybridTitle') : ''">
                        <span class="metric-badge-icon">📉</span>
                        <div class="metric-badge-info">
                            <span class="metric-badge-value" style="color: var(--chart-forecast, #fbbf24)">{{ $n(forecastDayKpiValue, 1) }} <span class="unit">kWh</span></span>
                            <span class="metric-badge-label">{{ $t('home.forecastDayKpi') }}</span>
                            <span v-if="usesHybridDayTotal" class="metric-badge-label" style="color: var(--accent, #38bdf8)">{{ $t('home.forecastDayKpiHybrid') }}</span>
                        </div>
                    </div>
                    <div v-if="restOfDayForecastTotal != null" class="metric-badge-card" :title="$t('home.restOfDayKpiTitle')">
                        <span class="metric-badge-icon">🔄</span>
                        <div class="metric-badge-info">
                            <span class="metric-badge-value" style="color: var(--accent, #38bdf8)">{{ $n(restOfDayForecastTotal, 1) }} <span class="unit">kWh</span></span>
                            <span class="metric-badge-label">{{ $t('home.restOfDayKpi') }}</span>
                        </div>
                    </div>
                    <div v-if="hasConservativeForecast" class="metric-badge-card">
                        <span class="metric-badge-icon">🔀</span>
                        <div class="metric-badge-info">
                            <span class="metric-badge-value" style="color: var(--accent, #2dd4bf)">{{ $n(conservativeForecastTotal, 1) }} <span class="unit">kWh</span></span>
                            <span class="metric-badge-label">{{ $t('home.conservativeDayKpi') }}</span>
                        </div>
                    </div>
                    <div v-if="devOn" class="metric-badge-card">
                        <span class="metric-badge-icon">↕️</span>
                        <div class="metric-badge-info">
                            <span class="metric-badge-value" :style="{ color: yieldDeviationColor(forecastDeviationKwh) }">{{ forecastDeviationKwhLabel }}</span>
                            <span class="metric-badge-label">{{ $t('home.deviation') }}</span>
                        </div>
                    </div>
                </div>
            </div>
            <div v-if="hasWeatherTrace" class="weather-trace" :class="{ 'has-match-row': devOn }" :aria-label="$t('home.weatherTraceAria')">
                <div class="weather-trace-labels">
                    <span :title="$t('home.expected')">🔮</span>
                    <span :title="$t('home.seen')">👀</span>
                    <span v-if="devOn" :title="$t('home.matchTitle')">🎯</span>
                </div>
                <div class="weather-trace-grid">
                    <template v-for="item in weatherTrace" :key="'weather-' + item.hour">
                        <div class="weather-trace-cell weather-trace-hour">{{ item.hourLabel }}</div>
                        <div class="weather-trace-cell weather-trace-icon" :title="item.expectedTitle">
                            <div class="weather-trace-visual">{{ item.expectedIcon }}</div>
                            <div class="weather-trace-indicators">
                                <span
                                    v-for="indicator in item.expectedIndicators"
                                    :key="'expected-' + item.hour + '-' + indicator.key"
                                    class="weather-trace-indicator"
                                    :class="'level-' + indicator.level"
                                >{{ indicator.label }}</span>
                            </div>
                        </div>
                        <div class="weather-trace-cell weather-trace-icon" :class="{ muted: !item.actualAvailable }" :title="item.actualTitle">
                            <div class="weather-trace-visual">{{ item.actualIcon }}</div>
                            <div class="weather-trace-indicators">
                                <span
                                    v-for="indicator in item.actualIndicators"
                                    :key="'actual-' + item.hour + '-' + indicator.key"
                                    class="weather-trace-indicator"
                                    :class="'level-' + indicator.level"
                                >{{ indicator.label }}</span>
                            </div>
                        </div>
                        <div v-if="devOn" class="weather-trace-cell weather-trace-match-badge" :class="'match-' + item.matchState" :title="item.matchTitle">
                            <span class="match-icon">{{ item.matchIcon }}</span>
                        </div>
                    </template>
                </div>
            </div>
            <div ref="forecastChartEl" class="chart-container" style="height: 35vh; min-height: 280px;"></div>
            <!-- Schatten-Timeline: erstes/letztes Schattenfenster + Dauer, Overlay im Chart -->
            <div v-if="shadowTimeline" class="shadow-timeline" role="note" :aria-label="$t('home.shadowTimeline.title')">
                <span class="shadow-timeline-title">🌥 {{ $t('home.shadowTimeline.title') }}</span>
                <span class="shadow-timeline-item"><span class="shadow-timeline-label">{{ $t('home.shadowTimeline.firstHit') }}</span> {{ shadowTimeline.first }}</span>
                <span class="shadow-timeline-item"><span class="shadow-timeline-label">{{ $t('home.shadowTimeline.lastHit') }}</span> {{ shadowTimeline.last }}</span>
                <span class="shadow-timeline-item"><span class="shadow-timeline-label">{{ $t('home.shadowTimeline.duration') }}</span> {{ shadowTimeline.duration }}</span>
                <span v-if="shadowTimeline.maxLoss > 0" class="shadow-timeline-item"><span class="shadow-timeline-label">{{ $t('home.shadowTimeline.maxLoss') }}</span> −{{ $n(shadowTimeline.maxLoss, 0, 1) }} %</span>
                <span v-if="shadowTimeline.tip" class="shadow-timeline-tip">💡 {{ shadowTimeline.tip }}</span>
            </div>
        </div>

        <!-- ========== SECTION 2b: MEHRTAGESPROGNOSE ========== -->
        <div class="multi-day-forecast" v-if="dailyForecasts.length > 0" style="margin-top: var(--space-lg);">
            <div class="chart-header" style="margin-bottom: var(--space-sm);">
                <span class="chart-title">{{ $t('home.forecastNextDays') }}</span>
            </div>
            <div class="forecast-days-row" style="display:flex; gap:var(--space-md); flex-wrap:wrap;">
                <div v-for="fc in dailyForecasts" :key="fc.type"
                     class="chart-card" style="flex:1; min-width:140px; padding:var(--space-md); text-align:center;">
                    <div style="font-size:0.8rem; color:var(--text-muted); margin-bottom:4px;">{{ fc.label }}</div>
                    <div style="font-size:1.5rem; font-weight:700; color:var(--solar); font-family:var(--font-mono);">
                        {{ $n(fc.kwh, 0, 2) }} kWh
                    </div>
                    <div style="font-size:0.75rem; color:var(--text-muted);">{{ fc.date }}</div>
                </div>
            </div>
        </div>

        <!-- ========== SECTION 3: PANEL-GRUPPEN (IST vs Prognose pro Gruppe) ========== -->
        <div class="panel-groups-section" style="margin-top: var(--space-lg);" v-if="panelGroupsData.available">
            <div class="chart-header" style="margin-bottom: var(--space-md);">
                <span class="chart-title">☀ {{ $t('settings.panelGroups') }}</span>
            </div>
            <div class="panel-groups-grid" :class="'count-' + Object.keys(panelGroupsData.groups || {}).length">
                <div class="chart-card panel-group-chart-card" v-for="(group, groupName) in panelGroupsData.groups" :key="groupName">
                    <div class="chart-header" style="flex-wrap:wrap; gap:6px; margin-bottom: 8px;">
                        <span class="chart-title" style="font-size:0.92rem; font-weight: 700;">☀ {{ groupName }}</span>
                        <div class="pg-stats">
                            <span class="pg-badge actual">
                                {{ fmtKwh(group.actual_total_kwh, 2) }} kWh
                            </span>
                            <span class="pg-badge forecast">
                                {{ fmtKwh(group.prediction_day_kwh ?? group.prediction_total_kwh, 2) }} kWh
                            </span>
                            <span v-if="group.live_only" class="pg-badge neutral">
                                {{ $t('home.panelGroups.liveOnly') }}
                            </span>
                            <span v-if="panelDayProgressPercent(group) != null" class="pg-badge progress" :style="{ color: panelDayProgressColor(group), borderColor: panelDayProgressColor(group) + '33' }" :title="panelDayProgressTitle(group)">
                                {{ $n(panelDayProgressPercent(group), 0) }}%
                            </span>
                        </div>
                    </div>
                    <div v-if="groupHasHourly(group)" class="panel-group-chart" :ref="el => { if (el) pgChartRefs[groupName] = el }"></div>
                    <div v-else class="empty-state">{{ $t('home.panelGroups.liveOnlyText') }}</div>
                    <div v-if="panelGroupMetaLine(group)" class="pg-meta-line" :title="panelGroupMetaTitle(group)">
                        {{ panelGroupMetaLine(group) }}
                    </div>
                </div>
            </div>
        </div>

        <!-- ========== SECTION 4: LIVE PV-PRODUKTION ========== -->
        <div class="chart-card" style="margin-top: var(--space-lg)">
            <div class="chart-header" style="flex-wrap:wrap; gap:6px;">
                <div style="display:flex; align-items:center; gap:var(--space-md)">
                    <span class="chart-title">☀ {{ $t('home.pvPower') }}</span>
                    <span style="color:var(--solar); font-size:1.3rem; font-weight:700; font-family:var(--font-mono)">
                        {{ fmtW(flow.solar_power) }}
                    </span>
                </div>
                <div class="pg-stats">
                    <span style="font-size:0.8rem; color:var(--text-muted); font-family:var(--font-mono)">
                        {{ $t('common.peak') }}: <span style="color:var(--solar)">{{ infoData.peakTodayW ? $n(infoData.peakTodayW, 0) : '--' }} W</span>
                        <span v-if="infoData.peakTodayTime" style="color:var(--text-muted)"> ({{ infoData.peakTodayTime }})</span>
                    </span>
                    <span style="font-size:0.8rem; color:var(--text-muted); font-family:var(--font-mono)">
                        ● {{ currentTime }}
                    </span>
                </div>
            </div>
            <div ref="powerChartEl" class="chart-container" style="height: 28vh; min-height: 220px;"></div>

            <!-- Panel Cards darunter -->
            <div class="panel-live-grid" v-if="panels.length > 0" style="margin-top: var(--space-md);">
                <div class="panel-live-card" v-for="panel in panels" :key="panel.id">
                    <div class="panel-live-icon">☀</div>
                    <div class="panel-live-name">{{ panel.name }}</div>
                    <div class="panel-live-power">
                        {{ panel.power != null ? $n(panel.power, 0) : '0' }}<span class="panel-live-unit"> W</span>
                    </div>
                    <div class="panel-live-peak" v-if="panel.max_today != null" style="font-size: 0.75rem; color: var(--text-muted); margin-top: 4px;">
                        Peak: {{ $n(panel.max_today, 0) }} W
                    </div>
                </div>
            </div>
        </div>

        <div class="chart-card" v-show="hasBatteryChart" style="margin-top: var(--space-lg)">
            <div class="chart-header" style="flex-wrap:wrap; gap:6px;">
                <div style="display:flex; align-items:center; gap:var(--space-md)">
                    <span class="chart-title">🔋 Akku-Ladestand</span>
                    <span style="color:var(--accent, #38bdf8); font-size:1.3rem; font-weight:700; font-family:var(--font-mono)">
                        {{ batteryChartStats.socText }}
                    </span>
                </div>
                <div class="battery-chart-stats">
                    <span>Tief <strong>{{ batteryChartStats.minSocText }}</strong></span>
                    <span>Hoch <strong>{{ batteryChartStats.maxSocText }}</strong></span>
                    <span>Laden <strong class="charge">{{ batteryChartStats.chargeKwh }}</strong></span>
                    <span>Entladen <strong class="discharge">{{ batteryChartStats.dischargeKwh }}</strong></span>
                    <span class="battery-mode" :class="batteryStateClass">{{ batteryStateTextLocal }}</span>
                </div>
                <button type="button" class="sc-home-status" v-if="smartChargingLine" @click="$emit('navigate', 'smart_charging')">
                    <span class="sc-status-ampel" :class="'sc-status-' + smartChargingAmpel" aria-hidden="true"></span>
                    <span class="sc-home-status-copy">
                        <span class="sc-status-line">{{ smartChargingHeadline }}</span>
                        <span class="sc-status-why" v-if="smartChargingWhy">{{ smartChargingWhy }}</span>
                        <span class="sc-status-next" v-if="smartChargingNext">{{ smartChargingNext }}</span>
                    </span>
                    <span v-if="setupIncomplete" class="sc-home-setup-badge">{{ $t('smart_charging.setup.incompleteBadge') }}</span>
                </button>
            </div>
            <div ref="batteryChartEl" class="chart-container battery-chart-container"></div>
        </div>

    </div>
    `,

    setup(props) {
        const t = window.SFMLI18n ? window.SFMLI18n.t : (key) => key;
        const locale = { value: window.SFMLI18n ? window.SFMLI18n.current : 'en' };
        const bcp = (l) => ({ de: 'de-DE', en: 'en-US', pl: 'pl-PL' }[l] || 'en-US');

        // Refs
        const forecastChartEl = ref(null);
        const powerChartEl = ref(null);
        const batteryChartEl = ref(null);
        const sparklineRefs = reactive({});
        let forecastChartInstance = null;
        let powerChartInstance = null;
        let batteryChartInstance = null;
        let resizeHandler = null;
        let chartResizeObserver = null;
        let chartResizeFrame = 0;
        const chartResizeTargets = new WeakMap();
        const pendingChartResizes = new Set();

        const flushChartResizes = () => {
            chartResizeFrame = 0;
            for (const chart of pendingChartResizes) {
                if (!chart?.isDisposed?.()) chart.resize();
            }
            pendingChartResizes.clear();
        };

        const scheduleChartResize = (chart) => {
            if (!chart || chart.isDisposed?.()) return;
            pendingChartResizes.add(chart);
            if (!chartResizeFrame) {
                chartResizeFrame = requestAnimationFrame(flushChartResizes);
            }
        };

        const ensureChartResizeObserver = () => {
            if (chartResizeObserver || !window.ResizeObserver) return;
            chartResizeObserver = new ResizeObserver((entries) => {
                for (const entry of entries) {
                    scheduleChartResize(chartResizeTargets.get(entry.target));
                }
            });
        };

        const observeChartContainer = (element, chart) => {
            if (!element || !chart) return;
            ensureChartResizeObserver();
            if (!chartResizeObserver) return;
            chartResizeTargets.set(element, chart);
            chartResizeObserver.observe(element);
        };

        // Reactive state
        const flow = reactive({
            solar_power: 0,
            home_consumption: 0,
            battery_soc: null,
            battery_power: 0,
            solar_to_house: 0,
            solar_to_battery: 0,
            battery_to_house: 0,
            grid_to_house: 0,
            house_to_grid: 0,
            grid_to_battery: 0,
            withheld: [],
            smartmeter_import: null,
        });

        const consumers = reactive({
            wallbox: null,
            heatpump: null,
            heatingrod: null,
        });

        const panels = ref([]);
        const panelHistory = reactive({});
        const flowStatusChips = ref([]);

        // Panel Groups (IST vs Prognose pro Gruppe)
        const panelGroupsData = reactive({ available: false, groups: {} });
        const pgChartRefs = reactive({});
        const pgChartInstances = {};
        const forecastData = reactive({ hours: [], forecast: [], forecastRaw: [], hybrid: [], hybridAvailable: false, tfs: [], conservative: [], operationalTotal: null, conservativeTotal: null, actual: [], actualRaw: [], cleanEligible: [], confidence: [], ml_pct: [], method: [], temperature: [], radiation: [], clouds: [] });
        const weatherTrace = ref([]);
        const powerData = ref([]);
        const batterySocSensorConfigured = ref(false);
        const dailyForecasts = ref([]);
        const hubble = ref(null);
        const smartChargingStatus = reactive({
            is_cheap: null,
            is_force_price: false,
            decision: 'not_load',
            reason: '',
            enabled: false,
            reserved_future_grid_charge_kwh: 0,
            gpm_available: false,
            is_demo: false,
        });
        const smartChargingSetup = reactive({
            capacityMissing: false,
            switchMissing: false,
            gpmMissing: false,
            gpmDemo: false,
        });

        const localText = (key) => {
            const lang = locale.value;
            const dict = STATUS_TRANSLATIONS[lang] || STATUS_TRANSLATIONS['en'];
            return dict[key] || key;
        };
        const timeContext = reactive({
            timezone: null,
            now: null,
            today: null,
            tomorrow: null,
            current_hour: null,
            current_minute: null,
            current_month: null,
            current_year: null,
            syncedAt: 0,
        });
        function syncTimeContext(payload) {
            const ctx = payload?.time_context;
            if (!ctx) return;
            Object.assign(timeContext, ctx, { syncedAt: Date.now() });
        }
        const localDateKey = (date = null) => {
            if (!date && timeContext.today) return timeContext.today;
            date = date || new Date();
            const y = date.getFullYear();
            const m = String(date.getMonth() + 1).padStart(2, '0');
            const d = String(date.getDate()).padStart(2, '0');
            return `${y}-${m}-${d}`;
        };
        const haCurrentHour = () => {
            const hour = Number(timeContext.current_hour);
            return Number.isFinite(hour) ? hour : new Date().getHours();
        };
        function formatHaTime(value, options = { hour: '2-digit', minute: '2-digit' }) {
            if (!value) return '';
            const date = value instanceof Date ? value : new Date(value);
            if (Number.isNaN(date.getTime())) return '';
            return new Intl.DateTimeFormat(bcp(locale.value), {
                ...options,
                timeZone: timeContext.timezone || undefined,
            }).format(date);
        }
        function formatHaDateOnly(value, options = { day: '2-digit', month: '2-digit' }) {
            if (!value) return '';
            const date = value instanceof Date ? value : new Date(String(value).length === 10 ? `${value}T12:00:00` : value);
            if (Number.isNaN(date.getTime())) return '';
            return new Intl.DateTimeFormat(bcp(locale.value), {
                ...options,
                timeZone: timeContext.timezone || undefined,
            }).format(date);
        }
        function currentHaInstant() {
            if (!timeContext.now) return new Date();
            const base = new Date(timeContext.now);
            if (Number.isNaN(base.getTime())) return new Date();
            const elapsed = timeContext.syncedAt ? Date.now() - timeContext.syncedAt : 0;
            return new Date(base.getTime() + elapsed);
        }
        const selectedDate = ref(null);
        const selectedDateKey = computed(() => selectedDate.value || localDateKey());
        const isSelectedToday = computed(() => selectedDateKey.value === localDateKey());
        const canSelectNextDay = computed(() => selectedDateKey.value < localDateKey());
        const dateKeyToLocalNoon = (dateKey) => new Date(`${dateKey}T12:00:00`);
        const shiftDateKey = (dateKey, days) => {
            const date = dateKeyToLocalNoon(dateKey);
            date.setDate(date.getDate() + days);
            return localDateKey(date);
        };
        const selectedDayLabel = computed(() => {
            const key = selectedDateKey.value;
            if (key === localDateKey()) return t('common.today');
            if (key === shiftDateKey(localDateKey(), -1)) return t('common.yesterday');
            return formatHaDateOnly(key, { weekday: 'short', day: '2-digit', month: '2-digit' });
        });
        const selectedDayCurrentHour = () => (isSelectedToday.value ? haCurrentHour() : 23);
        async function reloadSelectedDayData() {
            forecastChartInstance?.clear();
            powerChartInstance?.clear();
            batteryChartInstance?.clear();
            for (const chart of Object.values(pgChartInstances)) {
                if (chart) chart.dispose();
            }
            Object.keys(pgChartInstances).forEach((key) => { delete pgChartInstances[key]; });
            panelGroupsData.available = false;
            panelGroupsData.groups = {};
            await Promise.allSettled([
                loadForecastData(),
                loadPowerHistory(),
                loadPanelGroups(),
            ]);
        }
        function selectPreviousDay() {
            selectedDate.value = shiftDateKey(selectedDateKey.value, -1);
            reloadSelectedDayData();
        }
        function selectNextDay() {
            if (!canSelectNextDay.value) return;
            selectedDate.value = shiftDateKey(selectedDateKey.value, 1);
            reloadSelectedDayData();
        }
        function selectToday() {
            selectedDate.value = localDateKey();
            reloadSelectedDayData();
        }
        const valueOrZero = (value) => value ?? 0;
        const fmtKwh = (value, digits = 2) => window.SFMLI18n.formatNumber(valueOrZero(value), digits);
        const groupHasHourly = (group) => Array.isArray(group?.hourly) && group.hourly.length > 0;
        const finiteNumber = (value) => {
            const number = Number(value);
            return Number.isFinite(number) ? number : null;
        };
        const formatPanelPercent = (value, digits = 0) => {
            const number = finiteNumber(value);
            return number == null ? null : window.SFMLI18n.formatNumber(number, digits);
        };
        const panelDayProgressPercent = (group) => {
            const provided = finiteNumber(group?.day_progress_percent);
            if (provided != null) return provided;
            const actual = finiteNumber(group?.actual_total_kwh);
            const forecast = finiteNumber(group?.prediction_day_kwh ?? group?.prediction_total_kwh);
            if (actual == null || forecast == null || forecast <= 0) return null;
            return (actual / forecast) * 100;
        };
        const panelDayProgressColor = (group) => {
            const progress = panelDayProgressPercent(group);
            if (progress == null) return '#8b949e';
            if (progress >= 100) return (window.sfmlThemeColor?.("--success") || "#22c55e");
            if (progress >= 70) return (window.sfmlThemeColor?.("--solar") || "#fbbf24");
            if (progress >= 35) return (window.sfmlThemeColor?.("--accent") || "#38bdf8");
            return '#8b949e';
        };
        const panelDayProgressTitle = (group) => {
            const actual = fmtKwh(group?.actual_total_kwh, 2);
            const forecast = fmtKwh(group?.prediction_day_kwh ?? group?.prediction_total_kwh, 2);
            return t('home.panelGroups.dayProgressTitle', { actual, forecast });
        };
        const panelGroupMetaParts = (group) => {
            if (!group || group.live_only) return [];
            const parts = [];
            const forecastUntilNow = finiteNumber(group.prediction_until_now_kwh);
            if (forecastUntilNow != null && forecastUntilNow > 0) {
                parts.push(t('home.panelGroups.forecastSoFarShort', {
                    value: fmtKwh(forecastUntilNow, 2),
                }));
            }
            const hitUntilNow = formatPanelPercent(group.forecast_until_now_accuracy_percent);
            if (hitUntilNow != null) {
                parts.push(t('home.panelGroups.hitSoFarShort', { value: hitUntilNow }));
            }
            const cleanAccuracy = formatPanelPercent(group.clean_accuracy_percent ?? group.accuracy_percent);
            if (cleanAccuracy != null) {
                parts.push(t('home.panelGroups.cleanAccuracyShort', { value: cleanAccuracy }));
            }
            const cleanHours = finiteNumber(group.clean_hours_count);
            const elapsedHours = finiteNumber(group.elapsed_hours_count);
            if (devOn.value && cleanHours != null && elapsedHours != null && elapsedHours > 0) {
                parts.push(t('home.panelGroups.learningBasisShort', {
                    clean: window.SFMLI18n.formatNumber(cleanHours, 0),
                    elapsed: window.SFMLI18n.formatNumber(elapsedHours, 0),
                }));
            }
            const excludedHours = finiteNumber(group.excluded_hours_count);
            if (devOn.value && excludedHours != null && excludedHours > 0) {
                parts.push(t('home.panelGroups.discardedShort', { value: window.SFMLI18n.formatNumber(excludedHours, 0) }));
            }
            return parts;
        };
        const panelGroupMetaLine = (group) => panelGroupMetaParts(group).join(' · ');
        const panelGroupMetaTitle = (group) => panelGroupMetaLine(group);
        const statusChipClass = (chip) => {
            if (!chip?.available) return 'unavailable';
            if (chip.active === true) return 'active';
            if (chip.active === false) return 'inactive';
            return chip.source === 'SFML' ? 'sfml' : 'stats';
        };
        const statusChipTitle = (chip) => {
            if (!chip) return '';
            const parts = [chip.label, chip.source, chip.entity_id].filter(Boolean);
            return parts.join(' · ');
        };

        const batteryPowerText = computed(() => {
            const p = Number(flow.battery_power) || 0;
            if (p === 0) return '0 W';
            return fmtW(Math.abs(p));
        });

        const batteryStateTextLocal = computed(() => {
            const p = Number(flow.battery_power) || 0;
            if (p > 10) return localText('charging');
            if (p < -10) return localText('discharging');
            return localText('standby');
        });

        const batteryStateClass = computed(() => {
            const p = Number(flow.battery_power) || 0;
            if (p > 10) return 'charging';
            if (p < -10) return 'discharging';
            return 'idle';
        });

        const hasBatteryChart = computed(() => (
            batterySocSensorConfigured.value
            && (
                (isSelectedToday.value && flow.battery_soc != null)
                || powerData.value.some((point) => point.battery_soc != null)
            )
        ));

        function powerPointTimeMs(point) {
            const raw = point?.local_timestamp || point?.timestamp || point?.time;
            if (!raw) return null;
            const timestamp = new Date(raw).getTime();
            return Number.isFinite(timestamp) ? timestamp : null;
        }

        function integratePowerKwh(data, selector) {
            let total = 0;
            for (let i = 1; i < data.length; i += 1) {
                const previousTime = powerPointTimeMs(data[i - 1]);
                const currentTimeMs = powerPointTimeMs(data[i]);
                if (previousTime == null || currentTimeMs == null || currentTimeMs <= previousTime) continue;
                const hours = Math.min((currentTimeMs - previousTime) / 3600000, 0.5);
                total += Math.max(0, Number(selector(data[i - 1])) || 0) * hours / 1000;
            }
            return total;
        }

        const batteryChartStats = computed(() => {
            const data = powerData.value || [];
            const charge = integratePowerKwh(
                data,
                (point) => (Number(point.solar_to_battery) || 0) + (Number(point.grid_to_battery) || 0),
            );
            const chargeUnknown = data.some((point) => point.grid_to_battery === null);
            const chargeText = `${window.SFMLI18n.formatNumber(charge, 2)} kWh`;
            const discharge = integratePowerKwh(data, (point) => point.battery_to_house);
            const socPoint = [...data].reverse().find((point) => point.battery_soc != null);
            const soc = isSelectedToday.value
                ? (flow.battery_soc ?? socPoint?.battery_soc ?? null)
                : (socPoint?.battery_soc ?? null);
            const socValues = data
                .map((point) => Number(point.battery_soc))
                .filter((value) => Number.isFinite(value) && value >= 0 && value <= 100);
            if (isSelectedToday.value && flow.battery_soc != null) {
                const currentSoc = Number(flow.battery_soc);
                if (Number.isFinite(currentSoc) && currentSoc >= 0 && currentSoc <= 100) {
                    socValues.push(currentSoc);
                }
            }
            const minSoc = socValues.length ? Math.min(...socValues) : null;
            const maxSoc = socValues.length ? Math.max(...socValues) : null;

            return {
                socText: soc == null ? '--' : `${window.SFMLI18n.formatNumber(Number(soc), 0)}%`,
                minSocText: minSoc == null ? '--' : `${window.SFMLI18n.formatNumber(minSoc, 0)}%`,
                maxSocText: maxSoc == null ? '--' : `${window.SFMLI18n.formatNumber(maxSoc, 0)}%`,
                chargeKwh: !chargeUnknown ? chargeText : charge > 0 ? `≥ ${chargeText}` : '--',
                dischargeKwh: `${window.SFMLI18n.formatNumber(discharge, 2)} kWh`,
            };
        });

        const gridImportW = computed(() => (
            flow.withheld.includes('grid_to_house')
                ? flow.smartmeter_import
                : Number(flow.grid_to_house || 0) + Number(flow.grid_to_battery || 0)
        ));

        const gridUnknown = computed(() => (
            gridImportW.value === null
            || (flow.withheld.includes('house_to_grid') && gridImportW.value <= 10)
        ));

        const gridPowerAbsText = computed(() => {
            const importW = gridImportW.value;
            const exportW = Number(flow.house_to_grid || 0);
            if (exportW > 10) return fmtW(exportW);
            if (importW > 10) return fmtW(importW);
            if (gridUnknown.value) return '--';
            return '0 W';
        });

        const gridStateTextLocal = computed(() => {
            const importW = gridImportW.value;
            const exportW = Number(flow.house_to_grid || 0);
            if (exportW > 10) return localText('grid_export');
            if (importW > 10) return localText('grid_import');
            if (gridUnknown.value) return '--';
            return localText('grid_neutral');
        });

        const gridStateColorClass = computed(() => {
            const importW = gridImportW.value;
            const exportW = Number(flow.house_to_grid || 0);
            if (exportW > 10) return 'export';
            if (importW > 10) return 'import';
            return 'idle';
        });

        const liveFlowNarrow = ref(false);
        let liveFlowMedia = null;
        const syncLiveFlowNarrow = () => { liveFlowNarrow.value = Boolean(liveFlowMedia?.matches); };

        const liveFlow = computed(() => {
            const hour = Number(formatHaTime(new Date(workflowClockNow.value), { hour: '2-digit', hourCycle: 'h23' }));
            const image = liveFlowImage(Number.isFinite(hour) ? hour : new Date(workflowClockNow.value).getHours());
            const [dx, dy] = LIVE_FLOW_OFFSETS[image];
            const solarW = Math.max(0, Number(flow.solar_power) || 0);
            const homeW = Math.max(0, Number(flow.home_consumption) || 0);
            const batteryW = Number(flow.battery_power) || 0;
            const soc = flow.battery_soc != null && Number.isFinite(Number(flow.battery_soc)) ? Number(flow.battery_soc) : null;
            const hasBattery = soc != null || Math.abs(batteryW) > 10;
            const importW = Number(gridImportW.value) || 0;
            const exportW = Number(flow.house_to_grid) || 0;
            const gridKnown = !gridUnknown.value;
            const heatpump = consumers.heatpump?.configured ? consumers.heatpump : null;
            const wallbox = consumers.wallbox?.configured ? consumers.wallbox : null;
            const rod = consumers.heatingrod?.configured ? consumers.heatingrod : null;
            const heatpumpW = Math.max(0, Number(heatpump?.power) || 0);
            const wallboxW = Math.max(0, Number(wallbox?.power) || 0);
            const cable = (id, points, power, tone, reverse = false) => ({
                id,
                power,
                d: liveFlowPath(points, reverse),
                active: power > 10,
                tone,
                width: liveFlowWidth(power),
                duration: liveFlowDuration(power),
            });
            const gridTone = exportW > 10 ? 'export' : 'import';
            const cables = [
                cable('solar', LIVE_FLOW_ROUTES.solar, solarW, 'solar'),
                cable('house', LIVE_FLOW_ROUTES.house, homeW, 'house'),
                cable('grid', LIVE_FLOW_ROUTES.grid, exportW > 10 ? exportW : gridKnown ? importW : 0, gridTone, exportW > 10),
            ];
            const ports = [
                { id: 'solar', x: 1044, y: 418, tone: 'solar' },
                { id: 'house', x: 998, y: 631, tone: 'house' },
                { id: 'grid', x: 1238, y: 941, tone: gridTone },
            ];
            const grid = gridPowerAbsText.value;
            const callouts = [
                { id: 'solar', tone: 'solar', label: localText('solarLabel'), value: fmtW(solarW), sub: solarW > 10 ? localText('producing') : localText('idle'), x: 1400, y: 200, leader: 'M 1400 252 L 1210 370' },
                { id: 'house', tone: 'house', label: localText('house'), value: fmtW(homeW), sub: (rod && Number(rod.power) > 10) ? `${localText('rod')} ${fmtW(rod.power)}` : localText('home_desc'), x: 640, y: 770, leader: 'M 876 800 L 996 640' },
            ];
            if (hasBattery) {
                const batteryState = batteryW > 10
                    ? `${localText('charging')} ${fmtW(batteryW)}`
                    : batteryW < -10 ? `${localText('discharging')} ${fmtW(Math.abs(batteryW))}` : localText('standby');
                const fromGrid = Number(flow.grid_to_battery) > 10 ? ` · ${fmtW(flow.grid_to_battery)} ${localText('fromGrid')}` : '';
                callouts.push({ id: 'storage', tone: 'battery', label: localText('storage'), value: soc != null ? `${Math.round(soc)} %` : fmtW(Math.abs(batteryW)), sub: batteryState + fromGrid, x: 1235, y: 470, leader: 'M 1235 560 L 1142 600' });
            }
            if (heatpump) {
                cables.push(cable('heatpump', LIVE_FLOW_ROUTES.heatpump, heatpumpW, 'heat'));
                ports.push({ id: 'heatpump', x: 1290, y: 683, tone: 'heat' });
                callouts.push({ id: 'heatpump', tone: 'heat', label: localText('heatpump'), value: heatpump.power == null ? '--' : fmtW(heatpumpW), sub: heatpumpW > 10 ? localText('heating') : localText('off'), x: 1420, y: 560, leader: 'M 1420 640 L 1376 650' });
            }
            if (wallbox) {
                cables.push(cable('wallbox', LIVE_FLOW_ROUTES.wallbox, wallboxW, 'car'));
                cables.push(cable('car', LIVE_FLOW_ROUTES.car, wallboxW, 'car'));
                ports.push({ id: 'wallbox', x: 505, y: 622, tone: 'car' }, { id: 'car', x: 452, y: 652, tone: 'car' });
                callouts.push({ id: 'wallbox', tone: 'car', label: localText('wallbox'), value: wallbox.power == null ? '--' : fmtW(wallboxW), sub: wallboxW > 10 ? localText('chargingCar') : localText('ready'), x: 250, y: 330, leader: 'M 480 434 L 504 552' });
            }
            callouts.push({ id: 'grid', tone: gridTone, label: localText('gridLabel'), value: grid, sub: gridStateTextLocal.value, x: 1310, y: 800, leader: 'M 1310 850 L 1250 905' });
            const houseImport = flow.withheld.includes('grid_to_house') ? null : Number(flow.grid_to_house);
            const ownSupply = homeW > 10 && Number.isFinite(houseImport)
                ? Math.max(0, Math.min(100, 100 * (1 - houseImport / homeW)))
                : null;
            return {
                image: LIVE_FLOW_IMAGES[image],
                offset: `translate(${dx} ${dy})`,
                viewBox: liveFlowNarrow.value ? '300 250 1220 640' : '0 0 1672 941',
                aria: localText('sceneAria'),
                socHeight: hasBattery && soc != null ? Math.max(0, Math.min(100, soc)) * 1.22 : null,
                cables,
                ports,
                callouts,
                ownSupply,
            };
        });

        const hubbleExpanded = ref(false);
        const hubbleQuestion = ref(null);
        const currentTime = ref('');
        const workflowClockNow = ref(Date.now());
        const lastPowerUpdate = ref('');
        const cleanEvalStats = reactive({
            today: {
                accuracy: null,
                coverage: null,
                excludedMppt: null,
                excludedHours: null,
                evaluationHours: null,
                productionCandidates: null,
                completedCandidates: null,
                pendingCandidates: null,
                missingActualHours: null,
                excludedWeatherAlertHours: null,
                weatherAlertHours: null,
                excludedInverterClippedHours: null,
                learningHours: null,
                learningCandidates: null,
                discardedLearningHours: null,
                discardedLearningReasonBreakdown: null,
                evaluationActual: null,
                evaluationPredicted: null,
                evaluationCutoffHour: null,
                evaluationScope: null,
                yieldDelta: null,
                liveDayYieldDelta: null,
                forecastError: null,
                forecastAccuracy: null,
            },
            last7: { accuracy: null, coverage: null, excludedMppt: null },
            last30: { accuracy: null, coverage: null, excludedMppt: null },
        });

        function applyDayEvaluationMetrics(day) {
            cleanEvalStats.today.accuracy = day?.accuracy ?? null;
            cleanEvalStats.today.coverage = day?.evaluation_coverage_percent ?? null;
            cleanEvalStats.today.excludedMppt = day?.excluded_mppt_hours_count ?? null;
            cleanEvalStats.today.excludedHours = day?.excluded_hours_count ?? null;
            cleanEvalStats.today.evaluationHours = day?.evaluation_hours_count ?? null;
            cleanEvalStats.today.productionCandidates = day?.production_candidate_hours_count ?? null;
            cleanEvalStats.today.completedCandidates = day?.completed_candidate_hours_count ?? null;
            cleanEvalStats.today.pendingCandidates = day?.pending_candidate_hours_count ?? null;
            cleanEvalStats.today.missingActualHours = day?.missing_actual_hours_count ?? null;
            cleanEvalStats.today.excludedWeatherAlertHours = day?.excluded_weather_alert_hours_count ?? null;
            cleanEvalStats.today.weatherAlertHours = day?.weather_alert_hours_count ?? null;
            cleanEvalStats.today.excludedInverterClippedHours = day?.excluded_inverter_clipped_hours_count ?? null;
            cleanEvalStats.today.learningHours = day?.learning_hours_count ?? null;
            cleanEvalStats.today.learningCandidates = day?.learning_candidate_hours_count ?? null;
            cleanEvalStats.today.discardedLearningHours = day?.discarded_learning_hours_count ?? null;
            cleanEvalStats.today.discardedLearningReasonBreakdown = day?.discarded_learning_reason_breakdown ?? null;
            cleanEvalStats.today.evaluationActual = day?.evaluation_actual_kwh ?? null;
            cleanEvalStats.today.evaluationPredicted = day?.evaluation_predicted_kwh ?? null;
            cleanEvalStats.today.evaluationCutoffHour = day?.evaluation_cutoff_hour ?? null;
            cleanEvalStats.today.evaluationScope = day?.evaluation_scope ?? null;
            cleanEvalStats.today.yieldDelta = day?.yield_delta_vs_forecast_percent ?? null;
            cleanEvalStats.today.liveDayYieldDelta = isSelectedToday.value
                ? (day?.live_day_yield_delta_vs_forecast_percent ?? null)
                : null;
            cleanEvalStats.today.forecastError = (
                day?.forecast_error_vs_sot_percent
                ?? day?.yield_delta_vs_forecast_percent
                ?? day?.forecast_error_vs_actual_percent
                ?? null
            );
            cleanEvalStats.today.forecastAccuracy = (
                day?.forecast_accuracy_vs_sot_percent
                ?? day?.forecast_accuracy_vs_actual_percent
                ?? null
            );
        }

        // Info Panel Data
        const infoData = reactive({
            productionHours: null,
            peakTodayW: null,
            peakTodayTime: null,
            peakAlltimeW: null,
            peakAlltimeDate: null,
            sunrise: null,
            sunset: null,
            outdoorTemperatureLabel: null,
            outdoorTemp: null,
            outdoorClouds: null,
            outdoorCondition: null,
            outdoorSource: null,
            solarYieldToday: null,
        });
        const FORECAST_LEGEND_STORAGE_KEY = 'sfml_stats_home_forecast_legend_selected';
        const forecastLegendSelected = reactive({
            Prognose: true,
            P10: true,
            Hybrid: false,
            TFS: true,
            IST: true,
            Unsicherheit: true,
        });

        // Computed
        const isNightTime = computed(() => {
            const h = haCurrentHour();
            return h < 6 || h > 20;
        });

        function actualRowsWithLiveDelta({ includeCurrentPartial = false } = {}) {
            const rows = (forecastData.actualRaw || []).slice();
            if (!includeCurrentPartial) {
                return rows;
            }
            if (!isSelectedToday.value) {
                return rows;
            }
            const liveYield = Number(infoData.solarYieldToday);
            if (!Number.isFinite(liveYield) || liveYield <= 0 || !forecastData.hours.length) {
                return rows;
            }

            const knownYield = rows.reduce((sum, value) => sum + (Number(value) || 0), 0);
            const delta = liveYield - knownYield;
            if (delta <= 0.01) {
                return rows;
            }

            const nowHour = selectedDayCurrentHour();
            let idx = forecastData.hours.findIndex(hour => Number(hour) === nowHour);
            if (idx < 0) {
                for (let i = rows.length - 1; i >= 0; i--) {
                    if (rows[i] != null) {
                        idx = i;
                        break;
                    }
                }
            }
            if (idx >= 0) {
                rows[idx] = (Number(rows[idx]) || 0) + delta;
            }
            return rows;
        }

        function actualChartRows() {
            const rows = actualRowsWithLiveDelta();
            const nowHour = selectedDayCurrentHour();
            let lastActualIndex = -1;

            rows.forEach((value, index) => {
                const hour = Number(forecastData.hours[index]);
                if (hour <= nowHour && value != null) {
                    lastActualIndex = index;
                }
            });

            return rows.map((value, index) => {
                const hour = Number(forecastData.hours[index]);
                if (hour > nowHour) return null;
                const fallback = forecastData.actual[index];
                if (value != null) return value;
                if (fallback != null) return fallback;
                if (lastActualIndex >= 0 && index > lastActualIndex) return 0;
                return null;
            });
        }

        const forecastTotal = computed(() => {
            const source = forecastData.forecastRaw.length ? forecastData.forecastRaw : forecastData.forecast;
            const sum = source.reduce((s, v) => s + valueOrZero(v), 0);
            return sum.toFixed(1);
        });

        const usesHybridDayTotal = computed(() => false);

        const forecastDayKpiValue = computed(() => {
            if (!usesHybridDayTotal.value) return forecastTotal.value;
            return Number(forecastData.operationalTotal).toFixed(1);
        });

        const restOfDayForecastTotal = computed(() => {
            if (!isSelectedToday.value) return null;
            if (!forecastData.hybrid.some(v => v != null)) return null;
            const nowHour = selectedDayCurrentHour();
            let sum = 0;
            let count = 0;
            forecastData.hours.forEach((hour, index) => {
                if (Number(hour) > nowHour && forecastData.hybrid[index] != null) {
                    sum += valueOrZero(forecastData.hybrid[index]);
                    count += 1;
                }
            });
            if (count === 0) return null;
            return sum.toFixed(1);
        });

        const actualTotal = computed(() => {
            const liveYield = Number(infoData.solarYieldToday);
            if (isSelectedToday.value && Number.isFinite(liveYield) && liveYield >= 0) {
                return liveYield.toFixed(1);
            }
            const source = forecastData.actualRaw.length ? actualRowsWithLiveDelta() : forecastData.actual;
            const sum = source.reduce((s, v) => s + valueOrZero(v), 0);
            return sum.toFixed(1);
        });

        const hybridForecastTotal = computed(() => {
            const sum = forecastData.hybrid.reduce((s, v) => s + valueOrZero(v), 0);
            return sum.toFixed(1);
        });

        const conservativeForecastTotal = computed(() => {
            if (Number.isFinite(forecastData.conservativeTotal)) {
                const forecastCap = Number(forecastTotal.value);
                const capped = Number.isFinite(forecastCap)
                    ? Math.min(forecastData.conservativeTotal, forecastCap)
                    : forecastData.conservativeTotal;
                return capped.toFixed(1);
            }
            const sum = forecastData.conservative.reduce((s, v) => s + valueOrZero(v), 0);
            const forecastCap = Number(forecastTotal.value);
            return (Number.isFinite(forecastCap) ? Math.min(sum, forecastCap) : sum).toFixed(1);
        });

        const devOn = computed(() => window.sfmlDevState?.active === true);
        const quality30Sentence = computed(() => {
            const value = Number(cleanEvalStats.last30.accuracy);
            if (!Number.isFinite(value)) return "";
            return t("home.quality30").replace("{percent}", window.SFMLI18n.formatNumber(value, 0));
        });

        // ========== HUBBLE TRUST BAND + SHADOW TIMELINE ==========
        // Learned shadow windows for today from /solar/shadow_card (same model the
        // forecast uses). No data → no overlay, no timeline; nothing is invented.
        const shadowToday = reactive({ loaded: false, available: false, date: null, windows: [] });
        const shadowClockMinutes = (value) => {
            const match = /^(\d{1,2}):(\d{2})/.exec(String(value || ''));
            return match ? Number(match[1]) * 60 + Number(match[2]) : NaN;
        };
        const shadowClockLabel = (minutes) => `${String(Math.floor(minutes / 60) % 24).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;

        async function loadShadowToday() {
            try {
                const res = await SFMLApi.fetch('/api/sfml_stats/solar/shadow_card', { authenticated: true, ttl: 15 * 60 * 1000 });
                const data = res && res.success !== false ? (res.data || null) : null;
                const labels = data && data.group_labels && typeof data.group_labels === 'object' && !Array.isArray(data.group_labels)
                    ? data.group_labels
                    : {};
                const byGroup = (data && data.today && data.today.windows) || {};
                const windows = [];
                Object.keys(byGroup).forEach((group) => {
                    (byGroup[group] || []).forEach((item) => {
                        const start = shadowClockMinutes(item && item.start);
                        const end = shadowClockMinutes(item && item.end);
                        if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) return;
                        windows.push({
                            group,
                            label: labels[group] || group,
                            start: item.start,
                            end: item.end,
                            startMin: start,
                            endMin: end,
                            lossPct: Number(item.loss_pct) || 0,
                            strength: item.strength === 'strong' ? 'strong' : 'light',
                        });
                    });
                });
                windows.sort((a, b) => a.startMin - b.startMin);
                shadowToday.available = Boolean(data && data.available) && windows.length > 0;
                shadowToday.date = (data && data.today && data.today.date) || null;
                shadowToday.windows = windows;
            } catch (err) {
                console.debug('[Home] Shadow windows unavailable:', err);
                shadowToday.available = false;
                shadowToday.windows = [];
            } finally {
                shadowToday.loaded = true;
            }
            updateForecastChart();
        }

        const shadowWindowsForSelectedDay = computed(() => {
            if (!isSelectedToday.value || !shadowToday.available) return [];
            if (shadowToday.date && shadowToday.date !== selectedDateKey.value) return [];
            return shadowToday.windows;
        });

        const shadowTimeline = computed(() => {
            const windows = shadowWindowsForSelectedDay.value;
            if (!windows.length) return null;
            const spans = windows.map(w => [w.startMin, w.endMin]).sort((a, b) => a[0] - b[0]);
            let total = 0;
            let current = null;
            spans.forEach(([start, end]) => {
                if (!current || start > current[1]) {
                    if (current) total += current[1] - current[0];
                    current = [start, end];
                } else {
                    current[1] = Math.max(current[1], end);
                }
            });
            if (current) total += current[1] - current[0];
            const firstMin = spans[0][0];
            const lastMin = Math.max(...spans.map(span => span[1]));
            const hours = Math.floor(total / 60);
            const minutes = total % 60;
            const duration = hours
                ? t('home.shadowTimeline.durationHm', { h: hours, m: String(minutes).padStart(2, '0') })
                : t('home.shadowTimeline.durationM', { m: minutes });
            const maxLoss = Math.max(0, ...windows.map(w => w.lossPct));
            const west = windows.find(w => /west|zach[oó]d/i.test(`${w.label} ${w.group}`));
            const afternoon = windows.find(w => w.startMin >= 12 * 60);
            let tip = '';
            if (west) {
                tip = t('home.shadowTimeline.tipWest', { time: west.start, group: west.label });
            } else if (afternoon) {
                tip = t('home.shadowTimeline.tipAfternoon', { time: afternoon.start, group: afternoon.label });
            } else {
                tip = t('home.shadowTimeline.tipMorning', { time: shadowClockLabel(lastMin) });
            }
            return {
                first: shadowClockLabel(firstMin),
                last: shadowClockLabel(lastMin),
                duration,
                maxLoss,
                tip,
                firstWindow: windows[0],
                afternoonWindow: afternoon || null,
            };
        });

        const trustBand = computed(() => {
            const forecast = forecastData.forecast || [];
            const confidence = forecastData.confidence || [];
            let sum = 0;
            let spread = 0;
            forecast.forEach((value, index) => {
                if (value == null) return;
                const kwh = Number(value) || 0;
                const conf = confidence[index] || 50;
                sum += kwh;
                // Same half-width as the drawn P10/P90 band in updateForecastChart
                spread += kwh * (100 - conf) / 150;
            });
            if (!(sum > 0)) {
                return { state: 'idle', bandPct: null, label: '—', devLabel: '', markerLeft: null, bandLeft: 50, bandWidth: 0, sentence: t('home.trustBand.sentence.idle') };
            }
            const bandPct = Math.max(1, Math.round((spread / sum) * 100));

            // Running deviation over completed hours (whole day for past days)
            const cutoff = isSelectedToday.value ? haCurrentHour() : 24;
            const actual = actualChartRows();
            let fcSoFar = 0;
            let acSoFar = 0;
            forecastData.hours.forEach((hour, index) => {
                if (Number(hour) >= cutoff) return;
                const act = actual[index];
                const fc = forecast[index];
                if (act == null || fc == null) return;
                fcSoFar += Number(fc) || 0;
                acSoFar += Number(act) || 0;
            });
            const dev = fcSoFar >= 0.3 ? Math.round(((acSoFar - fcSoFar) / fcSoFar) * 100) : null;

            let state = bandPct <= 15 ? 'ok' : 'normal';
            if (dev != null && Math.abs(dev) > bandPct) state = 'warn';

            const capped = Math.min(bandPct, 50);
            const bandLeft = 50 - capped;
            const bandWidth = capped * 2;
            const markerLeft = dev == null ? null : 50 + Math.max(-50, Math.min(50, dev));

            const shadow = shadowTimeline.value;
            let sentence;
            if (state === 'warn') {
                sentence = dev > 0
                    ? t('home.trustBand.sentence.aboveBand', { dev: Math.abs(dev) })
                    : t('home.trustBand.sentence.belowBand', { dev: Math.abs(dev) });
            } else if (shadow && shadow.afternoonWindow) {
                sentence = t('home.trustBand.sentence.shadowAfternoon', { time: shadow.afternoonWindow.start, group: shadow.afternoonWindow.label });
            } else if (shadow && shadow.firstWindow) {
                sentence = t('home.trustBand.sentence.shadowShort', { time: shadow.firstWindow.start, group: shadow.firstWindow.label });
            } else if (state === 'normal') {
                sentence = t('home.trustBand.sentence.wide');
            } else {
                sentence = t('home.trustBand.sentence.tight');
            }
            const devLabel = dev == null ? '' : t('home.trustBand.devLabel', { dev: `${dev >= 0 ? '+' : '−'}${Math.abs(dev)}` });
            return { state, bandPct, label: `±${bandPct} %`, devLabel, markerLeft, bandLeft, bandWidth, sentence };
        });

        const hasHybridForecast = computed(() => {
            return forecastData.hybridAvailable === true
                && forecastData.hybrid.some(v => v != null);
        });

        const hasTfsForecast = computed(() => {
            return devOn.value && forecastData.tfs.some(v => v != null);
        });

        const hasConservativeForecast = computed(() => {
            return forecastData.conservative.some(v => v != null);
        });

        const hasWeatherTrace = computed(() => weatherTrace.value.length > 0);

        const deviationPercent = computed(() => {
            const act = parseFloat(actualTotal.value);
            const pred = parseFloat(forecastTotal.value);
            if (pred === 0) return 0;
            return ((act - pred) / pred) * 100;
        });

        const isTodayPartial = computed(() => {
            const evaluated = cleanEvalStats.today.evaluationHours;
            const candidates = cleanEvalStats.today.productionCandidates;
            return isSelectedToday.value && evaluated != null && candidates != null && candidates > 0 && evaluated < candidates;
        });
        const dayQualityLabel = computed(() => isSelectedToday.value ? t("home.todayQuality") : t("home.dayQuality"));
        const dayErrorLabel = computed(() => isSelectedToday.value ? t("home.todayError") : t("home.dayError"));
        const dayLearningBasisLabel = computed(() => isSelectedToday.value ? t("home.todayLearningBasis") : t("home.dayLearningBasis"));
        const dayDiscardedLabel = computed(() => isSelectedToday.value ? t("home.todayDiscarded") : t("home.dayDiscarded"));

        const deviationLabel = computed(() => {
            const prefix = isTodayPartial.value ? (t('common.live') + ' ') : '';
            return `${prefix}${deviationPercent.value >= 0 ? '+' : ''}${window.SFMLI18n.formatNumber(deviationPercent.value, 0)}%`;
        });

        const todayForecastErrorPercent = computed(() => {
            return cleanEvalStats.today.forecastError;
        });

        const todayForecastAccuracyPercent = computed(() => {
            if (cleanEvalStats.today.forecastAccuracy != null) {
                return cleanEvalStats.today.forecastAccuracy;
            }
            if (todayForecastErrorPercent.value != null) {
                return Math.max(0, 100 - Math.abs(todayForecastErrorPercent.value));
            }
            return cleanEvalStats.today.accuracy;
        });

        const todayForecastErrorLabel = computed(() => {
            const value = todayForecastErrorPercent.value;
            if (value == null || Number.isNaN(value)) return null;
            return `${value >= 0 ? '+' : ''}${window.SFMLI18n.formatNumber(value, 1)}%`;
        });

        const todayForecastErrorIcon = computed(() => {
            const value = todayForecastErrorPercent.value;
            if (value == null || Number.isNaN(value)) return '↕️';
            if (value > 0) return '↗️';
            if (value < 0) return '⚠️';
            return '✓';
        });

        const forecastDeviationKwh = computed(() => {
            const act = parseFloat(actualTotal.value);
            const pred = parseFloat(forecastTotal.value);
            if (Number.isNaN(act) || Number.isNaN(pred)) return null;
            return act - pred;
        });

        const forecastDeviationKwhLabel = computed(() => {
            const value = forecastDeviationKwh.value;
            if (value == null || Number.isNaN(value)) return '--';
            return `${value >= 0 ? '+' : ''}${window.SFMLI18n.formatNumber(value, 1)} kWh`;
        });

        const hybridDeviationPercent = computed(() => {
            const actualRows = actualRowsWithLiveDelta();
            const hybridRows = forecastData.hybrid || [];
            const cleanEligible = forecastData.cleanEligible || [];
            const evaluated = actualRows
                .map((actual, idx) => ({
                    actual,
                    hybrid: hybridRows[idx],
                    clean: cleanEligible[idx],
                }))
                .filter(row => row.clean !== false)
                .filter(row => row.actual != null && row.hybrid != null)
                .filter(row => (Number(row.actual) || 0) > 0.01 || (Number(row.hybrid) || 0) > 0.01);
            if (!evaluated.length) return null;
            const act = evaluated.reduce((sum, row) => sum + (Number(row.actual) || 0), 0);
            const pred = evaluated.reduce((sum, row) => sum + (Number(row.hybrid) || 0), 0);
            if (pred <= 0) return null;
            return ((act - pred) / pred) * 100;
        });

        const hybridDeviationLabel = computed(() => {
            const value = hybridDeviationPercent.value;
            if (value == null || Number.isNaN(value)) return '--';
            const prefix = isTodayPartial.value ? (t('common.live') + ' ') : '';
            return `${prefix}${value >= 0 ? '+' : ''}${window.SFMLI18n.formatNumber(value, 0)}%`;
        });

        const todayLearningBasisLabel = computed(() => {
            const learning = cleanEvalStats.today.learningHours ?? cleanEvalStats.today.evaluationHours;
            const candidates = cleanEvalStats.today.learningCandidates ?? cleanEvalStats.today.productionCandidates;
            if (learning == null || candidates == null || candidates <= 0) return null;
            return `${learning}/${candidates} h`;
        });

        const todayDiscardedLearningLabel = computed(() => {
            const discarded = cleanEvalStats.today.discardedLearningHours || 0;
            if (discarded <= 0) return '0 h';

            const labels = {
                mppt_throttled: 'MPPT',
                inverter_clipped: 'Clipping',
                missing_data: t('solar.discarded.missingData'),
                manual_pause: t('solar.discarded.manualPause'),
                suspected_battery_curtailment: t('solar.discarded.suspectedBatteryCurtailment'),
                demand_limited_zero_export: t('solar.discarded.demandLimitedZeroExport'),
                excluded_from_clean_evaluation: t('solar.discarded.excludedFromCleanEvaluation'),
                excluded: t('solar.discarded.excluded'),
                weather_alert: t('solar.discarded.weatherAlert'),
                snow: t('solar.discarded.snow'),
                fog: t('solar.discarded.fog'),
                grid_failure: t('solar.discarded.gridFailure'),
                external_limit: t('solar.discarded.externalLimit'),
                inverter_limit: t('solar.discarded.inverterLimit'),
                manual_limit: t('solar.discarded.manualLimit'),
                battery_full: t('solar.discarded.batteryFull'),
                curtailment: t('solar.discarded.curtailment'),
            };
            const breakdown = cleanEvalStats.today.discardedLearningReasonBreakdown || {};
            const parts = Object.entries(breakdown)
                .filter(([, hours]) => hours > 0)
                .map(([reason, hours]) => `${hours} h ${labels[reason] || reason}`);
            return parts.length ? parts.join(', ') : `${discarded} h`;
        });

        const todayCoverageExplanation = computed(() => {
            const coverage = cleanEvalStats.today.coverage;
            if (coverage == null) return null;

            const evaluated = cleanEvalStats.today.evaluationHours;
            const candidates = cleanEvalStats.today.productionCandidates;
            const missingActual = cleanEvalStats.today.missingActualHours || 0;
            const excludedMppt = cleanEvalStats.today.excludedMppt || 0;
            const excludedClipped = cleanEvalStats.today.excludedInverterClippedHours || 0;
            const weatherAlerts = cleanEvalStats.today.weatherAlertHours || 0;
            const parts = [];
            if (missingActual > 0) parts.push(t('home.coverage.missingActual', { hours: missingActual }));
            if (excludedMppt > 0) parts.push(t('home.coverage.excludedMppt', { hours: excludedMppt }));
            if (excludedClipped > 0) parts.push(t('home.coverage.excludedClipped', { hours: excludedClipped }));
            if (weatherAlerts > 0) parts.push(t('home.coverage.weatherAlertsIncluded', { hours: weatherAlerts }));

            if (evaluated != null && candidates != null && candidates > 0) {
                if (parts.length > 0) {
                    return t('home.coverage.evaluatedWithRest', { evaluated, candidates, parts: parts.join(', ') });
                }
                return t('home.coverage.evaluatedFull', { evaluated, candidates });
            }

            return t('home.coverage.fallback');
        });

        const hubbleView = computed(() => {
            const payload = hubble.value;
            if (!payload || !payload.available) return null;

            const metrics = payload.metrics || {};
            const bestWindow = payload.best_window || null;
            const moment = payload.moment || 'midday';
            const hasBattery = metrics.battery_available === true;
            const windowLabel = formatHubbleWindow(bestWindow);
            const forecast = formatHubbleNumber(metrics.forecast_today_kwh, 1);
            const solarYield = formatHubbleNumber(metrics.solar_yield_kwh, 1);
            const autarky = metrics.autarky_unknown ? '--' : formatHubbleNumber(metrics.autarky_percent, 0);
            const quality = formatHubbleNumber(metrics.forecast_quality_percent, 1);
            const error = formatHubbleSigned(metrics.forecast_error_percent, 1);
            const gridImport = metrics.grid_import_unknown ? '--' : formatHubbleNumber(metrics.grid_import_kwh, 2);
            const batteryCharge = formatHubbleNumber(metrics.solar_to_battery_kwh, 2);
            const avgBattery = formatHubbleNumber(metrics.avg_battery_charge_7d_kwh, 1);
            const avgConsumption = formatHubbleNumber(metrics.avg_home_consumption_7d_kwh, 1);
            const currentPrice = formatHubbleNumber(metrics.price_current_ct, 2);
            const avgPrice = formatHubbleNumber(metrics.price_avg_ct, 2);
            const predicted = formatHubbleNumber(metrics.evaluation_predicted_kwh, 2);
            const actual = formatHubbleNumber(metrics.evaluation_actual_kwh, 2);
            const absError = formatHubbleNumber(Math.abs(Number(metrics.forecast_error_percent)), 0);
            const consumptionRatio = buildHubbleConsumptionRatio(metrics);
            const consumptionShare = consumptionRatio != null ? window.SFMLI18n.formatNumber(consumptionRatio, 0) : '--';
            const peakPower = formatHubblePower(metrics.peak_solar_w);
            const peakTime = metrics.peak_solar_time || '--';
            const declineHour = metrics.decline_hour != null
                ? String(metrics.decline_hour).padStart(2, '0') + ':00'
                : t('home.hubble.noDecline');
            const variantSeed = payload.variant_seed != null ? payload.variant_seed : 0;
            const yesterday = payload.yesterday || null;
            const workflowStatus = payload.signals?.workflow_status || null;
            const learnedShadow = payload.signals?.learned_shadow || null;
            const balancePayload = payload.day_balance;
            let dayBalance = null;
            if (balancePayload?.available === true) {
                const sourceMeta = {
                    solar: { label: t('home.hubble.dayBalance.solarDirect') },
                    battery: { label: t('home.hubble.dayBalance.battery') },
                    grid: { label: t('home.hubble.dayBalance.grid') },
                    unknown: { label: t('home.hubble.dayBalance.unknown') },
                };
                const sources = ['solar', 'battery', 'grid', 'unknown']
                    .filter(key => balancePayload.sources?.[key])
                    .map(key => ({
                        key,
                        label: sourceMeta[key].label,
                        kwh: formatHubbleNumber(balancePayload.sources[key].kwh, 2),
                        percent: Number(balancePayload.sources[key].percent) || 0,
                    }));
                const dataQuality = balancePayload.data_quality || 'ok';
                dayBalance = {
                    homeConsumption: formatHubbleNumber(balancePayload.home_consumption_kwh, 2),
                    dataQuality,
                    sources,
                    activeSources: sources.filter(source => source.percent > 0),
                };
            }

            const chainPayload = payload.energy_chain;
            let energyChain = null;
            if (chainPayload?.available === true) {
                const system = chainPayload.system || {};
                const dataQuality = ['good', 'partial', 'pending', 'inconsistent'].includes(chainPayload.data_quality)
                    ? chainPayload.data_quality
                    : 'pending';
                const systemEfficiency = Number(system.efficiency_percent);
                const systemAvailable = system.available === true && Number.isFinite(systemEfficiency);
                const branchView = (branch, pendingKey) => {
                    const efficiency = Number(branch?.efficiency_percent);
                    const available = branch?.available === true && Number.isFinite(efficiency);
                    return {
                        available,
                        label: available ? `${formatHubbleNumber(efficiency, 1)}%` : t(pendingKey),
                    };
                };
                energyChain = {
                    dataQuality,
                    qualityLabel: t(`home.hubble.energyChain.status.${dataQuality}`),
                    systemEfficiency: systemAvailable ? `${formatHubbleNumber(systemEfficiency, 1)}%` : '--',
                    progress: systemAvailable ? Math.max(0, Math.min(360, systemEfficiency * 3.6)) : 0,
                    netAutarky: chainPayload.net_autarky_percent != null
                        ? `${formatHubbleNumber(chainPayload.net_autarky_percent, 1)}%`
                        : '--',
                    adjustedAutarky: chainPayload.loss_adjusted_autarky_percent != null
                        ? `${formatHubbleNumber(chainPayload.loss_adjusted_autarky_percent, 1)}%`
                        : '--',
                    pv: branchView(chainPayload.pv, 'home.hubble.energyChain.noPvWindow'),
                    battery: chainPayload.battery
                        ? branchView(chainPayload.battery, 'home.hubble.energyChain.noBatteryWindow')
                        : null,
                    mixed: chainPayload.mixed
                        ? branchView(chainPayload.mixed, 'home.hubble.energyChain.noMixedWindow')
                        : null,
                };
            }

            const storyParams = {
                hasWindow: Boolean(bestWindow),
                forecast,
                forecastTomorrow: formatHubbleNumber(metrics.forecast_tomorrow_kwh, 1),
                solar: solarYield,
                consumption: formatHubbleNumber(metrics.home_consumption_kwh, 1),
                grid: gridImport,
                autarky,
                quality,
                error,
                absError,
                predicted,
                actual,
                window: windowLabel,
                declineHour,
                battery: batteryCharge,
                average: avgBattery,
                batterySentence: hasBattery
                    ? t('home.hubble.text.batterySentence', { battery: batteryCharge, average: avgBattery })
                    : '',
                batteryPlanningSentence: hasBattery
                    ? t('home.hubble.text.batteryPlanningSentence', { average: avgBattery })
                    : '',
                batteryServedSentence: hasBattery
                    ? t('home.hubble.text.batteryServedSentence', { battery: batteryCharge, average: avgBattery })
                    : '',
                directSource: hasBattery
                    ? t('home.hubble.text.sunAndBattery')
                    : t('home.hubble.text.sun'),
                avgConsumption,
                consumptionShare,
                peakPower,
                peakTime,
                price: currentPrice,
                priceAverage: avgPrice,
                shadowWindow: learnedShadow
                    ? formatHubbleWindow(learnedShadow)
                    : t('home.hubble.noWindow'),
                shadowOccurrence: learnedShadow
                    ? formatHubbleNumber(learnedShadow.occurrence_percent, 0)
                    : '--',
                shadowStrength: learnedShadow
                    ? formatHubbleNumber(learnedShadow.conditional_loss_percent, 0)
                    : '--',
            };

            const leadKeySpec = `home.hubble.lead.${moment}_v${variantSeed}`;
            const leadKeyBase = {
                morning: 'home.hubble.lead.morning',
                midday: metrics.forecast_quality_percent != null
                    ? 'home.hubble.lead.middayQuality'
                    : 'home.hubble.lead.midday',
                evening: 'home.hubble.lead.evening',
            }[moment] || 'home.hubble.lead.midday';
            const leadKey = t(leadKeySpec, storyParams) !== leadKeySpec ? leadKeySpec : leadKeyBase;

            const chips = [
                { key: 'yield', label: t('home.hubble.chip.yield'), value: metrics.solar_yield_kwh != null ? `${solarYield} kWh` : `${forecast} kWh`, title: t('home.hubble.chip.yieldTitle') },
                { key: 'autarky', label: t('energy.autarky'), value: metrics.autarky_percent != null ? `${autarky}%` : t('common.noData') },
                { key: 'quality', label: t('home.hubble.chip.quality'), value: metrics.forecast_quality_percent != null ? `${quality}%` : t('common.noData') },
                { key: 'window', label: t('home.hubble.chip.window'), value: windowLabel },
            ];
            if (learnedShadow?.available) {
                chips.push({
                    key: 'shadow',
                    label: t('home.hubble.chip.shadow'),
                    value: formatHubbleWindow(learnedShadow),
                    title: t('home.hubble.chip.shadowTitle', storyParams),
                });
            }
            if (workflowStatus?.is_running) {
                chips.unshift({
                    key: 'workflow',
                    label: t('home.hubble.chip.system'),
                    value: t('home.hubble.state.active'),
                    title: workflowStatus.current_step || null,
                });
            }

            const systemStatus = buildHubbleSystemStatus(workflowStatus);
            const story = buildHubbleStory(moment, storyParams, variantSeed, yesterday, payload.signals || {});
            const hasMemory = payload.memory?.available === true
                && Array.isArray(payload.memory.matches)
                && payload.memory.matches.length >= 2;
            const quickActionKeys = hasBattery
                ? ['now', 'load', 'confidence', 'battery']
                : ['now', 'load', 'confidence'];
            if (hasMemory) quickActionKeys.push('memory');
            quickActionKeys.push('helpers');
            const quickActions = quickActionKeys.map(key => ({
                key,
                label: t(`home.hubble.quick.${key}`),
            }));
            const answer = buildHubbleAnswer(hubbleQuestion.value, payload, storyParams);

            return {
                title: (systemStatus && systemStatus.variant !== 'ready')
                    ? systemStatus.title
                    : resolveHubbleMomentTitle(moment),
                moment: t(`home.hubble.moment.${moment}`),
                moment_key: moment,
                is_pulsing: moment !== 'evening',
                systemStatus,
                dayBalance,
                energyChain,
                chips,
                lead: t(leadKey, storyParams),
                tip: buildHubbleTip(payload, windowLabel),
                quickActions,
                answer,
                story,
                updated: t('home.hubble.updated', {
                    time: formatHubbleTime(payload.generated_at),
                }),
            };
        });

        function resolveHubbleMomentTitle(moment) {
            const key = `home.hubble.titleMoment.${moment}`;
            const value = t(key);
            return value && value !== key ? value : t('home.hubble.title');
        }

        function buildHubbleSystemStatus(workflowStatus) {
            if (!workflowStatus) {
                return {
                    variant: 'ready',
                    title: t('home.hubble.state.ready'),
                    meta: t('home.hubble.system.readyMeta'),
                };
            }

            const workflowName = formatWorkflowName(workflowStatus.workflow);
            const step = formatWorkflowStepLabel(workflowStatus.current_step);
            const progress = workflowStatus.progress || '--';
            const duration = formatHubbleDuration(getLiveWorkflowDurationSeconds(workflowStatus));

            if (workflowStatus.is_running) {
                return {
                    variant: 'active',
                    title: t('home.hubble.state.active'),
                    meta: t('home.hubble.system.runningMeta', { workflow: workflowName, step, progress, duration }),
                };
            }

            if (workflowStatus.status === 'error' || workflowStatus.status === 'partial') {
                return {
                    variant: 'attention',
                    title: t('home.hubble.state.attention'),
                    meta: workflowStatus.last_error || t('home.hubble.system.attentionMeta', { workflow: workflowName }),
                };
            }

            return null;
        }

        function formatWorkflowName(workflow) {
            const key = `home.hubble.workflow.${workflow || 'idle'}`;
            const translated = t(key);
            return translated !== key ? translated : (workflow || t('home.hubble.workflow.idle'));
        }

        function getLiveWorkflowDurationSeconds(workflowStatus) {
            if (!workflowStatus) return null;

            const fallback = Number(workflowStatus.duration_seconds);
            if (!workflowStatus.is_running || !workflowStatus.started_at) {
                return Number.isFinite(fallback) ? fallback : null;
            }

            const startedAt = Date.parse(workflowStatus.started_at);
            if (!Number.isFinite(startedAt)) {
                return Number.isFinite(fallback) ? fallback : null;
            }

            const elapsed = Math.max(0, Math.floor((workflowClockNow.value - startedAt) / 1000));
            return Number.isFinite(fallback) ? Math.max(fallback, elapsed) : elapsed;
        }

        function formatWorkflowStepLabel(step) {
            if (!step) return t('home.hubble.workflowStep.unknown');

            const normalized = String(step).toLowerCase();
            const matchers = [
                ['weather model', 'weatherModel'],
                ['main ai model', 'forecastModel'],
                ['drift detection', 'driftDetection'],
                ['daily summary', 'dailySummary'],
                ['archive', 'archive'],
                ['weather precision', 'weatherPrecision'],
                ['method performance', 'methodPerformance'],
                ['panel-group efficiency', 'panelGroups'],
                ['group method', 'panelGroups'],
                ['physics engine', 'physicsCalibration'],
                ['weather expert', 'weatherExpert'],
                ['shadow patterns', 'shadowPatterns'],
                ['night cleanup', 'cleanup'],
                ['finalizing day', 'finalizeDay'],
                ['completed with issues', 'completedWithIssues'],
                ['completed', 'completed'],
                ['failed', 'failed'],
                ['preparing', 'preparing'],
            ];

            const found = matchers.find(([needle]) => normalized.includes(needle));
            if (!found) return step;

            const key = `home.hubble.workflowStep.${found[1]}`;
            const translated = t(key);
            return translated !== key ? translated : step;
        }

        const hubbleMemoryView = computed(() => {
            const memory = hubble.value?.memory || null;
            if (!memory || !memory.available || !Array.isArray(memory.matches) || memory.matches.length < 2) {
                return null;
            }

            const matches = memory.matches.map(match => ({
                date: formatHubbleDate(match.date),
                similarity: formatHubbleNumber(match.similarity_percent, 0),
                yield: formatHubbleNumber(match.yield_kwh, 1),
                forecast: formatHubbleNumber(match.forecast_kwh, 1),
                autarky: match.autarky_unknown ? '--' : formatHubbleNumber(match.autarky_percent, 0),
                window: match.window ? formatHubbleWindow(match.window) : t('home.hubble.noWindow'),
            }));
            const bestMatch = matches[0];
            const dates = matches.map(match => match.date).join(', ');
            const commonWindow = memory.common_window ? formatHubbleWindow(memory.common_window) : null;
            const params = {
                count: memory.match_count || matches.length,
                dates,
                bestDate: bestMatch?.date || dates,
                bestSimilarity: bestMatch?.similarity || '--',
                bestYield: bestMatch?.yield || '--',
                bestAutarky: bestMatch?.autarky || '--',
                bestWindow: bestMatch?.window || t('home.hubble.noWindow'),
                similarity: formatHubbleNumber(memory.avg_similarity_percent, 0),
                yield: formatHubbleNumber(memory.avg_yield_kwh, 1),
                forecast: formatHubbleNumber(memory.avg_forecast_kwh, 1),
                autarky: memory.avg_autarky_percent == null && memory.matches.some(match => match.autarky_unknown)
                    ? '--'
                    : formatHubbleNumber(memory.avg_autarky_percent, 0),
                window: commonWindow || t('home.hubble.noWindow'),
            };

            return {
                title: t('home.hubbleMemory.title'),
                special: t('home.hubbleMemory.special', params),
                lead: t('home.hubbleMemory.lead', params),
                comparable: t('home.hubbleMemory.comparable', params),
                advice: commonWindow
                    ? t('home.hubbleMemory.adviceWindow', params)
                    : t('home.hubbleMemory.adviceNoWindow', params),
                detailIntro: t('home.hubbleMemory.detailIntro'),
                chips: [
                    { key: 'matches', label: t('home.hubbleMemory.chip.matches'), value: String(params.count) },
                    { key: 'similarity', label: t('home.hubbleMemory.chip.similarity'), value: `${params.similarity}%` },
                    { key: 'yield', label: t('home.hubbleMemory.chip.yield'), value: `${params.yield} kWh` },
                    { key: 'window', label: t('home.hubbleMemory.chip.window'), value: params.window },
                ],
                matches: matches.map(match => ({
                    date: match.date,
                    text: t('home.hubbleMemory.matchLine', match),
                })),
            };
        });

        // Helpers
        function fmtW(val) {
            if (val == null) return '0 W';
            const abs = Math.abs(val);
            if (abs >= 1000) return window.SFMLI18n.formatNumber(val / 1000, 1) + ' kW';
            return window.SFMLI18n.formatNumber(val, 0) + ' W';
        }

        function restoreForecastLegendSelected() {
            try {
                const raw = window.localStorage.getItem(FORECAST_LEGEND_STORAGE_KEY);
                if (!raw) return;
                const parsed = JSON.parse(raw);
                if (!parsed || typeof parsed !== 'object') return;
                Object.keys(forecastLegendSelected).forEach((key) => {
                    if (typeof parsed[key] === 'boolean') {
                        forecastLegendSelected[key] = parsed[key];
                    }
                });
            } catch (err) {
                console.warn('[Home] Failed to restore forecast legend state:', err);
            }
        }

        function persistForecastLegendSelected() {
            try {
                window.localStorage.setItem(
                    FORECAST_LEGEND_STORAGE_KEY,
                    JSON.stringify({ ...forecastLegendSelected }),
                );
            } catch (err) {
                console.warn('[Home] Failed to persist forecast legend state:', err);
            }
        }

        function fmtKw(val) {
            if (val == null) return '0 W';
            const abs = Math.abs(val);
            if (abs >= 1000) return window.SFMLI18n.formatNumber(val / 1000, 1) + ' kW';
            return window.SFMLI18n.formatNumber(val, 0) + ' W';
        }

        function getGridPower() {
            if (flow.house_to_grid > 0) return '-' + window.SFMLI18n.formatNumber(flow.house_to_grid, 0);
            if (gridUnknown.value) return '--';
            const imp = flow.withheld.length
                ? gridImportW.value
                : (flow.grid_to_house || 0) + (flow.grid_to_battery || 0);
            return imp > 0 ? '+' + window.SFMLI18n.formatNumber(imp, 0) : '0';
        }

        function getGridLabel() {
            if (flow.house_to_grid > 0) return 'Export';
            if (gridUnknown.value) return '--';
            if (flow.withheld.length && gridImportW.value > 0) return 'Import';
            if (flow.grid_to_house > 0 || flow.grid_to_battery > 0) return 'Import';
            return 'Idle';
        }

        function fmtKw(w) {
            if (w == null) return '--';
            if (Math.abs(w) >= 1000) return window.SFMLI18n.formatNumber(w / 1000, 1) + ' kW';
            return window.SFMLI18n.formatNumber(w, 0) + ' W';
        }

        function formatHubbleNumber(value, digits = 1) {
            const number = Number(value);
            if (!Number.isFinite(number)) return '--';
            return window.SFMLI18n.formatNumber(number, digits);
        }

        function formatHubblePower(value) {
            const number = Number(value);
            if (!Number.isFinite(number)) return '--';
            if (Math.abs(number) >= 1000) return `${window.SFMLI18n.formatNumber(number / 1000, 1)} kW`;
            return `${window.SFMLI18n.formatNumber(number, 0)} W`;
        }

        function formatHubbleSigned(value, digits = 1) {
            const number = Number(value);
            if (!Number.isFinite(number)) return '--';
            return `${number >= 0 ? '+' : ''}${window.SFMLI18n.formatNumber(number, digits)}`;
        }

        function formatHubbleTime(value) {
            if (!value) return currentTime.value || '--';
            return formatHaTime(value) || currentTime.value || '--';
        }

        function formatHubbleDate(value) {
            if (!value) return '--';
            return formatHaDateOnly(value) || value;
        }

        function formatHubbleWindow(bestWindow) {
            if (!bestWindow) return t('home.hubble.noWindow');
            const start = String(bestWindow.start_hour).padStart(2, '0') + ':00';
            const end = String(bestWindow.end_hour).padStart(2, '0') + ':00';
            return bestWindow.start_hour === bestWindow.end_hour ? start : `${start}-${end}`;
        }

        function formatHubbleDuration(seconds) {
            const value = Number(seconds);
            if (!Number.isFinite(value) || value < 0) return '--';
            const minutes = Math.floor(value / 60);
            const rest = Math.floor(value % 60);
            return `${minutes}:${String(rest).padStart(2, '0')} min`;
        }

        function buildHubbleTip(payload, windowLabel) {
            const metrics = payload.metrics || {};
            const learnedShadow = payload.signals?.learned_shadow || null;
            const hasBattery = metrics.battery_available === true;
            const type = payload.tip_type || 'flex_load_window';
            const params = {
                window: windowLabel,
                battery: formatHubbleNumber(metrics.solar_to_battery_kwh, 2),
                average: formatHubbleNumber(metrics.avg_battery_charge_7d_kwh, 1),
                price: formatHubbleNumber(metrics.price_current_ct, 2),
                priceAverage: formatHubbleNumber(metrics.price_avg_ct, 2),
                shadowWindow: learnedShadow
                    ? formatHubbleWindow(learnedShadow)
                    : t('home.hubble.noWindow'),
                shadowOccurrence: learnedShadow
                    ? formatHubbleNumber(learnedShadow.occurrence_percent, 0)
                    : '--',
                shadowStrength: learnedShadow
                    ? formatHubbleNumber(learnedShadow.conditional_loss_percent, 0)
                    : '--',
            };
            if (learnedShadow?.available && payload.best_window) {
                const beforeShadow = Number(payload.best_window.end_hour) < Number(learnedShadow.start_hour);
                return t(
                    beforeShadow
                        ? 'home.hubble.tip.shadowBefore'
                        : 'home.hubble.tip.shadowKnown',
                    params,
                );
            }
            if (hasBattery && type === 'battery_served') return t('home.hubble.tip.batteryServed', params);
            if (type === 'cheap_price_plus_solar') return t('home.hubble.tip.cheapPricePlusSolar', params);
            if (type === 'evening_review') return t('home.hubble.tip.eveningReview', params);
            if (type === 'watch_day') return t('home.hubble.tip.watchDay', params);
            return t('home.hubble.tip.flexLoadWindow', params);
        }

        function buildHubbleConsumptionRatio(metrics) {
            const consumption = Number(metrics.home_consumption_kwh);
            const average = Number(metrics.avg_home_consumption_7d_kwh);
            if (!Number.isFinite(consumption) || !Number.isFinite(average) || average <= 0) return null;
            return (consumption / average) * 100;
        }

        function buildHubbleAnswer(question, payload, params) {
            if (!question) return null;
            const metrics = payload.metrics || {};
            const hasWindow = Boolean(payload.best_window);
            const hasQuality = metrics.forecast_quality_percent != null;
            const hasBattery = metrics.battery_available === true
                && metrics.solar_to_battery_kwh != null
                && metrics.avg_battery_charge_7d_kwh != null;
            const consumptionRatio = buildHubbleConsumptionRatio(metrics);
            let answerKey = null;

            if (question === 'now') {
                if (consumptionRatio == null) {
                    answerKey = 'home.hubble.answer.nowInsight';
                } else if (consumptionRatio < 70) {
                    answerKey = 'home.hubble.answer.nowInsightLower';
                } else if (consumptionRatio <= 120) {
                    answerKey = 'home.hubble.answer.nowInsightTypical';
                } else {
                    answerKey = 'home.hubble.answer.nowInsightHigher';
                }
            } else if (question === 'load') {
                answerKey = hasWindow ? 'home.hubble.answer.loadYes' : 'home.hubble.answer.loadWait';
            } else if (question === 'confidence') {
                answerKey = hasQuality ? 'home.hubble.answer.confidenceKnown' : 'home.hubble.answer.confidencePending';
            } else if (question === 'battery') {
                if (metrics.battery_available !== true) return null;
                answerKey = hasBattery ? 'home.hubble.answer.batteryKnown' : 'home.hubble.answer.batteryPending';
            } else if (question === 'memory') {
                const memory = hubbleMemoryView.value;
                if (!memory) return null;
                return {
                    label: t('home.hubble.quick.memory'),
                    chips: memory.chips,
                    paragraphs: [
                        memory.special,
                        memory.lead,
                        memory.comparable,
                        memory.advice,
                        memory.detailIntro,
                        ...memory.matches.map(match => match.text),
                    ],
                };
            } else if (question === 'helpers') {
                const consumersList = payload.configured_consumers || [];
                if (consumersList.length === 0) {
                    return {
                        label: t('home.hubble.quick.helpers') || 'Sensoren-Status',
                        text: t('home.hubble.answer.helpersNoneConfigured') || "Es sind keine Großverbraucher (Wärmepumpe, Heizstab oder Wallbox) konfiguriert."
                    };
                }
                return {
                    label: t('home.hubble.quick.helpers') || 'Sensoren-Status',
                    isHelpers: true,
                    text: t('home.hubble.answer.helpersText') || "Status der konfigurierten Großverbraucher:",
                    consumers: consumersList
                };
            }

            if (!answerKey) return null;
            return {
                label: t(`home.hubble.quick.${question}`),
                text: t(answerKey, params),
            };
        }

        function buildHubbleStory(moment, params, variantSeed, yesterday, signals = {}) {
            const storyMoment = ['morning', 'midday', 'evening'].includes(moment) ? moment : 'midday';
            
            const getVar = (name) => {
                const specKey = `home.hubble.story.${storyMoment}.${name}_v${variantSeed}`;
                const baseKey = `home.hubble.story.${storyMoment}.${name}`;
                return t(specKey, params) !== specKey ? t(specKey, params) : t(baseKey, params);
            };

            const tiles = [];

            const insightParas = [];
            const recordSignal = signals.record_signal || null;
            if (recordSignal) {
                insightParas.push(t(`home.hubble.special.record.${recordSignal.level}`, {
                    solar: formatHubbleNumber(recordSignal.solar_kwh, 1),
                    record: formatHubbleNumber(recordSignal.record_kwh, 1),
                }));
            }
            const forecastIssue = signals.forecast_issue || null;
            if (forecastIssue) {
                insightParas.push(t('home.hubble.special.forecastIssue', {
                    error: formatHubbleSigned(forecastIssue.error_percent, 0),
                    reason: forecastIssue.reason || t('home.hubble.special.unknownReason'),
                }));
            }
            const helperFeedback = signals.helper_feedback || null;
            if (helperFeedback) {
                insightParas.push(t(`home.hubble.special.${helperFeedback.type}`, {
                    hpPvPercent: formatHubbleNumber(helperFeedback.hp_pv_percent, 0),
                    window: formatHubbleWindow(helperFeedback.window),
                }));
            }
            const negativePrice = signals.negative_price_signal || null;
            if (negativePrice) {
                insightParas.push(t('home.hubble.special.negativePrice', {
                    price: formatHubbleNumber(negativePrice.price_ct, 2),
                }));
            }
            const workflowStatus = signals.workflow_status || null;
            if (workflowStatus?.is_running) {
                insightParas.push(t('home.hubble.special.workflowRunning', {
                    workflow: formatWorkflowName(workflowStatus.workflow),
                    step: formatWorkflowStepLabel(workflowStatus.current_step),
                    progress: workflowStatus.progress || '--',
                    duration: formatHubbleDuration(getLiveWorkflowDurationSeconds(workflowStatus)),
                }));
            }
            if (insightParas.length) {
                tiles.push({
                    key: 'special-tile',
                    type: 'tile',
                    icon: '◦',
                    title: t('home.hubble.special.title'),
                    paragraphs: insightParas.filter(p => p && !p.startsWith('home.hubble.special.')),
                });
            }

            // 1. Status-Kachel
            const statusParas = [];
            statusParas.push(getVar('intro'));
            statusParas.push(t(`home.hubble.story.${storyMoment}.status`, params));
            statusParas.push(t(`home.hubble.story.${storyMoment}.forecast`, params));
            tiles.push({
                key: 'status-tile',
                type: 'tile',
                icon: '🌤️',
                title: t('home.dayForecastVsActual'),
                paragraphs: statusParas.filter(p => p && !p.startsWith('home.hubble.story.')),
            });

            // 2. Ratschlag-Kachel
            const adviceParas = [];
            if (params.hasWindow) {
                adviceParas.push(t(`home.hubble.story.${storyMoment}.outlook`, params));
            }
            adviceParas.push(getVar('proTip'));
            tiles.push({
                key: 'advice-tile',
                type: 'tile',
                icon: '💡',
                title: t('home.hubble.story.morning.proTipTitle'),
                paragraphs: adviceParas.filter(p => p && !p.startsWith('home.hubble.story.')),
            });

            // 3. Gestern-Report-Kachel (falls vorhanden)
            if (yesterday) {
                const yesterdayParas = [];
                const repKey = `home.yesterdayReport.v${variantSeed}`;
                
                const yParams = {
                    solar: formatHubbleNumber(yesterday.solar_yield_kwh, 1),
                    consumption: formatHubbleNumber(yesterday.home_consumption_kwh, 1),
                    grid: yesterday.grid_import_unknown ? '--' : formatHubbleNumber(yesterday.grid_import_kwh, 1),
                    autarky: yesterday.autarky_unknown ? '--' : formatHubbleNumber(yesterday.autarky_percent, 0),
                    savings: yesterday.savings_eur == null && yesterday.price_reasons?.flow_unknown
                        ? '--'
                        : formatHubbleNumber(yesterday.savings_eur, 2),
                    quality: formatHubbleNumber(yesterday.accuracy_percent, 0),
                    error: formatHubbleNumber(yesterday.error_percent, 0),
                    batterySentence: '',
                };

                if (yesterday.solar_to_battery_kwh != null && yesterday.grid_to_battery_kwh != null) {
                    yParams.batterySentence = t('home.hubble.text.batterySentence', {
                        battery: formatHubbleNumber(yesterday.solar_to_battery_kwh, 2),
                        average: formatHubbleNumber(yesterday.solar_to_battery_kwh, 1),
                    });
                }

                yesterdayParas.push(t(repKey, yParams));

                if (yesterday.hp_kwh > 0.1 && yesterday.hp_pv_percent != null) {
                    yesterdayParas.push(t('home.hubble.text.hpSentence', {
                        hpPvPercent: formatHubbleNumber(yesterday.hp_pv_percent, 0),
                        hpPv: formatHubbleNumber(yesterday.hp_pv_kwh, 1),
                        hp: formatHubbleNumber(yesterday.hp_kwh, 1),
                    }));
                }

                if (yesterday.wallbox_kwh > 0.1) {
                    yesterdayParas.push(t('home.hubble.text.wallboxSentence', {
                        wallbox: formatHubbleNumber(yesterday.wallbox_kwh, 1),
                    }));
                }

                tiles.push({
                    key: 'yesterday-tile',
                    type: 'tile',
                    icon: '🌱',
                    title: t('home.yesterdayReportTitle'),
                    paragraphs: yesterdayParas.filter(p => p && !p.startsWith('home.yesterdayReport.')),
                });
            }

            // 4. Einfach gesagt
            const simpleParas = [];
            simpleParas.push(t(`home.hubble.story.${storyMoment}.simple`, params));
            simpleParas.push(getVar('closing'));
            tiles.push({
                key: 'simple-tile',
                type: 'tile',
                icon: '⚖️',
                title: t(`home.hubble.story.${storyMoment}.simpleTitle`),
                paragraphs: simpleParas.filter(p => p && !p.startsWith('home.hubble.story.')),
            });

            return tiles;
        }

        function parseTimeToMinutes(value) {
            if (!value || typeof value !== 'string' || !value.includes(':')) return null;
            const [hh, mm] = value.split(':').map(v => Number(v));
            if (!Number.isFinite(hh) || !Number.isFinite(mm)) return null;
            return (hh * 60) + mm;
        }

        function getTimestampMinutes(entry) {
            const hourKey = entry?.hour_key;
            if (typeof hourKey === 'string' && hourKey.length >= 16) {
                return parseTimeToMinutes(hourKey.slice(11, 16));
            }
            const ts = entry?.local_timestamp || entry?.timestamp || entry?.time;
            if (!ts) return null;
            const dt = new Date(ts);
            if (Number.isNaN(dt.getTime())) return null;
            const parts = new Intl.DateTimeFormat('en-GB', {
                hour: '2-digit',
                minute: '2-digit',
                hour12: false,
                timeZone: timeContext.timezone || undefined,
            }).formatToParts(dt);
            const hh = Number(parts.find(part => part.type === 'hour')?.value);
            const mm = Number(parts.find(part => part.type === 'minute')?.value);
            if (!Number.isFinite(hh) || !Number.isFinite(mm)) return null;
            return (hh * 60) + mm;
        }

        function getSolarWindowedPowerData(data) {
            const sunriseMins = parseTimeToMinutes(infoData.sunrise);
            const sunsetMins = parseTimeToMinutes(infoData.sunset);
            if (sunriseMins == null || sunsetMins == null) return data;

            const rangeStart = Math.max(0, sunriseMins - 60);
            const rangeEnd = Math.min((24 * 60) - 1, sunsetMins + 60);
            const filtered = data.filter((entry) => {
                const mins = getTimestampMinutes(entry);
                return mins != null && mins >= rangeStart && mins <= rangeEnd;
            });

            return filtered.length >= 2 ? filtered : data;
        }

        // Sparklines
        function getSparklinePath(panelId) {
            const hist = panelHistory[panelId];
            if (!hist || hist.length < 2) return 'M0,15 L120,15';
            const max = Math.max(...hist, 1);
            const step = 120 / (hist.length - 1);
            return hist.map((v, i) => {
                const x = i * step;
                const y = 28 - (v / max) * 26;
                return (i === 0 ? 'M' : 'L') + x.toFixed(1) + ',' + y.toFixed(1);
            }).join(' ');
        }

        function getSparklineAreaPath(panelId) {
            const hist = panelHistory[panelId];
            if (!hist || hist.length < 2) return '';
            const max = Math.max(...hist, 1);
            const step = 120 / (hist.length - 1);
            let path = hist.map((v, i) => {
                const x = i * step;
                const y = 28 - (v / max) * 26;
                return (i === 0 ? 'M' : 'L') + x.toFixed(1) + ',' + y.toFixed(1);
            }).join(' ');
            path += ' L120,30 L0,30 Z';
            return path;
        }

        // Clock
        function updateClock() {
            const d = currentHaInstant();
            currentTime.value = formatHaTime(d, { hour: '2-digit', minute: '2-digit', second: '2-digit' });
            workflowClockNow.value = d.getTime();
        }

        // ========== DATA LOADING ==========

        function catalogReason(code) {
            if (!code) return t('smart_charging.reasons.unknown');
            const key = `smart_charging.reasons.${code}`;
            const text = t(key);
            if (text !== key) return text;
            return t('smart_charging.status.unknownReason').replace('{code}', String(code));
        }

        function statusHourLabel(hour) {
            const number = Number(hour);
            if (!Number.isInteger(number) || number < 0 || number > 23) return '';
            return String(number).padStart(2, '0') + ':00';
        }

        function statusView(live) {
            const row = live || {};
            const facts = row.status && typeof row.status === 'object' ? row.status : null;
            const allowed = row.grid_allowed === true
                || (row.grid_allowed == null && row.is_cheap === true);
            const charging = facts
                ? facts.headline === 'charging'
                : Boolean(row.active && allowed);
            const whyCode = facts && facts.why_code ? facts.why_code : row.reason;
            let next = '';
            const step = facts && facts.next;
            if (step && step.kind === 'stop_soc' && step.soc != null) {
                next = t('smart_charging.status.stopSoc').replace('{soc}', String(step.soc));
            } else if (step && step.kind === 'stop_hour') {
                next = t('smart_charging.status.stopHour');
            } else if (step && step.kind === 'next_hour') {
                const time = statusHourLabel(step.hour);
                if (time && step.soc != null) {
                    next = t('smart_charging.status.nextHourThen')
                        .replace('{time}', time)
                        .replace('{soc}', String(step.soc));
                } else if (time) {
                    next = t('smart_charging.status.nextHour').replace('{time}', time);
                }
            }
            return {
                headline: t(charging ? 'smart_charging.status.charging' : 'smart_charging.status.idle'),
                why: catalogReason(whyCode),
                next: next,
            };
        }

        async function loadSmartChargingStatus() {
            try {
                const [dashResult, settingsResult] = await Promise.allSettled([
                    SFMLApi.fetch('/api/sfml_stats/smart_charging/dashboard'),
                    SFMLApi.fetch('/api/sfml_stats/smart_charging/settings'),
                ]);
                const dash = dashResult.status === 'fulfilled' ? dashResult.value : null;
                const settings = settingsResult.status === 'fulfilled' ? settingsResult.value : null;
                if (!dash && !settings) return;
                const status = (dash && dash.smart_charging_status) || {};
                const live = (dash && dash.live) || {};
                const gpm = (dash && dash.gpm) || (settings && settings.gpm) || {};
                Object.assign(smartChargingStatus, {
                    is_cheap: status.is_cheap != null ? status.is_cheap : live.is_cheap,
                    is_force_price: Boolean(status.is_force_price || live.is_force_price),
                    decision: status.decision || live.decision || 'not_load',
                    reason: status.reason || live.reason || '',
                    active: status.active != null ? Boolean(status.active) : Boolean(live.active),
                    grid_allowed: status.grid_allowed != null ? status.grid_allowed : live.grid_allowed,
                    status: status.status || live.status || null,
                    enabled: status.enabled != null ? Boolean(status.enabled) : Boolean(live.enabled),
                    reserved_future_grid_charge_kwh: Number(
                        status.reserved_future_grid_charge_kwh
                        || live.reserved_future_grid_charge_kwh
                        || 0
                    ),
                    gpm_available: Boolean(
                        status.gpm_available != null ? status.gpm_available : gpm.available
                    ),
                    is_demo: Boolean(status.is_demo != null ? status.is_demo : gpm.is_demo),
                });
                const plant = (settings && settings.plant) || {};
                const settingsGpm = (settings && settings.gpm) || gpm;
                const capacity = plant.battery_capacity_kwh;
                smartChargingSetup.capacityMissing = capacity == null || Number(capacity) <= 0;
                smartChargingSetup.switchMissing = !plant.charge_switch_configured;
                smartChargingSetup.gpmDemo = Boolean(settingsGpm.is_demo);
                smartChargingSetup.gpmMissing = !settingsGpm.available && !settingsGpm.is_demo;
            } catch (err) {
                /* keep last known status */
            }
        }

        const smartChargingView = computed(() => statusView(smartChargingStatus));
        const smartChargingHeadline = computed(() => smartChargingView.value.headline);
        const smartChargingWhy = computed(() => smartChargingView.value.why);
        const smartChargingNext = computed(() => smartChargingView.value.next);
        const smartChargingLine = computed(() => {
            return [smartChargingHeadline.value, smartChargingWhy.value, smartChargingNext.value]
                .filter(Boolean)
                .join(' ');
        });

        const setupIncomplete = computed(() => {
            return smartChargingSetup.capacityMissing
                || smartChargingSetup.switchMissing
                || smartChargingSetup.gpmMissing
                || smartChargingSetup.gpmDemo;
        });

        const smartChargingAmpel = computed(() => {
            if (setupIncomplete.value) return 'warn';
            if (!smartChargingStatus.enabled) return 'idle';
            const facts = smartChargingStatus.status;
            if (facts && facts.headline === 'charging') return 'load';
            if (!facts && smartChargingStatus.active && (
                smartChargingStatus.grid_allowed === true
                || (smartChargingStatus.grid_allowed == null && smartChargingStatus.is_cheap === true)
            )) return 'load';
            if (smartChargingStatus.decision === 'wait') return 'wait';
            return 'idle';
        });

        async function loadEnergyFlow() {
            try {
                const data = await SFMLApi.fetch('/api/sfml_stats/energy_flow');
                if (!data) return;
                syncTimeContext(data);

                const f = data.flows || data;
                const b = data.battery || {};
                const h = data.home || {};
                batterySocSensorConfigured.value = Boolean(data.configured_sensors?.battery_soc);

                flow.solar_power = f.solar_power ?? 0;
                flow.home_consumption = h.consumption ?? f.home_consumption ?? 0;
                flow.battery_soc = b.soc ?? f.battery_soc ?? null;
                flow.battery_power = b.power ?? f.battery_power ?? 0;
                flow.solar_to_house = f.solar_to_house ?? 0;
                flow.solar_to_battery = f.solar_to_battery ?? 0;
                flow.battery_to_house = f.battery_to_house ?? 0;
                flow.grid_to_house = f.grid_to_house ?? 0;
                flow.house_to_grid = f.house_to_grid ?? 0;
                flow.grid_to_battery = f.grid_to_battery ?? 0;
                // Flows the backend withholds; the measured import then stands in for the split.
                flow.withheld = Array.isArray(f.withheld) ? f.withheld : [];
                flow.smartmeter_import = flow.withheld.length ? f.smartmeter_import ?? null : null;

                if (data.consumers) {
                    Object.assign(consumers, data.consumers);
                }
                flowStatusChips.value = Array.isArray(data.status_chips)
                    ? data.status_chips.filter(chip => chip && chip.label)
                    : [];

                // Panel data
                if (data.panels && Array.isArray(data.panels)) {
                    panels.value = data.panels;
                    // Build sparkline history
                    data.panels.forEach(p => {
                        if (!panelHistory[p.id]) panelHistory[p.id] = [];
                        panelHistory[p.id].push(p.power ?? 0);
                        // Keep last 24 points (~2h at 5min intervals)
                        if (panelHistory[p.id].length > 24) {
                            panelHistory[p.id] = panelHistory[p.id].slice(-24);
                        }
                    });
                }
            } catch (err) {
                console.error('[Home] Energy flow error:', err);
            }
        }

        let summaryRequest = null;

        async function loadSummaryData() {
            if (!summaryRequest) {
                summaryRequest = SFMLApi.fetch('/api/sfml_stats/summary')
                    .finally(() => { summaryRequest = null; });
            }
            return summaryRequest;
        }

        async function loadInfoPanel() {
            try {
                const data = await loadSummaryData();
                if (!data) return;
                syncTimeContext(data);

                // Produktionszeit
                if (data.sun_times) {
                    infoData.sunrise = data.sun_times.sunrise || null;
                    infoData.sunset = data.sun_times.sunset || null;
                    const dh = data.production_time?.duration_seconds;
                    infoData.productionHours = dh ? window.SFMLI18n.formatNumber(dh / 3600, 1) : null;
                    updatePowerChart();
                }

                if (isSelectedToday.value) {
                    applyDayEvaluationMetrics(data.today);
                }

                const outdoor = data.outdoor_temperature || {};
                const outdoorTemperature = outdoor.temperature_c;
                const cloudCover = outdoor.cloud_cover_percent;
                const condition = outdoor.condition || null;
                const symbol = WEATHER_SYMBOLS[condition] || (cloudCover != null
                    ? (cloudCover >= 80 ? '☁' : cloudCover >= 35 ? '⛅' : '☀')
                    : null);
                const weatherBits = [];
                if (outdoorTemperature != null) {
                    weatherBits.push(`${window.SFMLI18n.formatNumber(outdoorTemperature, 1)}°C`);
                }
                if (symbol) {
                    weatherBits.push(symbol);
                }
                if (cloudCover != null) {
                    weatherBits.push(`${window.SFMLI18n.formatNumber(cloudCover, 0)}%`);
                }

                if (weatherBits.length > 0) {
                    infoData.outdoorTemperatureLabel = outdoor.source === 'forecast'
                        ? `${weatherBits.join(' ')} Prognose`
                        : `${weatherBits.join(' ')}`;
                } else {
                    infoData.outdoorTemperatureLabel = null;
                }

                infoData.outdoorTemp = outdoorTemperature;
                infoData.outdoorClouds = cloudCover;
                infoData.outdoorCondition = condition;
                infoData.outdoorSource = outdoor.source || null;

                // Peak heute
                const ds = data.daily_stats;
                if (ds) {
                    infoData.peakTodayW = ds.peak_solar_w || null;
                    infoData.peakTodayTime = ds.peak_solar_time || null;
                    infoData.solarYieldToday = ds.solar_yield_kwh ?? null;
                }

                hubble.value = data.hubble || null;

                // Peak Alltime from summary
                const ap = data.alltime_peak;
                if (ap) {
                    infoData.peakAlltimeW = ap.watts;
                    infoData.peakAlltimeDate = ap.date;
                }

                // Multi-day forecasts
                const dfc = data.daily_forecasts;
                if (dfc) {
                    const items = [];
                    for (const [type, val] of Object.entries(dfc)) {
                        if (type === 'today') continue;
                        const label = type === 'tomorrow'
                            ? t('common.tomorrow')
                            : formatHaDateOnly(val.date, { weekday: 'short', day: '2-digit', month: '2-digit' });
                        items.push({ type, kwh: val.kwh, date: val.date, label, sortDate: val.date });
                    }
                    items.sort((a, b) => a.sortDate.localeCompare(b.sortDate));
                    dailyForecasts.value = items;
                }
            } catch (err) {
                console.error('[Home] Info panel error:', err);
            }
        }

        // The API omits hours without forecast and actual yield. Add the zero hour
        // before the first and after the last yield hour, so trimSolarWindow
        // ramps to zero there instead of overwriting a real edge value.
        function padSolarEdges(rows) {
            if (!rows.length) return rows;
            const hasYield = (row) => (
                Number(row.customer_prediction_kwh ?? row.prediction_kwh ?? 0) > 0.01
                || Number(row.actual_kwh ?? 0) > 0.01
            );
            const zeroRow = (template, hour) => ({
                target_date: template.target_date,
                target_hour: hour,
                prediction_kwh: 0,
                customer_prediction_kwh: 0,
                final_prediction_kwh: 0,
                actual_kwh: null,
            });
            const padded = rows.slice();
            const first = padded[0];
            const last = padded[padded.length - 1];
            const firstHour = Number(first.target_hour);
            const lastHour = Number(last.target_hour);
            if (Number.isFinite(firstHour) && firstHour > 0 && hasYield(first)) {
                padded.unshift(zeroRow(first, firstHour - 1));
            }
            if (Number.isFinite(lastHour) && lastHour < 23 && hasYield(last)) {
                padded.push(zeroRow(last, lastHour + 1));
            }
            return padded;
        }

        function trimSolarWindow(actualArr, forecastArr) {
            let start = -1, end = -1;
            for (let i = 0; i < actualArr.length; i++) {
                if ((actualArr[i] ?? 0) > 0.01) { if (start < 0) start = i; end = i; }
            }
            for (let i = 0; i < forecastArr.length; i++) {
                if ((forecastArr[i] ?? 0) > 0.01) {
                    if (start < 0 || i < start) start = i;
                    if (i > end) end = i;
                }
            }
            if (start < 0) return { actual: actualArr, forecast: forecastArr };
            const aS = Math.max(0, start - 1);
            const aE = Math.min(forecastArr.length - 1, end + 1);
            return {
                actual: actualArr.map((v, i) => {
                    if (i < aS || i > aE) return null;
                    if (i === aS || i === aE) return 0;
                    return v;
                }),
                forecast: forecastArr.map((v, i) => {
                    if (i < aS || i > aE) return null;
                    if (i === aS || i === aE) return 0;
                    return v;
                }),
                startIdx: aS,
                endIdx: aE,
            };
        }

        function getWeatherIcon(weather) {
            if (!weather) return '·';
            const precipitation = Number(weather.precipitation ?? weather.precipitation_mm ?? 0);
            const clouds = Number(weather.clouds ?? weather.cloud_cover_percent ?? weather.cloud_cover ?? NaN);
            const radiation = Number(weather.solar_radiation_wm2 ?? weather.solar_radiation ?? NaN);

            if (precipitation >= 1.5) return '☂';
            if (precipitation >= 0.2) return '☁';
            if (!Number.isNaN(clouds)) {
                if (clouds <= 35) return '☀';
                if (clouds <= 75) return '⛅';
                return '☁';
            }
            if (!Number.isNaN(radiation)) {
                if (radiation >= 550) return '☀';
                if (radiation >= 160) return '⛅';
                return '☁';
            }
            return '·';
        }

        function getWeatherIndicators(weather) {
            if (!weather) {
                return [
                    { key: 'sun', label: '☀', level: 'none' },
                    { key: 'cloud', label: '☁', level: 'none' },
                    { key: 'rain', label: '☂', level: 'none' },
                ];
            }

            const precipitation = Number(weather.precipitation ?? weather.precipitation_mm ?? 0);
            const clouds = Number(weather.clouds ?? weather.cloud_cover_percent ?? weather.cloud_cover ?? NaN);
            const radiation = Number(weather.solar_radiation_wm2 ?? weather.solar_radiation ?? NaN);

            const sunLevel = !Number.isNaN(radiation)
                ? (radiation >= 550 ? 'high' : radiation >= 180 ? 'medium' : 'low')
                : (!Number.isNaN(clouds) ? (clouds <= 25 ? 'high' : clouds <= 60 ? 'medium' : 'low') : 'none');
            const cloudLevel = Number.isNaN(clouds)
                ? 'none'
                : (clouds >= 75 ? 'high' : clouds >= 35 ? 'medium' : 'low');
            const rainLevel = precipitation >= 1.5 ? 'high' : precipitation >= 0.2 ? 'medium' : 'low';

            return [
                { key: 'sun', label: '☀', level: sunLevel },
                { key: 'cloud', label: '☁', level: cloudLevel },
                { key: 'rain', label: '☂', level: rainLevel },
            ];
        }

        function describeWeather(weather) {
            if (!weather) return t('common.noData');
            const parts = [];
            const temp = weather.temperature ?? weather.temperature_c;
            const clouds = weather.clouds ?? weather.cloud_cover_percent ?? weather.cloud_cover;
            const precipitation = weather.precipitation ?? weather.precipitation_mm;
            const radiation = weather.solar_radiation_wm2 ?? weather.solar_radiation;
            if (temp != null) parts.push(`${window.SFMLI18n.formatNumber(Number(temp), 1)}°C`);
            if (clouds != null) parts.push(t('home.weatherTrace.cloudsLine', { value: window.SFMLI18n.formatNumber(Number(clouds), 0) }));
            if (precipitation != null) parts.push(t('home.weatherTrace.rainLine', { value: window.SFMLI18n.formatNumber(Number(precipitation), 1) }));
            if (radiation != null) parts.push(`${window.SFMLI18n.formatNumber(Number(radiation), 0)} W/m²`);
            return parts.length ? parts.join(' · ') : t('home.weatherTrace.noDetails');
        }

        function compareWeather(expected, actual) {
            if (!expected || !actual) {
                return { state: 'missing', icon: '·', title: t('home.noActualWeather') };
            }

            const expectedClouds = Number(expected.clouds ?? expected.cloud_cover_percent ?? expected.cloud_cover ?? NaN);
            const actualClouds = Number(actual.clouds ?? actual.cloud_cover_percent ?? actual.cloud_cover ?? NaN);
            // A missing value is no dry hour: rain is only compared when both sides exist.
            const expectedRain = Number(expected.precipitation ?? expected.precipitation_mm ?? NaN);
            const actualRain = Number(actual.precipitation ?? actual.precipitation_mm ?? NaN);

            let score = 0;
            let compared = 0;
            const details = [];
            if (!Number.isNaN(expectedClouds) && !Number.isNaN(actualClouds)) {
                compared += 1;
                const cloudDelta = Math.abs(expectedClouds - actualClouds);
                details.push(t('home.weatherTrace.cloudsDelta', { value: window.SFMLI18n.formatNumber(cloudDelta, 0) }));
                score += cloudDelta <= 20 ? 0 : cloudDelta <= 40 ? 1 : 2;
            }

            if (!Number.isNaN(expectedRain) && !Number.isNaN(actualRain)) {
                compared += 1;
                const rainDelta = Math.abs(expectedRain - actualRain);
                if (expectedRain > 0 || actualRain > 0) {
                    details.push(t('home.weatherTrace.rainDelta', { value: window.SFMLI18n.formatNumber(rainDelta, 1) }));
                }
                score += rainDelta <= 0.3 ? 0 : rainDelta <= 1.5 ? 1 : 2;
            }

            // Nothing comparable is no match: show it as missing, not as a hit
            if (compared === 0) {
                return { state: 'missing', icon: '·', title: t('home.noActualWeather') };
            }
            const detailSuffix = details.length ? ' · ' + details.join(' · ') : '';
            if (score <= 0) return { state: 'good', icon: '✓', title: t('home.weatherTrace.matchGood') + detailSuffix };
            if (score <= 2) return { state: 'mixed', icon: '~', title: t('home.weatherTrace.matchMixed') + detailSuffix };
            return { state: 'bad', icon: '×', title: t('home.weatherTrace.matchBad') + detailSuffix };
        }

        function buildWeatherTrace(hours, dateKey, expectedByDate, actualByDate, fallbackRows) {
            const expectedDay = expectedByDate?.[dateKey] || {};
            const actualDay = actualByDate?.[dateKey] || {};
            return hours
                .map((hour, idx) => {
                    const key = String(hour);
                    const fallback = fallbackRows[idx] || {};
                    const expected = expectedDay[key] || {
                        temperature: fallback.temperature,
                        clouds: fallback.clouds,
                        solar_radiation_wm2: fallback.solar_radiation,
                    };
                    const actual = actualDay[key] || null;
                    const match = compareWeather(expected, actual);
                    return {
                        hour,
                        hourLabel: String(hour).padStart(2, '0'),
                        expectedIcon: getWeatherIcon(expected),
                        expectedIndicators: getWeatherIndicators(expected),
                        actualIcon: actual ? getWeatherIcon(actual) : '·',
                        actualIndicators: getWeatherIndicators(actual),
                        actualAvailable: Boolean(actual),
                        matchIcon: match.icon,
                        matchState: match.state,
                        expectedTitle: t('home.weatherTrace.expectedAt', {
                            time: `${String(hour).padStart(2, '0')}:00`,
                            details: describeWeather(expected),
                        }),
                        actualTitle: t('home.weatherTrace.actualAt', {
                            time: `${String(hour).padStart(2, '0')}:00`,
                            details: actual ? describeWeather(actual) : t('home.weatherTrace.noActualYet'),
                        }),
                        matchTitle: match.title,
                    };
                })
                .filter(item => item.expectedIcon !== '·' || item.actualAvailable);
        }

        async function loadPanelGroups() {
            try {
                const targetDate = selectedDateKey.value;
                const res = await SFMLApi.fetch(`/api/sfml_stats/statistics?date=${encodeURIComponent(targetDate)}`, { forceRefresh: true });
                const stats = res?.statistics || {};
                const last7 = stats.last_7_days || {};
                const last30 = stats.last_30_days || {};
                cleanEvalStats.last7.accuracy = last7.avg_accuracy ?? null;
                cleanEvalStats.last7.coverage = last7.avg_evaluation_coverage_percent ?? null;
                cleanEvalStats.last7.excludedMppt = last7.avg_excluded_mppt_hours ?? null;
                cleanEvalStats.last30.accuracy = last30.avg_accuracy ?? null;
                cleanEvalStats.last30.coverage = last30.avg_evaluation_coverage_percent ?? null;
                cleanEvalStats.last30.excludedMppt = last30.avg_excluded_mppt_hours ?? null;
                const pg = res?.panel_groups || res?.data?.panel_groups;
                if (!pg || !pg.available) return;

                panelGroupsData.available = true;
                panelGroupsData.groups = pg.groups || {};

                // Render charts after Vue updates DOM
                await nextTick();
                const nowHour = selectedDayCurrentHour();

                for (const [groupName, groupData] of Object.entries(panelGroupsData.groups)) {
                    const chartEl = pgChartRefs[groupName];
                    if (!chartEl) continue;

                    if (!pgChartInstances[groupName]) {
                        pgChartInstances[groupName] = echarts.init(chartEl);
                        observeChartContainer(chartEl, pgChartInstances[groupName]);
                    }
                    const chart = pgChartInstances[groupName];
                    const hourly = groupData.hourly || [];
                    if (!hourly.length) continue;
                    const hours = hourly.map(h => h.hour);
                    const rawActual = hourly.map(h => h.actual_kwh ?? 0);
                    const rawForecast = hourly.map(h => h.prediction_kwh ?? 0);
                    const trimmed = trimSolarWindow(rawActual, rawForecast);

                    const actualData = trimmed.actual.map((v, i) => {
                        if (hourly[i].hour > nowHour) return null;
                        return v;
                    });
                    const forecastD = trimmed.forecast;

                    chart.setOption({
                        backgroundColor: 'transparent',
                        grid: { top: 30, right: 15, bottom: 30, left: 45 },
                        tooltip: {
                            trigger: 'axis', confine: true,
                            backgroundColor: getThemeColor('--bg-card', 'rgba(21, 28, 44, 0.85)'),
                            borderColor: window.sfmlThemeColor?.("--text-primary", 0.08) || "rgba(245, 238, 227, 0.08)",
                            borderWidth: 1,
                            borderRadius: 8,
                            padding: [8, 12],
                            extraCssText: 'backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px); box-shadow: 0 4px 16px rgba(0,0,0,0.25); border: 1px solid color-mix(in srgb, var(--text-primary) 5%, transparent)',
                            textStyle: { color: getThemeColor('--text-primary', '#f0f6fc'), fontSize: 12, fontFamily: 'var(--font-family)' },
                            formatter: function(params) {
                                let s = '<div style="font-family:var(--font-family)">';
                                s += '<div style="font-weight:700;font-size:12px;margin-bottom:4px">' + params[0].axisValue + '</div>';
                                params.forEach(p => {
                                    const dot = p.seriesName === t('common.actual')
                                        ? '<span style="display:inline-block;margin-right:4px;border-radius:10px;width:8px;height:8px;background-color:var(--success, #22c55e);"></span>'
                                        : '<span style="display:inline-block;margin-right:4px;border-radius:10px;width:8px;height:8px;background-color:var(--solar, #fbbf24);"></span>';
                                    s += '<div style="display:flex;justify-content:space-between;align-items:center;font-size:12px;gap:12px">'
                                      + '<span>' + dot + p.seriesName + ':</span>'
                                      + '<span style="font-weight:700;font-family:var(--font-mono)">' + (p.value == null ? '--' : window.SFMLI18n.formatNumber(p.value, 3)) + ' kWh</span></div>';
                                });
                                s += '</div>';
                                return s;
                            }
                        },
                        legend: {
                            data: [t('common.actual'), t('common.forecast')],
                            textStyle: { color: getThemeColor('--text-secondary', '#8b949e'), fontSize: 12 },
                            top: 0,
                            right: 0,
                            itemGap: 12,
                            itemWidth: 22,
                            itemHeight: 10,
                        },
                        xAxis: {
                            type: 'category',
                            data: hours.map(h => String(h).padStart(2, '0') + ':00'),
                            axisLabel: { color: getThemeColor('--text-secondary', '#8b949e'), fontSize: 12, interval: 3 },
                            axisLine: { show: false },
                            axisTick: { show: false },
                        },
                        yAxis: {
                            type: 'value',
                            axisLine: { show: false },
                            axisTick: { show: false },
                            axisLabel: { color: getThemeColor('--text-secondary', '#8b949e'), fontSize: 12, formatter: v => window.SFMLI18n.formatNumber(v, 2) },
                            splitLine: { lineStyle: { color: getThemeColor('--border-default', window.sfmlThemeColor?.("--text-primary", 0.02) || "rgba(245, 238, 227, 0.02)"), type: 'dashed' } },
                        },
                        series: [
                            {
                                name: t('common.actual'), type: 'line', data: actualData,
                                smooth: true, connectNulls: false,
                                lineStyle: { color: (window.sfmlThemeColor?.("--chart-actual") || "#22c55e"), width: 2.5, shadowColor: (window.sfmlThemeColor?.("--chart-actual", 0.25) || 'rgba(34,197,94,0.25)'), shadowBlur: 8, shadowOffsetY: 2 },
                                itemStyle: { color: (window.sfmlThemeColor?.("--chart-actual") || "#22c55e") },
                                symbol: 'none',
                                areaStyle: {
                                    color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                                        { offset: 0, color: (window.sfmlThemeColor?.("--chart-actual", 0.12) || 'rgba(34,197,94,0.12)') },
                                        { offset: 1, color: (window.sfmlThemeColor?.("--chart-actual", 0) || 'rgba(34,197,94,0)') }
                                    ])
                                },
                                z: 6,
                            },
                            {
                                name: t('common.forecast'), type: 'line', data: forecastD,
                                smooth: true, connectNulls: false,
                                lineStyle: { color: (window.sfmlThemeColor?.("--chart-forecast") || "#fbbf24"), width: 2.5, shadowColor: (window.sfmlThemeColor?.("--chart-forecast", 0.2) || 'rgba(251,191,36,0.2)'), shadowBlur: 8, shadowOffsetY: 2 },
                                itemStyle: { color: (window.sfmlThemeColor?.("--chart-forecast") || "#fbbf24") },
                                symbol: 'none',
                                z: 5,
                            },
                        ],
                        animationDuration: 1000,
                    });
                }
            } catch (err) {
                console.error('[Home] Panel groups error:', err);
            }
        }

        async function loadForecastData() {
            try {
                const targetDate = selectedDateKey.value;
                const res = await SFMLApi.fetch(`/api/sfml_stats/solar?days=1&date=${encodeURIComponent(targetDate)}`, { forceRefresh: true });
                if (!res || !res.data) return;
                syncTimeContext(res);

                const hourly = res.data.hourly || [];
                if (!hourly.length) {
                    forecastData.hours = [];
                    forecastData.forecast = [];
                    forecastData.forecastRaw = [];
                    forecastData.hybrid = [];
                    forecastData.hybridAvailable = false;
                    forecastData.operationalTotal = null;
                    forecastData.actual = [];
                    forecastData.actualRaw = [];
                    weatherTrace.value = [];
                    forecastChartInstance?.clear();
                    return;
                }

                const todayData = padSolarEdges(hourly.filter(h => h.target_date === targetDate));
                if (!todayData.length) {
                    forecastData.hours = [];
                    forecastData.forecast = [];
                    forecastData.forecastRaw = [];
                    forecastData.hybrid = [];
                    forecastData.hybridAvailable = false;
                    forecastData.operationalTotal = null;
                    forecastData.actual = [];
                    forecastData.actualRaw = [];
                    weatherTrace.value = [];
                    forecastChartInstance?.clear();
                    return;
                }
                const selectedDaily = (res.data.daily || []).find(day => day.date === targetDate)?.overall || null;
                if (!isSelectedToday.value) {
                    applyDayEvaluationMetrics(selectedDaily);
                }

                forecastData.hours = todayData.map(h => h.target_hour);
                const rawFc = todayData.map(h => h.customer_prediction_kwh ?? h.prediction_kwh ?? 0);
                const rawFinal = todayData.map(h => h.final_prediction_kwh ?? h.prediction_kwh ?? 0);
                forecastData.finalForecast = rawFinal;
                const rawAc = todayData.map(h => h.actual_kwh ?? null);
                const trimmed = trimSolarWindow(rawAc, rawFc);
                forecastData.forecastRaw = rawFc;
                forecastData.actualRaw = rawAc;
                forecastData.forecast = trimmed.forecast;
                forecastData.actual = trimmed.actual;
                const hybridPayload = res.data.hybrid || {};
                const hybridHours = Array.isArray(hybridPayload.hourly) ? hybridPayload.hourly : [];
                const hybridByHour = new Map(
                    hybridHours.map(h => [Number(h.target_hour), h.prediction_kwh ?? null])
                );
                const hybridSeries = todayData.map(h => (
                    hybridByHour.has(Number(h.target_hour))
                        ? hybridByHour.get(Number(h.target_hour))
                        : null
                ));
                const hybridTotal = Number(hybridPayload.total_kwh);
                const hybridActive = hybridPayload.available === true
                    && hybridSeries.some(v => v != null)
                    && Number.isFinite(hybridTotal);
                forecastData.hybridAvailable = hybridActive;
                forecastData.operationalTotal = hybridActive ? hybridTotal : null;
                forecastData.hybrid = hybridActive ? hybridSeries : hybridSeries.map(() => null);
                const conservativePayload = res.data.conservative || {};
                const conservativeTotal = Number(conservativePayload.total_kwh);
                forecastData.conservativeTotal = Number.isFinite(conservativeTotal)
                    ? Math.min(conservativeTotal, rawFc.reduce((s, v) => s + valueOrZero(v), 0))
                    : null;
                const conservativeHours = Array.isArray(conservativePayload.hourly) ? conservativePayload.hourly : [];
                const conservativeByHour = new Map(
                    conservativeHours.map(h => [Number(h.target_hour), h.prediction_kwh ?? null])
                );
                forecastData.conservative = todayData.map((h, idx) => {
                    if (!conservativeByHour.has(Number(h.target_hour))) return null;
                    const value = Number(conservativeByHour.get(Number(h.target_hour)));
                    if (!Number.isFinite(value)) return null;
                    return Math.min(Math.max(0, value), Math.max(0, rawFc[idx] ?? 0));
                });
                forecastData.tfs = todayData.map(h => h.tfs_kwh ?? null);
                forecastData.cleanEligible = todayData.map(h => h.clean_evaluation_eligible !== false);
                forecastData.confidence = todayData.map(h => h.confidence ?? 50);
                forecastData.ml_pct = todayData.map(h => h.ml_contribution_percent ?? 0);
                forecastData.method = todayData.map(h => h.prediction_method || '');
                forecastData.temperature = todayData.map(h => h.temperature ?? null);
                forecastData.radiation = todayData.map(h => h.solar_radiation ?? null);
                forecastData.clouds = todayData.map(h => h.clouds ?? null);
                weatherTrace.value = buildWeatherTrace(
                    forecastData.hours,
                    targetDate,
                    res.data.weather_corrected || {},
                    res.data.weather || {},
                    todayData,
                );

                updateForecastChart();
            } catch (err) {
                console.error('[Home] Forecast data error:', err);
            }
        }

        async function loadPowerHistory() {
            try {
                const targetDate = selectedDateKey.value;
                const res = await SFMLApi.fetch(`/api/sfml_stats/power_sources_history?date=${encodeURIComponent(targetDate)}&hours=24`);
                if (!res || !res.data) return;
                syncTimeContext(res);
                batterySocSensorConfigured.value = batterySocSensorConfigured.value || Boolean(res.sensors?.battery_soc);

                const todayStr = selectedDateKey.value;
                powerData.value = res.data.filter(d => {
                    const localDate = d.local_date || (typeof d.hour_key === 'string' ? d.hour_key.slice(0, 10) : null);
                    return localDate === todayStr;
                });
                lastPowerUpdate.value = formatHaTime(currentHaInstant(), { hour: '2-digit', minute: '2-digit' });
                updatePowerChart();
                updateBatteryChart();
            } catch (err) {
                console.error('[Home] Power history error:', err);
            }
        }

        // ========== FORECAST CHART ==========

        function shadowMarkAreas() {
            const windows = shadowWindowsForSelectedDay.value;
            const hours = forecastData.hours.map(Number);
            if (!windows.length || !hours.length) return [];
            const nearest = (hour) => hours.reduce((best, h) => (Math.abs(h - hour) < Math.abs(best - hour) ? h : best), hours[0]);
            const pad = (h) => String(h).padStart(2, '0');
            return windows.map((w) => {
                const startHour = nearest(Math.floor(w.startMin / 60));
                let endHour = nearest(Math.floor((w.endMin - 1) / 60));
                if (endHour <= startHour) {
                    const next = hours.find(h => h > startHour);
                    if (next != null) endHour = next;
                }
                const strong = w.strength === 'strong';
                return [
                    {
                        name: `${w.start}–${w.end}`,
                        xAxis: pad(startHour),
                        itemStyle: {
                            color: strong ? 'rgba(148,163,184,0.20)' : 'rgba(148,163,184,0.11)',
                            borderColor: 'rgba(148,163,184,0.35)',
                            borderWidth: 1,
                            borderType: 'dashed',
                        },
                    },
                    { xAxis: pad(endHour) },
                ];
            });
        }

        function updateForecastChart() {
            if (!forecastChartInstance || !forecastData.hours.length) return;
            const nowHour = haCurrentHour();

            // Calculate P90 / P10 bands (respect null from trimming)
            const p90 = forecastData.forecast.map((v, i) => {
                if (v == null) return null;
                const conf = forecastData.confidence[i] || 50;
                return v * (1 + (100 - conf) / 150);
            });
            const uncertaintyP10 = forecastData.forecast.map((v, i) => {
                if (v == null) return null;
                const conf = forecastData.confidence[i] || 50;
                return Math.max(0, v * (1 - (100 - conf) / 150));
            });
            const actualRows = actualChartRows();

            forecastChartInstance.setOption({
                backgroundColor: 'transparent',
                grid: { top: 40, right: 20, bottom: 40, left: 50 },
                tooltip: {
                    trigger: 'axis', confine: true,
                    backgroundColor: getThemeColor('--bg-card', 'rgba(21, 28, 44, 0.85)'),
                    borderColor: window.sfmlThemeColor?.("--text-primary", 0.08) || "rgba(245, 238, 227, 0.08)",
                    borderWidth: 1,
                    borderRadius: 12,
                    padding: [10, 14],
                    extraCssText: 'backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px); box-shadow: 0 8px 32px 0 rgba(0,0,0,0.3); border: 1px solid color-mix(in srgb, var(--text-primary) 6%, transparent)',
                    textStyle: { color: getThemeColor('--text-primary', '#f0f6fc'), fontSize: 12, fontFamily: 'var(--font-family)' },
                    formatter: function(params) {
                        const idx = params[0]?.dataIndex;
                        if (idx == null) return '';
                        const hour = forecastData.hours[idx];
                        const pred = forecastData.forecast[idx] ?? 0;
                        const conservative = forecastData.conservative[idx];
                        const hybrid = forecastData.hybrid[idx];
                        const tfs = hasTfsForecast.value ? forecastData.tfs[idx] : null;
                        const actValue = actualRows[idx] ?? null;
                        const act = actValue == null ? null : Number(actValue);
                        const conf = forecastData.confidence[idx] ?? 0;
                        const method = forecastData.method[idx] || '--';
                        const temp = forecastData.temperature[idx];
                        const rad = forecastData.radiation[idx];
                        const clouds = forecastData.clouds[idx];
                        const delta = act != null && pred > 0 ? (((act - pred) / pred) * 100).toFixed(1) : null;
                        const forecastError = delta;

                        let s = '<div style="min-width:180px">';
                        s += '<div style="font-weight:700;font-size:13px;margin-bottom:6px">' + String(hour).padStart(2,'0') + ':00 ' + t('home.oClock') + '</div>';
                        s += '<div style="border-top:1px solid color-mix(in srgb, var(--text-primary) 15%, transparent);margin:4px 0 6px"></div>';
                        s += '<div style="display:flex;justify-content:space-between;gap:12px"><span style="color:var(--chart-forecast, #fbbf24)">' + t('common.forecast') + ':</span><span>' + window.SFMLI18n.formatNumber(pred, 2) + ' kWh</span></div>';
                        if (conservative != null) s += '<div style="display:flex;justify-content:space-between;gap:12px"><span style="color:var(--chart-series-conservative, #2dd4bf)">' + t('home.p10') + ':</span><span>' + window.SFMLI18n.formatNumber(conservative, 2) + ' kWh</span></div>';
                        if (hybrid != null) s += '<div style="display:flex;justify-content:space-between;gap:12px"><span style="color:var(--chart-hybrid, #38bdf8)">' + t('home.hybrid') + ':</span><span>' + window.SFMLI18n.formatNumber(hybrid, 2) + ' kWh</span></div>';
                        if (tfs != null) s += '<div style="display:flex;justify-content:space-between;gap:12px"><span style="color:var(--chart-series-ai, #a855f7)">' + t('home.tfs') + ':</span><span>' + window.SFMLI18n.formatNumber(Number(tfs), 2) + ' kWh</span></div>';
                        s += '<div style="display:flex;justify-content:space-between;gap:12px"><span style="color:var(--chart-actual, #22c55e)">' + t('common.actual') + ':</span><span>' + (act == null ? '--' : window.SFMLI18n.formatNumber(act, 2) + ' kWh') + '</span></div>';
                        if (delta != null) s += '<div style="display:flex;justify-content:space-between;gap:12px"><span style="color:#94a3b8">' + t('common.yield') + ' &Delta;:</span><span style="color:' + forecastBandColor(parseFloat(delta)) + '">' + (parseFloat(delta) >= 0 ? '+' : '') + window.SFMLI18n.formatNumber(delta, 1) + '%</span></div>';
                        if (forecastError != null) s += '<div style="display:flex;justify-content:space-between;gap:12px"><span style="color:#94a3b8">' + t('solar.weeklyTable.forecastError') + ':</span><span style="color:' + forecastBandColor(parseFloat(forecastError)) + '">' + (parseFloat(forecastError) >= 0 ? '+' : '') + window.SFMLI18n.formatNumber(forecastError, 1) + '%</span></div>';
                        s += '<div style="border-top:1px solid color-mix(in srgb, var(--text-primary) 15%, transparent);margin:6px 0 4px"></div>';
                        s += '<div style="font-size:12px;color:#8b949e;margin-bottom:3px">AI Stack:</div>';
                        s += '<div style="display:flex;justify-content:space-between;gap:12px;font-size:12px"><span>' + t('home.mlShare') + ':</span><span>' + t('home.aiActive') + '</span></div>';
                        s += '<div style="display:flex;justify-content:space-between;gap:12px;font-size:12px"><span>' + t('settings.confidence') + ':</span><span>' + window.SFMLI18n.formatNumber(conf, 0) + '%</span></div>';
                        s += '<div style="display:flex;justify-content:space-between;gap:12px;font-size:12px"><span>' + t('home.method') + ':</span><span>' + method + '</span></div>';
                        if (temp != null || rad != null || clouds != null) {
                            s += '<div style="border-top:1px solid color-mix(in srgb, var(--text-primary) 15%, transparent);margin:6px 0 4px"></div>';
                            s += '<div style="font-size:12px;color:#8b949e;margin-bottom:3px">' + t('nav.weather') + ':</div>';
                            if (temp != null) s += '<div style="display:flex;justify-content:space-between;font-size:12px"><span>' + t('home.tempShort') + ':</span><span>' + window.SFMLI18n.formatNumber(temp, 1) + '\u00B0C</span></div>';
                            if (clouds != null) s += '<div style="display:flex;justify-content:space-between;font-size:12px"><span>' + t('home.cloudsShort') + ':</span><span>' + window.SFMLI18n.formatNumber(clouds, 0) + '%</span></div>';
                            if (rad != null) s += '<div style="display:flex;justify-content:space-between;font-size:12px"><span>' + t('home.irradianceShort') + ':</span><span>' + window.SFMLI18n.formatNumber(rad, 0) + ' W/m\u00B2</span></div>';
                        }
                        s += '</div>';
                        return s;
                    }
                },
                xAxis: {
                    type: 'category',
                    data: forecastData.hours.map(h => String(h).padStart(2, '0')),
                    axisLine: { show: false },
                    axisLabel: { color: getThemeColor('--text-secondary', '#8b949e'), fontSize: 12, margin: 12 },
                },
                yAxis: {
                    type: 'value',
                    name: 'kWh',
                    nameTextStyle: { color: getThemeColor('--text-secondary', '#8b949e'), fontSize: 12 },
                    axisLine: { show: false },
                    splitLine: { lineStyle: { color: getThemeColor('--border-default', window.sfmlThemeColor?.("--text-primary", 0.025) || "rgba(245, 238, 227, 0.025)"), type: 'dashed' } },
                    axisLabel: { color: getThemeColor('--text-secondary', '#8b949e'), fontSize: 12 },
                },
                series: [
                    // P10 lower boundary (invisible, stacked base)
                    {
                        name: '__P10BandBase',
                        type: 'line',
                        data: uncertaintyP10,
                        lineStyle: { opacity: 0 },
                        itemStyle: { opacity: 0 },
                        symbol: 'none',
                        smooth: true, connectNulls: false,
                        stack: 'band',
                        areaStyle: { color: 'transparent' },
                        z: 1,
                    },
                    {
                        name: 'Unsicherheit',
                        type: 'line',
                        data: p90.map((v, i) => (v == null || uncertaintyP10[i] == null) ? null : Math.max(0, v - uncertaintyP10[i])),
                        lineStyle: { opacity: 0 },
                        itemStyle: { opacity: 0 },
                        symbol: 'none',
                        smooth: true, connectNulls: false,
                        stack: 'band',
                        areaStyle: { color: (window.sfmlThemeColor?.("--chart-forecast", 0.06) || 'rgba(251,191,36,0.06)') },
                        z: 1,
                    },
                    // Learned shadow windows (today only) as overlay on the yield curve
                    {
                        id: 'shadow-windows',
                        name: '__ShadowWindows',
                        type: 'line',
                        data: [],
                        silent: true,
                        markArea: {
                            silent: true,
                            label: { show: true, position: 'insideTop', color: getThemeColor('--text-muted', '#94a3b8'), fontSize: 12 },
                            data: shadowMarkAreas(),
                        },
                        z: 0,
                    },
                    {
                        name: 'Prognose',
                        type: 'line',
                        data: forecastData.forecast,
                        lineStyle: { color: (window.sfmlThemeColor?.("--chart-forecast") || "#fbbf24"), width: 3, shadowColor: (window.sfmlThemeColor?.("--chart-forecast", 0.25) || 'rgba(251,191,36,0.25)'), shadowBlur: 10, shadowOffsetY: 3 },
                        itemStyle: { color: (window.sfmlThemeColor?.("--chart-forecast") || "#fbbf24") },
                        symbol: 'none',
                        smooth: true, connectNulls: false,
                        z: 5,
                    },
                    ...(hasConservativeForecast.value ? [{
                        name: 'P10',
                        type: 'line',
                        data: forecastData.conservative,
                        lineStyle: { color: (window.sfmlThemeColor?.("--chart-series-conservative") || "#2dd4bf"), width: 2, type: 'dashed', shadowColor: (window.sfmlThemeColor?.("--chart-series-conservative", 0.18) || 'rgba(45,212,191,0.18)'), shadowBlur: 6 },
                        itemStyle: { color: (window.sfmlThemeColor?.("--chart-series-conservative") || "#2dd4bf") },
                        symbol: 'none',
                        smooth: true,
                        connectNulls: false,
                        z: 5,
                    }] : []),
                    ...(hasHybridForecast.value ? [{
                        name: 'Hybrid',
                        type: 'line',
                        data: forecastData.hybrid,
                        lineStyle: { color: (window.sfmlThemeColor?.("--chart-hybrid") || "#38bdf8"), width: 2, type: 'dashed', shadowColor: (window.sfmlThemeColor?.("--chart-hybrid", 0.2) || 'rgba(56,189,248,0.2)'), shadowBlur: 6 },
                        itemStyle: { color: (window.sfmlThemeColor?.("--chart-hybrid") || "#38bdf8") },
                        symbol: 'none',
                        smooth: true,
                        connectNulls: false,
                        z: 5,
                    }] : []),
                    ...(hasTfsForecast.value ? [{
                        name: 'TFS',
                        type: 'line',
                        data: forecastData.tfs,
                        lineStyle: { color: (window.sfmlThemeColor?.("--chart-series-ai") || "#a855f7"), width: 2, type: 'dotted', shadowColor: (window.sfmlThemeColor?.("--chart-series-ai", 0.2) || 'rgba(168,85,247,0.2)'), shadowBlur: 6 },
                        itemStyle: { color: (window.sfmlThemeColor?.("--chart-series-ai") || "#a855f7") },
                        symbol: 'none',
                        smooth: true,
                        connectNulls: false,
                        z: 5,
                    }] : []),
                    // IST line — only show up to current hour, null for future
                    {
                        name: 'IST',
                        type: 'line',
                        data: actualRows,
                        lineStyle: { color: (window.sfmlThemeColor?.("--chart-actual") || "#22c55e"), width: 3, shadowColor: (window.sfmlThemeColor?.("--chart-actual", 0.3) || 'rgba(34,197,94,0.3)'), shadowBlur: 12, shadowOffsetY: 3 },
                        itemStyle: { color: (window.sfmlThemeColor?.("--chart-actual") || "#22c55e") },
                        symbol: 'none',
                        smooth: true,
                        connectNulls: false,
                        areaStyle: {
                            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                                { offset: 0, color: (window.sfmlThemeColor?.("--chart-actual", 0.18) || 'rgba(34,197,94,0.18)') },
                                { offset: 1, color: (window.sfmlThemeColor?.("--chart-actual", 0) || 'rgba(34,197,94,0)') }
                            ])
                        },
                        z: 6,
                    },
                    // Now marker
                    ...(isSelectedToday.value && forecastData.hours.includes(nowHour) ? [{
                        type: 'line',
                        markLine: {
                            silent: true,
                            symbol: 'none',
                            lineStyle: { color: getThemeColor('--text-muted', window.sfmlThemeColor?.("--text-primary", 0.25) || "rgba(245, 238, 227, 0.25)"), width: 1, type: 'dashed' },
                            label: { show: true, formatter: t('home.now'), color: getThemeColor('--text-secondary', '#f0f6fc'), fontSize: 12, position: 'start', backgroundColor: getThemeColor('--bg-app', 'rgba(10,14,20,0.85)'), padding: [2, 4], borderRadius: 4 },
                            data: [{ xAxis: String(nowHour).padStart(2, '0') }],
                        },
                        data: [],
                    }] : []),
                ],
                legend: {
                    show: true,
                    top: 0,
                    right: 10,
                    textStyle: { color: getThemeColor('--text-secondary', '#8b949e'), fontSize: 12 },
                    // Series names are stable internal identifiers ("Prognose"/"IST"/…)
                    // so legend selection state survives across locale changes;
                    // formatter renders the localized label.
                    data: ['Prognose', ...(hasConservativeForecast.value ? ['P10'] : []), ...(hasHybridForecast.value ? ['Hybrid'] : []), ...(hasTfsForecast.value ? ['TFS'] : []), 'IST', 'Unsicherheit'],
                    formatter: (name) => ({
                        Prognose: t('common.forecast'),
                        P10: t('home.p10'),
                        Hybrid: t('home.hybrid'),
                        TFS: t('home.tfs'),
                        IST: t('common.actual'),
                        Unsicherheit: t('home.uncertainty'),
                    }[name] || name),
                    selected: {
                        Prognose: forecastLegendSelected.Prognose,
                        P10: forecastLegendSelected.P10,
                        Hybrid: forecastLegendSelected.Hybrid,
                        TFS: forecastLegendSelected.TFS,
                        IST: forecastLegendSelected.IST,
                        Unsicherheit: forecastLegendSelected.Unsicherheit,
                    },
                },
            });
        }

        // ========== POWER CHART ==========

        function updatePowerChart() {
            if (!powerChartInstance || !powerData.value.length) return;

            const data = getSolarWindowedPowerData(powerData.value);
            const times = data.map(d => {
                if (typeof d.hour_key === 'string' && d.hour_key.length >= 16) {
                    return d.hour_key.slice(11, 16);
                }
                return formatHaTime(d.local_timestamp || d.timestamp || d.time, { hour: '2-digit', minute: '2-digit' });
            });

            const solarPower = data.map(d => d.solar_power ?? 0);

            powerChartInstance.setOption({
                backgroundColor: 'transparent',
                grid: { top: 30, right: 20, bottom: 30, left: 50 },
                tooltip: {
                    trigger: 'axis',
                    confine: true,
                    backgroundColor: getThemeColor('--bg-card', 'rgba(21, 28, 44, 0.85)'),
                    borderColor: window.sfmlThemeColor?.("--text-primary", 0.08) || "rgba(245, 238, 227, 0.08)",
                    borderWidth: 1,
                    borderRadius: 12,
                    padding: [10, 14],
                    extraCssText: 'backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px); box-shadow: 0 8px 32px 0 rgba(0,0,0,0.3); border: 1px solid color-mix(in srgb, var(--text-primary) 6%, transparent)',
                    textStyle: { color: getThemeColor('--text-primary', '#f0f6fc'), fontSize: 12, fontFamily: 'var(--font-family)' },
                    formatter: function(params) {
                        const val = params[0]?.value ?? 0;
                        const formattedVal = val >= 1000 ? window.SFMLI18n.formatNumber(val/1000, 2) + ' kW' : window.SFMLI18n.formatNumber(val, 0) + ' W';
                        return '<div style="font-family:var(--font-family)">'
                             + '<div style="font-weight:700;font-size:12px;margin-bottom:4px">' + params[0].axisValue + '</div>'
                             + '<div style="display:flex;justify-content:space-between;align-items:center;font-size:12px;gap:12px">'
                             + '<span><span style="display:inline-block;margin-right:4px;border-radius:10px;width:8px;height:8px;background-color:var(--solar, #fbbf24);"></span>' + t('home.pvPower') + ':</span>'
                             + '<span style="font-weight:700;font-family:var(--font-mono)">' + formattedVal + '</span></div>'
                             + '</div>';
                    }
                },
                xAxis: {
                    type: 'category',
                    data: times,
                    axisLine: { show: false },
                    axisLabel: {
                        color: getThemeColor('--text-secondary', '#8b949e'),
                        fontSize: 12,
                        hideOverlap: true,
                        margin: 10
                    },
                },
                yAxis: {
                    type: 'value',
                    axisLine: { show: false },
                    axisTick: { show: false },
                    splitLine: { lineStyle: { color: getThemeColor('--border-default', window.sfmlThemeColor?.("--text-primary", 0.02) || "rgba(245, 238, 227, 0.02)"), type: 'dashed' } },
                    axisLabel: { color: getThemeColor('--text-secondary', '#8b949e'), fontSize: 12, formatter: v => v >= 1000 ? window.SFMLI18n.formatNumber(v/1000, 1)+' kW' : window.SFMLI18n.formatNumber(v, 0) + ' W' },
                },
                series: [
                    {
                        name: 'PV-Leistung',
                        type: 'line',
                        data: solarPower,
                        lineStyle: { color: (window.sfmlThemeColor?.("--solar") || "#fbbf24"), width: 3, shadowColor: (window.sfmlThemeColor?.("--solar", 0.3) || 'rgba(251,191,36,0.3)'), shadowBlur: 10, shadowOffsetY: 3 },
                        itemStyle: { color: (window.sfmlThemeColor?.("--solar") || "#fbbf24") },
                        symbol: 'none',
                        smooth: true,
                        areaStyle: {
                            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                                { offset: 0, color: (window.sfmlThemeColor?.("--solar", 0.18) || 'rgba(251,191,36,0.18)') },
                                { offset: 1, color: (window.sfmlThemeColor?.("--solar", 0) || 'rgba(251,191,36,0)') }
                            ])
                        },
                    },
                ],
                legend: {
                    show: true,
                    data: ['PV-Leistung'],
                    formatter: (name) => name === 'PV-Leistung' ? t('home.pvPower') : name,
                    top: 0, right: 10, textStyle: { color: getThemeColor('--text-secondary', '#8b949e'), fontSize: 12 },
                },
            });
        }

        function updateBatteryChart() {
            if (!batteryChartInstance && batteryChartEl.value && typeof echarts !== 'undefined') {
                batteryChartInstance = echarts.init(batteryChartEl.value, null, { renderer: 'canvas' });
                observeChartContainer(batteryChartEl.value, batteryChartInstance);
            }
            if (!batteryChartInstance || !batterySocSensorConfigured.value) return;

            const data = powerData.value;
            const dayStart = new Date(`${selectedDateKey.value}T00:00:00`);
            const dayEnd = new Date(dayStart.getTime() + 24 * 3600000);
            const toTimeValue = (point) => {
                const raw = point.local_timestamp || point.timestamp || point.time;
                if (!raw) return null;
                const timestamp = new Date(raw).getTime();
                return Number.isFinite(timestamp) ? timestamp : null;
            };
            const socSeries = data
                .map((point) => {
                    if (point.battery_soc == null) return null;
                    const timestamp = toTimeValue(point);
                    const soc = Number(point.battery_soc);
                    return timestamp == null || !Number.isFinite(soc) ? null : [timestamp, soc];
                })
                .filter(Boolean);
            if (!socSeries.length && flow.battery_soc != null) {
                const soc = Number(flow.battery_soc);
                if (Number.isFinite(soc)) {
                    socSeries.push([currentHaInstant().getTime(), soc]);
                }
            }
            if (!socSeries.length) return;

            batteryChartInstance.setOption({
                backgroundColor: 'transparent',
                grid: { top: 52, right: 24, bottom: 44, left: 56 },
                tooltip: {
                    trigger: 'axis',
                    confine: true,
                    backgroundColor: getThemeColor('--bg-card', 'rgba(21, 28, 44, 0.85)'),
                    borderColor: window.sfmlThemeColor?.("--text-primary", 0.08) || "rgba(245, 238, 227, 0.08)",
                    borderWidth: 1,
                    borderRadius: 12,
                    padding: [10, 14],
                    extraCssText: 'backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px); box-shadow: 0 8px 32px 0 rgba(0,0,0,0.3); border: 1px solid color-mix(in srgb, var(--text-primary) 6%, transparent)',
                    textStyle: { color: getThemeColor('--text-primary', '#f0f6fc'), fontSize: 12, fontFamily: 'var(--font-family)' },
                    formatter: function(params) {
                        const axisTime = Number(params[0]?.axisValue);
                        let point = params[0]?.data;
                        if (Number.isFinite(axisTime)) {
                            let bestDistance = Infinity;
                            socSeries.forEach((candidate) => {
                                const distance = Math.abs(candidate[0] - axisTime);
                                if (distance < bestDistance) {
                                    bestDistance = distance;
                                    point = candidate;
                                }
                            });
                        }
                        if (!point) return '';
                        const soc = Number(point[1]);
                        let html = '<div style="font-family:var(--font-family);min-width:170px">';
                        html += '<div style="font-weight:700;font-size:12px;margin-bottom:6px">' + formatHaTime(point[0], { hour: '2-digit', minute: '2-digit' }) + '</div>';
                        html += '<div style="display:flex;justify-content:space-between;gap:14px"><span style="color:var(--accent, #38bdf8)">Akkuladung:</span><span style="font-family:var(--font-mono);font-weight:700">' + window.SFMLI18n.formatNumber(soc, 0) + '%</span></div>';
                        html += '</div>';
                        return html;
                    }
                },
                xAxis: {
                    type: 'time',
                    min: dayStart.getTime(),
                    max: dayEnd.getTime(),
                    minInterval: 3600000,
                    axisLine: { show: false },
                    axisTick: { show: true, alignWithLabel: true },
                    axisLabel: {
                        color: getThemeColor('--text-secondary', '#8b949e'),
                        fontSize: 12,
                        margin: 10,
                        hideOverlap: true,
                        showMinLabel: true,
                        showMaxLabel: true,
                        formatter: value => formatHaTime(value, { hour: '2-digit' })
                    },
                },
                yAxis: {
                    type: 'value',
                    min: 0,
                    max: 100,
                    interval: 20,
                    axisLine: { show: false },
                    axisTick: { show: false },
                    splitLine: { lineStyle: { color: getThemeColor('--border-default', window.sfmlThemeColor?.("--text-primary", 0.02) || "rgba(245, 238, 227, 0.02)"), type: 'dashed' } },
                    axisLabel: { color: getThemeColor('--text-secondary', '#8b949e'), fontSize: 12, formatter: v => `${window.SFMLI18n.formatNumber(v, 0)}%` },
                },
                series: [
                    {
                        name: 'Akkuladung',
                        type: 'line',
                        data: socSeries,
                        lineStyle: { color: (window.sfmlThemeColor?.("--accent") || "#38bdf8"), width: 2.5, shadowColor: (window.sfmlThemeColor?.("--accent", 0.18) || 'rgba(56,189,248,0.18)'), shadowBlur: 8 },
                        itemStyle: { color: (window.sfmlThemeColor?.("--accent") || "#38bdf8") },
                        symbol: socSeries.length > 1 ? 'none' : 'circle',
                        symbolSize: 6,
                        smooth: true,
                        connectNulls: true,
                        areaStyle: {
                            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                                { offset: 0, color: (window.sfmlThemeColor?.("--accent", 0.18) || 'rgba(56,189,248,0.18)') },
                                { offset: 1, color: (window.sfmlThemeColor?.("--accent", 0) || 'rgba(56,189,248,0)') }
                            ])
                        },
                    },
                ],
                legend: {
                    show: false,
                    data: ['Akkuladung'],
                    top: 8,
                    left: 16,
                    textStyle: { color: getThemeColor('--text-secondary', '#8b949e'), fontSize: 12 },
                },
            });
            batteryChartInstance.resize();
        }

        // Sync from parent liveData
        watch(() => props.liveData, (ld) => {
            if (ld.solar_power != null) flow.solar_power = ld.solar_power;
            if (ld.home_consumption != null) flow.home_consumption = ld.home_consumption;
            if (ld.battery_soc != null) flow.battery_soc = ld.battery_soc;
            if (ld.battery_power != null) flow.battery_power = ld.battery_power;
            if (ld.solar_to_house != null) flow.solar_to_house = ld.solar_to_house;
            if (ld.solar_to_battery != null) flow.solar_to_battery = ld.solar_to_battery;
            if (ld.battery_to_house != null) flow.battery_to_house = ld.battery_to_house;
            if (ld.grid_to_house != null) flow.grid_to_house = ld.grid_to_house;
            if (ld.house_to_grid != null) flow.house_to_grid = ld.house_to_grid;
            if (ld.grid_to_battery != null) flow.grid_to_battery = ld.grid_to_battery;
        }, { deep: true });

        watch(() => props.config?.theme, () => {
            nextTick(() => {
                updateForecastChart();
                updatePowerChart();
                updateBatteryChart();
                for (const chart of Object.values(pgChartInstances)) {
                    if (chart) chart.dispose();
                }
                Object.keys(pgChartInstances).forEach((key) => {
                    delete pgChartInstances[key];
                });
                loadPanelGroups();
            });
        });

        // Lifecycle
        let clockTimer = null;
        let flowTimer = null;
        let powerTimer = null;
        let forecastTimer = null;
        let shadowTimer = null;
        let infoTimer = null;
        let smartChargingTimer = null;

        onMounted(async () => {
            if (window.matchMedia) {
                liveFlowMedia = window.matchMedia('(max-width: 760px)');
                syncLiveFlowNarrow();
                liveFlowMedia.addEventListener?.('change', syncLiveFlowNarrow);
            }
            updateClock();
            clockTimer = setInterval(updateClock, 1000);
            restoreForecastLegendSelected();

            await nextTick();

            // Init forecast chart
            if (forecastChartEl.value && typeof echarts !== 'undefined') {
                forecastChartInstance = echarts.init(forecastChartEl.value, null, { renderer: 'canvas' });
                observeChartContainer(forecastChartEl.value, forecastChartInstance);
                forecastChartInstance.on('legendselectchanged', (event) => {
                    if (!event?.selected) return;
                    Object.keys(forecastLegendSelected).forEach((key) => {
                        if (typeof event.selected[key] === 'boolean') {
                            forecastLegendSelected[key] = event.selected[key];
                        }
                    });
                    persistForecastLegendSelected();
                });
            }
            // Init power chart
            if (powerChartEl.value && typeof echarts !== 'undefined') {
                powerChartInstance = echarts.init(powerChartEl.value, null, { renderer: 'canvas' });
                observeChartContainer(powerChartEl.value, powerChartInstance);
            }
            if (batteryChartEl.value && typeof echarts !== 'undefined') {
                batteryChartInstance = echarts.init(batteryChartEl.value, null, { renderer: 'canvas' });
                observeChartContainer(batteryChartEl.value, batteryChartInstance);
            }

            resizeHandler = () => {
                if (forecastChartInstance) forecastChartInstance.resize();
                if (powerChartInstance) powerChartInstance.resize();
                if (batteryChartInstance) batteryChartInstance.resize();
            };
            window.addEventListener('resize', resizeHandler);

            // Load all data
            await Promise.allSettled([
                loadEnergyFlow(),
                loadForecastData(),
                loadPowerHistory(),
                loadInfoPanel(),
                loadPanelGroups(),
                loadSmartChargingStatus(),
                loadShadowToday(),
            ]);

            // Refresh intervals
            const visible = (fn) => () => { if (!document.hidden) fn(); };
            flowTimer = setInterval(visible(loadEnergyFlow), 15000);
            powerTimer = setInterval(visible(loadPowerHistory), 60000);
            forecastTimer = setInterval(visible(loadForecastData), 60000);
            shadowTimer = setInterval(visible(loadShadowToday), 15 * 60 * 1000);
            infoTimer = setInterval(visible(loadInfoPanel), 60000);
            smartChargingTimer = setInterval(visible(loadSmartChargingStatus), 15000);
        });

        const getConsumerName = (key) => {
            const names = {
                heatpump: t('flow.consumer.heatpump') || 'Wärmepumpe',
                heatingrod: t('flow.consumer.heatingrod') || 'Heizstab',
                wallbox: t('flow.consumer.wallbox') || 'Wallbox',
            };
            return names[key] || key;
        };

        onUnmounted(() => {
            liveFlowMedia?.removeEventListener?.('change', syncLiveFlowNarrow);
            if (clockTimer) clearInterval(clockTimer);
            if (flowTimer) clearInterval(flowTimer);
            if (powerTimer) clearInterval(powerTimer);
            if (forecastTimer) clearInterval(forecastTimer);
            if (shadowTimer) clearInterval(shadowTimer);
            if (infoTimer) clearInterval(infoTimer);
            if (smartChargingTimer) clearInterval(smartChargingTimer);
            if (chartResizeFrame) {
                cancelAnimationFrame(chartResizeFrame);
                chartResizeFrame = 0;
            }
            pendingChartResizes.clear();
            if (chartResizeObserver) {
                chartResizeObserver.disconnect();
                chartResizeObserver = null;
            }
            if (forecastChartInstance) { forecastChartInstance.dispose(); forecastChartInstance = null; }
            if (powerChartInstance) { powerChartInstance.dispose(); powerChartInstance = null; }
            if (batteryChartInstance) { batteryChartInstance.dispose(); batteryChartInstance = null; }
            for (const chart of Object.values(pgChartInstances)) {
                if (chart) chart.dispose();
            }
            Object.keys(pgChartInstances).forEach((key) => {
                delete pgChartInstances[key];
            });
            if (resizeHandler) window.removeEventListener('resize', resizeHandler);
        });

        const getWeatherSymbol = (condition, cloudCover) => {
            return WEATHER_SYMBOLS[condition] || (cloudCover != null
                ? (cloudCover >= 80 ? '☁' : cloudCover >= 35 ? '⛅' : '☀')
                : '☀️');
        };

        const handbookUrl = computed(() => (
            locale.value === 'de'
                ? 'https://www.solarforecastml.com/de/'
                : 'https://www.solarforecastml.com/en/'
        ));

        return {
            forecastChartEl, powerChartEl, batteryChartEl, sparklineRefs,
            flow, panels, panelHistory, infoData, flowStatusChips, panelGroupsData, pgChartRefs,
            forecastData, powerData, dailyForecasts,
            selectedDayLabel, isSelectedToday, canSelectNextDay,
            selectPreviousDay, selectNextDay, selectToday,
            fmtKwh, groupHasHourly, panelDayProgressPercent, panelDayProgressColor,
            panelDayProgressTitle, panelGroupMetaLine, panelGroupMetaTitle,
            weatherTrace, hasWeatherTrace,
            currentTime, lastPowerUpdate,
            isNightTime, forecastTotal, forecastDayKpiValue, usesHybridDayTotal, restOfDayForecastTotal, hybridForecastTotal, conservativeForecastTotal, hasHybridForecast, devOn, quality30Sentence,
            trustBand, shadowTimeline,
            hasConservativeForecast,
            actualTotal, deviationPercent, deviationLabel, hybridDeviationPercent,
            hybridDeviationLabel, cleanEvalStats, todayLearningBasisLabel,
            dayQualityLabel, dayErrorLabel, dayLearningBasisLabel, dayDiscardedLabel,
            todayDiscardedLearningLabel, todayCoverageExplanation,
            todayForecastErrorPercent, todayForecastAccuracyPercent, todayForecastErrorLabel,
            todayForecastErrorIcon,
            forecastDeviationKwh, forecastDeviationKwhLabel,
            hubbleView, hubbleExpanded, hubbleQuestion,
            getGridPower, getGridLabel, fmtKw, fmtW,
            forecastBandColor, forecastBandColorFromAccuracy, yieldDeviationColor,
            getSparklinePath, getSparklineAreaPath,
            getWeatherSymbol, statusChipClass, statusChipTitle,
            consumers, liveFlow, batteryPowerText, batteryStateTextLocal,
            batteryStateClass, gridPowerAbsText, gridStateTextLocal,
            gridStateColorClass, gridImportW, gridUnknown, localText,
            hasBatteryChart, batteryChartStats,
            getConsumerName,
            smartChargingLine, smartChargingHeadline, smartChargingWhy, smartChargingNext,
            setupIncomplete, smartChargingAmpel,
            handbookUrl,
        };
    }
};

// CSS injected once
(function injectHomeStyles() {
    if (document.getElementById('sfml-home-v17-styles')) return;
    const style = document.createElement('style');
    style.id = 'sfml-home-v17-styles';
    style.textContent = `
        .hubble-card {
            margin-top: var(--space-lg);
            padding: var(--space-lg);
            border: 1px solid var(--border-default);
            border-radius: var(--radius-lg);
            background: var(--bg-card);
            backdrop-filter: var(--glass-blur);
            -webkit-backdrop-filter: var(--glass-blur);
            transition: border-color var(--transition-normal);
        }
        .sc-home-status {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            gap: 8px;
            width: 100%;
            margin-top: 8px;
            padding: 6px 0 0;
            border: 0;
            background: transparent;
            color: var(--text-primary);
            font: 600 0.85rem var(--font-family);
            text-align: left;
            cursor: pointer;
        }
        .sc-home-status:hover {
            color: var(--accent, #38bdf8);
        }
        .sc-status-ampel {
            width: 10px;
            height: 10px;
            border-radius: 50%;
            flex-shrink: 0;
            background: var(--sc-ampel, var(--text-muted, #9ca3af));
        }
        .sc-status-load { --sc-ampel: var(--success, #5bd8a6); }
        .sc-status-wait { --sc-ampel: var(--info, #60c5ff); }
        .sc-status-idle { --sc-ampel: var(--text-muted, #9ca3af); }
        .sc-status-warn { --sc-ampel: var(--warning, #e9a94b); }
        .sc-home-setup-badge {
            font-size: 0.75rem;
            font-weight: 700;
            color: var(--house, #92400e);
            background: var(--solar, #fde68a);
            border-radius: 999px;
            padding: 2px 8px;
        }
        .hubble-card:hover {
            border-color: var(--border-hover);
        }
        .day-history-nav {
            display: inline-flex;
            align-items: center;
            gap: 6px;
            margin-left: auto;
            padding: 3px;
            border: 1px solid var(--border-default);
            border-radius: 8px;
            background: color-mix(in srgb, var(--text-primary) 3%, transparent);
        }
        .day-nav-button,
        .day-nav-today {
            min-width: 30px;
            height: 28px;
            border: 0;
            border-radius: 6px;
            color: var(--text-primary);
            background: transparent;
            font: 700 0.85rem var(--font-family);
            cursor: pointer;
        }
        .day-nav-button:hover:not(:disabled),
        .day-nav-today:hover {
            background: color-mix(in srgb, var(--text-primary) 8%, transparent);
        }
        .day-nav-button:disabled {
            opacity: 0.35;
            cursor: default;
        }
        .day-nav-label {
            min-width: 74px;
            text-align: center;
            color: var(--text-secondary);
            font: 700 0.78rem var(--font-mono);
        }
        .day-nav-today {
            padding: 0 9px;
            color: var(--accent);
        }
        .hubble-header {
            display: grid;
            grid-template-columns: 48px minmax(170px, auto) minmax(360px, 1fr);
            align-items: center;
            gap: var(--space-md);
            margin-bottom: 12px;
        }
        
        .hubble-sensor-ring-container {
            position: relative;
            width: 48px;
            height: 48px;
            flex: 0 0 auto;
        }
        .hubble-sensor-ring-container .hubble-persona {
            position: absolute;
            top: 50%;
            left: 50%;
            width: 34px;
            height: 34px;
            margin: -17px 0 0 -17px;
            object-fit: cover;
            clip-path: circle(50%);
            border-radius: 50%;
            background: #05121a;
            box-shadow: 0 0 6px color-mix(in srgb, var(--accent, rgb(62, 201, 255)) 35%, transparent);
        }
        .hubble-sensor-ring-container .hubble-persona.pulse {
            animation: hubble-persona-glow 2.4s ease-in-out infinite;
        }
        @keyframes hubble-persona-glow {
            0%, 100% { box-shadow: 0 0 4px color-mix(in srgb, var(--accent, rgb(62, 201, 255)) 25%, transparent); }
            50% { box-shadow: 0 0 10px color-mix(in srgb, var(--accent, rgb(62, 201, 255)) 60%, transparent); }
        }
        .hubble-sensor-ring {
            width: 100%;
            height: 100%;
            display: block;
        }
        .hubble-sensor-ring .ring-bg {
            fill: none;
            stroke: color-mix(in srgb, var(--text-primary) 8%, transparent);
            stroke-width: 6px;
        }
        .hubble-sensor-ring .ring-active {
            fill: none;
            stroke-width: 6px;
            stroke-linecap: round;
            transform-origin: center;
            stroke-dasharray: 200;
            stroke-dashoffset: 80;
            animation: hubble-ring-rotate 6s linear infinite;
        }
        .hubble-sensor-ring .ring-active.morning,
        .hubble-sensor-ring .ring-active.midday,
        .hubble-sensor-ring .ring-active.evening {
            stroke: var(--accent);
        }
        
        .hubble-sensor-ring .hubble-mark {
            color: var(--accent);
            transform-origin: center;
        }
        .hubble-sensor-ring .hubble-mark circle,
        .hubble-sensor-ring .hubble-mark path {
            fill: none;
            stroke: currentColor;
            stroke-width: 1.6;
            stroke-linecap: round;
        }
        .hubble-sensor-ring .hubble-mark.pulse {
            animation: hubble-core-pulse 2s ease-in-out infinite;
        }

        @keyframes hubble-ring-rotate {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
        }
        @keyframes hubble-core-pulse {
            0%, 100% { transform: scale(1); opacity: 0.95; }
            50% { transform: scale(1.15); opacity: 0.70; }
        }

        .hubble-heading {
            display: flex;
            flex-direction: column;
            gap: 2px;
            min-width: 0;
        }
        .hubble-kicker {
            color: var(--accent);
            font-size: 0.75rem;
            font-weight: 700;
            letter-spacing: 0.08em;
            text-transform: uppercase;
        }
        .hubble-moment {
            color: var(--text-muted);
            font-size: 0.78rem;
            font-weight: 600;
        }
        .hubble-day-balance {
            min-width: 0;
            padding: 2px 0;
        }
        .hubble-day-balance-heading {
            display: flex;
            align-items: baseline;
            justify-content: space-between;
            gap: var(--space-md);
        }
        .hubble-day-balance-title {
            color: var(--accent);
            font-size: 0.75rem;
            font-weight: 800;
            text-transform: uppercase;
            letter-spacing: 0.06em;
        }
        .hubble-day-balance-total {
            display: inline-flex;
            align-items: baseline;
            gap: 5px;
            color: var(--text-secondary);
            font-family: var(--font-mono);
            font-size: 0.75rem;
        }
        .hubble-day-balance-total strong {
            color: var(--text-primary);
            font-size: 1.12rem;
        }
        .hubble-day-balance-subtitle {
            margin-top: -2px;
            color: var(--text-muted);
            font-size: 0.75rem;
        }
        .hubble-day-balance-bar {
            display: flex;
            width: 100%;
            height: 8px;
            margin: 7px 0 6px;
            overflow: hidden;
            border-radius: 4px;
            background: rgba(148, 163, 184, 0.14);
        }
        .hubble-day-balance-segment {
            display: block;
            height: 100%;
            min-width: 0;
        }
        .hubble-day-balance-segment.solar,
        .hubble-day-balance-dot.solar { background: var(--solar, #fbbf24); }
        .hubble-day-balance-segment.battery,
        .hubble-day-balance-dot.battery { background: var(--success, #22c55e); }
        .hubble-day-balance-segment.grid,
        .hubble-day-balance-dot.grid { background: var(--chart-series-ai, #a855f7); }
        .hubble-day-balance-segment.unknown,
        .hubble-day-balance-dot.unknown { background: #64748b; }
        .hubble-day-balance-sources {
            display: flex;
            align-items: center;
            flex-wrap: wrap;
            gap: 5px 14px;
        }
        .hubble-day-balance-source {
            display: inline-grid;
            grid-template-columns: 7px auto auto auto;
            align-items: baseline;
            gap: 4px;
            white-space: nowrap;
            color: var(--text-secondary);
            font-size: 0.75rem;
        }
        .hubble-day-balance-dot {
            align-self: center;
            width: 7px;
            height: 7px;
            border-radius: 50%;
        }
        .hubble-day-balance-source strong {
            color: var(--text-primary);
            font-family: var(--font-mono);
            font-size: 0.75rem;
        }
        .hubble-day-balance-percent {
            color: var(--text-muted);
            font-family: var(--font-mono);
        }
        .hubble-energy-chain {
            margin: 0 0 12px;
            padding: 12px 0;
            border-top: 1px solid var(--border-default);
            border-bottom: 1px solid var(--border-default);
        }
        .hubble-energy-chain-heading {
            display: flex;
            align-items: flex-start;
            justify-content: space-between;
            gap: var(--space-md);
            margin-bottom: 8px;
        }
        .hubble-energy-chain-heading > div {
            display: flex;
            flex-direction: column;
            gap: 2px;
        }
        .hubble-energy-chain-kicker {
            color: var(--accent);
            font-size: 0.76rem;
            font-weight: 800;
            text-transform: uppercase;
            letter-spacing: 0.06em;
        }
        .hubble-energy-chain-subtitle {
            color: var(--text-muted);
            font-size: 0.75rem;
        }
        .hubble-energy-chain-status {
            flex: 0 0 auto;
            padding: 4px 8px;
            border: 1px solid color-mix(in srgb, var(--success, rgb(34, 197, 94)) 28%, transparent);
            border-radius: 6px;
            color: var(--success, #22c55e);
            background: color-mix(in srgb, var(--success, rgb(34, 197, 94)) 7%, transparent);
            font-size: 0.75rem;
            font-weight: 750;
        }
        .hubble-energy-chain.partial .hubble-energy-chain-status,
        .hubble-energy-chain.pending .hubble-energy-chain-status {
            border-color: color-mix(in srgb, var(--solar, rgb(245, 158, 11)) 28%, transparent);
            color: var(--solar, #f59e0b);
            background: color-mix(in srgb, var(--solar, rgb(245, 158, 11)) 7%, transparent);
        }
        .hubble-energy-chain.inconsistent .hubble-energy-chain-status {
            border-color: color-mix(in srgb, var(--danger, rgb(239, 68, 68)) 30%, transparent);
            color: var(--danger, #ef4444);
            background: color-mix(in srgb, var(--danger, rgb(239, 68, 68)) 7%, transparent);
        }
        .hubble-energy-chain-flow {
            display: grid;
            grid-template-columns: minmax(110px, 1fr) minmax(70px, 0.7fr) 76px minmax(70px, 0.7fr) minmax(110px, 1fr);
            align-items: center;
            gap: 10px;
        }
        .hubble-energy-chain-focus {
            display: flex;
            justify-content: center;
            padding: 20px 0 4px;
        }
        .hubble-energy-chain-node {
            display: flex;
            flex-direction: column;
            gap: 4px;
        }
        .hubble-energy-chain-node.output {
            text-align: right;
        }
        .hubble-energy-chain-node-label {
            color: var(--text-muted);
            font-size: 0.75rem;
        }
        .hubble-energy-chain-node strong {
            color: var(--text-primary);
            font: 800 1.15rem var(--font-mono);
        }
        .hubble-energy-chain-node strong small {
            color: var(--text-muted);
            font-size: 0.75rem;
            font-weight: 600;
        }
        .hubble-energy-chain-route {
            position: relative;
            height: 2px;
            background: var(--accent, #22d3ee);
        }
        .hubble-energy-chain-route::after {
            content: ;
            position: absolute;
            top: 50%;
            right: -1px;
            width: 7px;
            height: 7px;
            border-top: 2px solid var(--accent, #22d3ee);
            border-right: 2px solid var(--accent, #22d3ee);
            transform: translateY(-50%) rotate(45deg);
        }
        .hubble-energy-chain-route.loss {
            background: var(--solar, #fbbf24);
        }
        .hubble-energy-chain-route.loss::after {
            border-color: var(--solar, #fbbf24);
        }
        .hubble-energy-chain-route.loss span {
            position: absolute;
            left: 50%;
            bottom: 7px;
            color: var(--text-muted);
            font: 600 0.75rem var(--font-mono);
            white-space: nowrap;
            transform: translateX(-50%);
        }
        .hubble-energy-chain-converter {
            position: relative;
            display: flex;
            justify-content: center;
        }
        .hubble-energy-chain-converter-label {
            position: absolute;
            bottom: calc(100% + 5px);
            left: 50%;
            color: var(--text-muted);
            font-size: 0.75rem;
            font-weight: 700;
            text-transform: uppercase;
            white-space: nowrap;
            transform: translateX(-50%);
        }
        .hubble-energy-chain-ring {
            display: flex;
            width: 68px;
            height: 68px;
            align-items: center;
            justify-content: center;
            flex-direction: column;
            border-radius: 50%;
            background: radial-gradient(circle at center, var(--bg-card) 58%, transparent 60%),
                conic-gradient(var(--accent) var(--chain-progress), rgba(148, 163, 184, 0.18) 0);
        }
        .hubble-energy-chain-ring strong {
            color: var(--text-primary);
            font: 800 1rem var(--font-mono);
        }
        .hubble-energy-chain-summary {
            display: grid;
            grid-template-columns: minmax(230px, auto) minmax(0, 1fr);
            align-items: center;
            gap: 12px 24px;
            margin-top: 9px;
            padding-top: 9px;
            border-top: 1px solid rgba(148, 163, 184, 0.12);
        }
        .hubble-energy-chain-branches,
        .hubble-energy-chain-kpis {
            display: flex;
            align-items: stretch;
            justify-content: center;
            flex-wrap: wrap;
            gap: 8px 20px;
        }
        .hubble-energy-chain-branches {
            justify-content: flex-start;
        }
        .hubble-energy-chain-branch {
            display: inline-flex;
            align-items: baseline;
            gap: 7px;
            color: var(--text-secondary);
            font-size: 0.75rem;
        }
        .hubble-energy-chain-branch::before {
            content: ;
            width: 7px;
            height: 7px;
            border-radius: 50%;
            background: var(--solar, #fbbf24);
        }
        .hubble-energy-chain-branch.battery::before {
            background: var(--success, #22c55e);
        }
        .hubble-energy-chain-branch.mixed::before {
            background: var(--accent, #06b6d4);
        }
        .hubble-energy-chain-branch.pending::before {
            background: #64748b;
        }
        .hubble-energy-chain-branch strong {
            color: var(--text-primary);
            font-family: var(--font-mono);
        }
        .hubble-energy-chain-branch.pending strong {
            color: var(--text-muted);
            font-family: var(--font-family);
            font-weight: 600;
        }
        .hubble-energy-chain-kpis {
            justify-content: flex-end;
        }
        .hubble-energy-chain-kpis > span {
            display: flex;
            min-width: 120px;
            align-items: center;
            justify-content: center;
            gap: 8px;
        }
        .hubble-energy-chain-kpis small {
            display: inline-flex;
            align-items: center;
            gap: 4px;
            color: var(--text-muted);
            font-size: 0.75rem;
        }
        .hubble-metric-help {
            position: relative;
            display: inline-flex;
            width: 15px;
            height: 15px;
            align-items: center;
            justify-content: center;
            padding: 0;
            border: 1px solid rgba(148, 163, 184, 0.42);
            border-radius: 50%;
            color: var(--text-muted);
            background: transparent;
            font: 700 0.75rem var(--font-family);
            cursor: help;
        }
        .hubble-metric-help::after {
            content: attr(data-tooltip);
            position: absolute;
            z-index: 20;
            right: -8px;
            bottom: calc(100% + 8px);
            width: min(260px, 70vw);
            padding: 7px 9px;
            border: 1px solid var(--border-default);
            border-radius: 6px;
            color: var(--text-primary);
            background: var(--bg-elevated, var(--bg-card));
            box-shadow: 0 8px 24px rgba(0, 0, 0, 0.28);
            font-size: 0.75rem;
            font-weight: 500;
            line-height: 1.35;
            text-align: left;
            pointer-events: none;
            opacity: 0;
            transform: translateY(3px);
            transition: opacity 0.15s ease, transform 0.15s ease;
        }
        .hubble-metric-help:hover::after,
        .hubble-metric-help:focus-visible::after,
        .hubble-metric-help:focus::after {
            opacity: 1;
            transform: translateY(0);
        }
        .hubble-metric-help:focus-visible {
            outline: 2px solid var(--accent);
            outline-offset: 2px;
        }
        .hubble-energy-chain-kpis strong {
            color: var(--text-primary);
            font: 800 0.82rem var(--font-mono);
        }
        .hubble-system-status {
            flex: 1 1 260px;
            display: flex;
            flex-direction: column;
            gap: 2px;
            min-width: min(100%, 190px);
            padding: 8px 12px;
            border: 1px solid color-mix(in srgb, var(--text-primary) 10%, transparent);
            border-radius: var(--radius-md);
            background: color-mix(in srgb, var(--text-primary) 3%, transparent);
        }
        .hubble-system-status.ready {
            border-color: color-mix(in srgb, var(--text-primary) 12%, transparent);
            background: color-mix(in srgb, var(--text-primary) 3.5%, transparent);
        }
        .hubble-system-status.active {
            border-color: color-mix(in srgb, var(--accent, rgb(0, 212, 255)) 28%, transparent);
            background: color-mix(in srgb, var(--accent, rgb(0, 212, 255)) 6%, transparent);
        }
        .hubble-system-status.attention {
            border-color: color-mix(in srgb, var(--danger, rgb(239, 68, 68)) 30%, transparent);
            background: color-mix(in srgb, var(--danger, rgb(239, 68, 68)) 6%, transparent);
        }
        .hubble-system-title {
            color: var(--text-primary);
            font-size: 0.82rem;
            font-weight: 800;
        }
        .hubble-system-meta {
            color: var(--text-secondary);
            font-size: 0.75rem;
            line-height: 1.35;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
        }
        .hubble-toggle {
            flex: 0 0 auto;
            border: 1px solid color-mix(in srgb, var(--text-primary) 12%, transparent);
            border-radius: var(--radius-sm);
            background: color-mix(in srgb, var(--text-primary) 5%, transparent);
            color: var(--text-primary);
            padding: 6px 12px;
            font-size: 0.8rem;
            cursor: pointer;
            transition: background 0.2s ease, border-color 0.2s ease;
        }
        .hubble-toggle:hover {
            background: color-mix(in srgb, var(--text-primary) 12%, transparent);
            border-color: color-mix(in srgb, var(--text-primary) 25%, transparent);
        }
        .hubble-report-toggle-row {
            display: flex;
            justify-content: flex-end;
            margin-top: 12px;
            padding-top: 12px;
            border-top: 1px solid rgba(148, 163, 184, 0.12);
        }
        .hubble-chip-row {
            display: flex;
            flex-wrap: wrap;
            gap: var(--space-sm);
            margin-bottom: var(--space-md);
        }
        .hubble-chip {
            display: inline-flex;
            align-items: baseline;
            gap: 6px;
            min-height: 28px;
            padding: 4px 8px;
            border: 1px solid color-mix(in srgb, var(--text-primary) 8%, transparent);
            border-radius: var(--radius-sm);
            background: color-mix(in srgb, var(--text-primary) 3%, transparent);
        }
        .hubble-chip-label {
            color: var(--text-muted);
            font-size: 0.75rem;
        }
        .hubble-chip-value {
            color: var(--text-primary);
            font-family: var(--font-mono);
            font-size: 0.80rem;
            font-weight: 700;
        }
        
        .hubble-dialog-row {
            display: flex;
            align-items: center;
            gap: var(--space-lg, 20px);
            margin: var(--space-md) 0;
        }
        .hubble-dialog-avatar {
            flex: 0 0 108px;
            width: 108px;
            height: 108px;
            border-radius: 50%;
            padding: 3px;
            background: radial-gradient(circle, color-mix(in srgb, var(--accent, rgb(62, 201, 255)) 35%, transparent), color-mix(in srgb, var(--accent, rgb(62, 201, 255)) 5%, transparent) 70%);
            box-shadow: 0 0 14px color-mix(in srgb, var(--accent, rgb(62, 201, 255)) 35%, transparent);
        }
        .hubble-dialog-avatar.pulse {
            animation: hubble-dialog-breathe 4s ease-in-out infinite;
        }
        @keyframes hubble-dialog-breathe {
            0%, 100% { box-shadow: 0 0 10px color-mix(in srgb, var(--accent, rgb(62, 201, 255)) 25%, transparent); transform: scale(1); }
            50% { box-shadow: 0 0 26px color-mix(in srgb, var(--accent, rgb(62, 201, 255)) 60%, transparent); transform: scale(1.025); }
        }
        .hubble-dialog-persona {
            display: block;
            width: 100%;
            height: 100%;
            object-fit: cover;
            border-radius: 50%;
            background: #05121a;
        }
        .hubble-speech-bubble {
            position: relative;
            flex: 1 1 auto;
            min-width: 0;
            background: color-mix(in srgb, var(--accent, rgb(62, 201, 255)) 5%, transparent);
            border: 1px solid color-mix(in srgb, var(--accent, rgb(62, 201, 255)) 22%, transparent);
            border-radius: var(--radius-md);
            padding: var(--space-md) var(--space-lg, 20px);
        }
        .hubble-speech-bubble::before {
            content: "";
            position: absolute;
            left: -9px;
            top: 50%;
            width: 16px;
            height: 16px;
            margin-top: -8px;
            background: #0b1d26;
            border-left: 1px solid color-mix(in srgb, var(--accent, rgb(62, 201, 255)) 22%, transparent);
            border-bottom: 1px solid color-mix(in srgb, var(--accent, rgb(62, 201, 255)) 22%, transparent);
            transform: rotate(45deg);
        }
        @media (max-width: 560px) {
            .hubble-dialog-row { flex-direction: column; align-items: stretch; }
            .hubble-dialog-avatar { align-self: center; flex-basis: auto; width: 96px; height: 96px; }
            .hubble-speech-bubble::before { left: 50%; top: -9px; margin: 0 0 0 -8px; transform: rotate(135deg); }
        }
        @media (prefers-reduced-motion: reduce) {
            .hubble-dialog-avatar.pulse { animation: none; }
        }
        .hubble-lead,
        .hubble-tip {
            margin: 0;
            line-height: 1.55;
            font-size: 0.94rem;
        }
        .hubble-lead {
            color: var(--text-primary);
        }
        .hubble-tip {
            margin-top: var(--space-xs);
            color: var(--text-primary);
            font-weight: 600;
        }
        
        .hubble-actions {
            display: flex;
            flex-wrap: wrap;
            gap: var(--space-sm);
            margin-top: var(--space-md);
        }
        .hubble-action {
            border: 1px solid var(--border-default);
            border-radius: var(--radius-sm);
            background: color-mix(in srgb, var(--text-primary) 3%, transparent);
            color: var(--text-secondary);
            min-height: 32px;
            padding: 6px 12px;
            font-size: 0.8rem;
            font-weight: 600;
            cursor: pointer;
            transition: background var(--transition-fast), color var(--transition-fast), border-color var(--transition-fast);
        }
        .hubble-action:hover {
            background: color-mix(in srgb, var(--text-primary) 8%, transparent);
            border-color: var(--border-hover);
            color: var(--text-primary);
        }
        .hubble-action.active {
            background: color-mix(in srgb, var(--accent, rgb(0, 212, 255)) 8%, transparent);
            border-color: var(--accent);
            color: var(--text-primary);
        }
        .hubble-answer {
            margin-top: var(--space-md);
            padding: var(--space-md);
            border: 1px solid color-mix(in srgb, var(--text-primary) 10%, transparent);
            border-radius: var(--radius-md);
            background: color-mix(in srgb, var(--text-primary) 3%, transparent);
        }
        .hubble-answer-label {
            display: block;
            margin-bottom: 6px;
            color: var(--text-primary);
            font-size: 0.75rem;
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: 0.05em;
        }
        .hubble-answer p {
            margin: 0;
            color: var(--text-primary);
            line-height: 1.55;
            font-size: 0.90rem;
        }
        .hubble-answer p + p {
            margin-top: var(--space-xs);
        }
        .hubble-helpers-quick-create {
            margin-top: var(--space-sm);
            display: flex;
            flex-direction: column;
            gap: var(--space-xs);
        }
        .hubble-helper-action-row {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: var(--space-md);
            padding: var(--space-xs) 0;
            border-bottom: 1px solid color-mix(in srgb, var(--text-primary) 5%, transparent);
        }
        .hubble-helper-action-row:last-child {
            border-bottom: none;
        }
        .hubble-helper-info {
            display: flex;
            flex-direction: column;
            gap: 2px;
        }
        .hubble-helper-name {
            font-size: 0.85rem;
            font-weight: 600;
            color: var(--text-primary);
        }
        .hubble-helper-desc {
            font-size: 0.75rem;
            color: var(--text-muted);
        }
        .hubble-create-helper-btn {
            padding: 4px 10px;
            background: color-mix(in srgb, var(--solar, rgb(234, 179, 8)) 10%, transparent);
            border: 1px solid var(--warning);
            color: var(--warning);
            border-radius: var(--radius-sm);
            font-size: 0.75rem;
            font-weight: 600;
            cursor: pointer;
            transition: all var(--transition-fast);
        }
        .hubble-create-helper-btn:hover:not(:disabled) {
            background: color-mix(in srgb, var(--solar, rgb(234, 179, 8)) 20%, transparent);
            color: var(--text-primary);
        }
        .hubble-create-helper-btn:disabled {
            opacity: 0.5;
            cursor: not-allowed;
        }
        .hubble-helper-status {
            margin-top: var(--space-xs);
            padding: 6px var(--space-sm);
            border-radius: var(--radius-sm);
            font-size: 0.75rem;
            text-align: center;
        }
        .hubble-helper-status.success {
            background: color-mix(in srgb, var(--success, rgb(34, 197, 94)) 10%, transparent);
            color: var(--success);
            border: 1px solid color-mix(in srgb, var(--success, rgb(34, 197, 94)) 20%, transparent);
        }
        .hubble-helper-status.error {
            background: color-mix(in srgb, var(--danger, rgb(239, 68, 68)) 10%, transparent);
            color: var(--danger);
            border: 1px solid color-mix(in srgb, var(--danger, rgb(239, 68, 68)) 20%, transparent);
        }
        
        .hubble-details {
            margin-top: var(--space-lg);
            padding-top: var(--space-md);
            border-top: 1px solid color-mix(in srgb, var(--text-primary) 8%, transparent);
        }
        .hubble-story-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
            gap: var(--space-md);
            margin-bottom: var(--space-md);
        }
        .hubble-story-tile {
            background: color-mix(in srgb, var(--text-primary) 2%, transparent);
            border: 1px solid color-mix(in srgb, var(--text-primary) 5%, transparent);
            border-radius: var(--radius-md);
            padding: var(--space-md);
            transition: transform var(--transition-fast), border-color var(--transition-fast);
        }
        .hubble-story-tile:hover {
            border-color: color-mix(in srgb, var(--text-primary) 12%, transparent);
            transform: translateY(-2px);
        }
        .hubble-tile-header {
            display: flex;
            align-items: center;
            gap: 8px;
            margin-bottom: var(--space-xs);
        }
        .hubble-tile-icon {
            font-size: 1.1rem;
        }
        .hubble-tile-title {
            font-weight: 700;
            font-size: 0.88rem;
            color: var(--text-primary);
        }
        .hubble-tile-body p {
            margin: 0;
            color: var(--text-secondary);
            font-size: 0.86rem;
            line-height: 1.5;
        }
        .hubble-tile-body p + p {
            margin-top: 6px;
        }
        .hubble-updated {
            color: var(--text-muted);
            font-family: var(--font-mono);
            font-size: 0.76rem;
            margin-top: var(--space-md);
        }
        @media (max-width: 1280px) {
            .hubble-header {
                grid-template-columns: 48px minmax(0, 1fr);
            }
            .hubble-day-balance {
                grid-column: 1 / -1;
            }
            .hubble-system-status {
                grid-column: 1 / -1;
            }
        }
        @media (max-width: 760px) {
            .hubble-day-balance {
                min-width: 100%;
            }
            .hubble-day-balance-source {
                grid-template-columns: 7px auto auto;
            }
            .hubble-day-balance-percent {
                display: none;
            }
            .hubble-energy-chain-heading {
                align-items: center;
            }
            .hubble-energy-chain-subtitle {
                display: none;
            }
            .hubble-energy-chain-flow {
                grid-template-columns: minmax(72px, 1fr) 34px 72px 34px minmax(72px, 1fr);
                gap: 4px;
            }
            .hubble-energy-chain-ring {
                width: 68px;
                height: 68px;
            }
            .hubble-energy-chain-node strong {
                font-size: 0.88rem;
            }
            .hubble-energy-chain-route.loss span {
                display: none;
            }
            .hubble-energy-chain-branches {
                align-items: flex-start;
                flex-direction: column;
            }
            .hubble-energy-chain-summary {
                grid-template-columns: 1fr;
                gap: 9px;
            }
            .hubble-energy-chain-kpis {
                display: grid;
                grid-template-columns: repeat(2, minmax(0, 1fr));
                gap: 4px;
                justify-content: stretch;
            }
            .hubble-energy-chain-kpis > span {
                min-width: 0;
                align-items: center;
                flex-direction: column;
                gap: 3px;
                text-align: center;
            }
        }
        /* ===== Live energy flow on the house photo ===== */
        .live-flow {
            display: grid;
            gap: var(--space-sm);
            /* design-ok: line and label colours sit on the photo and stay the same in both themes */
            --lf-solar: #ffcf70; /* design-ok: on photo */
            --lf-house: #f2a36b; /* design-ok: on photo */
            --lf-import: #ff8b73; /* design-ok: on photo */
            --lf-export: #8be0a8; /* design-ok: on photo */
            --lf-battery: #8be0a8; /* design-ok: on photo */
            --lf-car: #c3aaff; /* design-ok: on photo */
            --lf-heat: #ffb347; /* design-ok: on photo */
            --lf-ink: #f7f2ea; /* design-ok: text on photo */
            --lf-ink-soft: #c9d4dc; /* design-ok: text on photo */
            --lf-glass: rgba(8, 16, 24, 0.62); /* design-ok: label surface on photo */
            --lf-edge: rgba(255, 255, 255, 0.16); /* design-ok: label edge on photo */
        }
        .live-flow-stage {
            overflow: hidden;
            border-radius: var(--radius-md);
            background: var(--surface-inset);
        }
        .live-flow-scene {
            display: block;
            width: 100%;
            height: auto;
            aspect-ratio: 1672 / 941;
        }
        .live-flow-track {
            fill: none;
            stroke: var(--lf-edge);
            stroke-width: 3;
            stroke-linecap: round;
            stroke-linejoin: round;
        }
        .live-flow-line,
        .live-flow-glow,
        .live-flow-pulse {
            fill: none;
            stroke-linecap: round;
            stroke-linejoin: round;
        }
        .live-flow-glow {
            opacity: 0.35;
            filter: url(#liveFlowGlow);
        }
        .live-flow-pulse {
            stroke: var(--lf-ink);
            stroke-dasharray: 34 120;
            opacity: 0.9;
            animation: live-flow-pulse 2s linear infinite;
        }
        @keyframes live-flow-pulse {
            to { stroke-dashoffset: -154; }
        }
        .live-flow .tone-solar { stroke: var(--lf-solar); fill: var(--lf-solar); background: var(--lf-solar); }
        .live-flow .tone-house { stroke: var(--lf-house); fill: var(--lf-house); background: var(--lf-house); }
        .live-flow .tone-import { stroke: var(--lf-import); fill: var(--lf-import); background: var(--lf-import); }
        .live-flow .tone-export { stroke: var(--lf-export); fill: var(--lf-export); background: var(--lf-export); }
        .live-flow .tone-battery { stroke: var(--lf-battery); fill: var(--lf-battery); background: var(--lf-battery); }
        .live-flow .tone-car { stroke: var(--lf-car); fill: var(--lf-car); background: var(--lf-car); }
        .live-flow .tone-heat { stroke: var(--lf-heat); fill: var(--lf-heat); background: var(--lf-heat); }
        .live-flow .live-flow-line.tone-solar,
        .live-flow .live-flow-line.tone-house,
        .live-flow .live-flow-line.tone-import,
        .live-flow .live-flow-line.tone-export,
        .live-flow .live-flow-line.tone-battery,
        .live-flow .live-flow-line.tone-car,
        .live-flow .live-flow-line.tone-heat,
        .live-flow .live-flow-glow {
            fill: none;
        }
        .live-flow-port {
            stroke: var(--lf-glass);
            stroke-width: 3;
        }
        .live-flow-soc-fill {
            fill: var(--lf-battery);
            opacity: 0.38;
        }
        .live-flow-soc-edge {
            fill: var(--lf-battery);
            opacity: 0.95;
        }
        .live-flow-leader {
            fill: none;
            stroke: var(--lf-ink-soft);
            stroke-width: 1.5;
            opacity: 0.6;
        }
        .live-flow-callout-bg {
            fill: var(--lf-glass);
            stroke: var(--lf-edge);
            stroke-width: 1.5;
        }
        .live-flow-dot {
            stroke: var(--lf-glass);
            stroke-width: 2;
        }
        .live-flow-callout-label {
            fill: var(--lf-ink-soft);
            font: 700 17px var(--font-family);
            letter-spacing: 2px;
            text-transform: uppercase;
        }
        .live-flow-callout-value {
            fill: var(--lf-ink);
            font: 750 34px var(--font-family);
            font-variant-numeric: tabular-nums;
        }
        .live-flow-callout-sub {
            fill: var(--lf-ink-soft);
            font: 500 19px var(--font-family);
        }
        .live-flow-tiles {
            display: none;
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: var(--space-sm);
        }
        .live-flow-tile,
        .live-flow-kpi {
            display: grid;
            gap: 2px;
            min-width: 0;
            padding: var(--space-sm) 12px;
            border: 1px solid var(--border-subtle);
            border-radius: var(--radius-md);
            background: var(--surface-data);
        }
        .live-flow-tile span,
        .live-flow-kpi span {
            color: var(--text-muted);
            font-size: .75rem;
            font-weight: 700;
            letter-spacing: .06em;
            text-transform: uppercase;
        }
        .live-flow-tile span i {
            display: inline-block;
            width: 8px;
            height: 8px;
            margin-right: 6px;
            border-radius: 50%;
            vertical-align: middle;
        }
        .live-flow-tile b,
        .live-flow-kpi b {
            color: var(--text-primary);
            font-size: 1.125rem;
            font-variant-numeric: tabular-nums;
        }
        .live-flow-tile small,
        .live-flow-kpi small {
            color: var(--text-secondary);
            font-size: .75rem;
        }
        .live-flow-kpis {
            display: grid;
            grid-template-columns: repeat(4, minmax(0, 1fr));
            gap: var(--space-sm);
        }
        @media (max-width: 760px) {
            .live-flow-scene { aspect-ratio: 1220 / 640; }
            .live-flow-callout { display: none; }
            .live-flow-tiles { display: grid; }
            .live-flow-kpis { grid-template-columns: repeat(2, minmax(0, 1fr)); }
        }
        @media (prefers-reduced-motion: reduce) {
            .live-flow-pulse { animation: none; opacity: 0; }
        }

        /* ===== Panel Groups ===== */
        .panel-groups-grid {
            display: grid;
            grid-template-columns: repeat(3, minmax(0, 1fr));
            gap: var(--space-md);
            align-items: stretch;
        }
        .panel-groups-grid.count-4 {
            grid-template-columns: repeat(2, minmax(0, 1fr));
        }
        .panel-groups-grid.count-2 {
            grid-template-columns: repeat(2, minmax(0, 1fr));
        }
        .panel-groups-grid.count-1 {
            grid-template-columns: minmax(0, 720px);
        }
        .panel-group-chart {
            height: 220px;
            width: 100%;
            min-width: 0;
        }
        .panel-group-card {
            background: var(--card-bg, color-mix(in srgb, var(--text-primary) 3%, transparent));
            border: 1px solid var(--border-default, color-mix(in srgb, var(--text-primary) 8%, transparent));
            border-radius: var(--radius-lg, 12px);
            padding: var(--space-md);
            transition: border-color 0.2s ease;
        }
        .panel-group-card:hover {
            border-color: var(--solar, #fbbf24);
        }
        .panel-group-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: var(--space-sm);
        }
        .panel-group-name {
            font-size: 0.85rem;
            font-weight: 600;
            color: var(--text-primary);
        }
        .panel-group-max {
            font-size: 0.75rem;
            font-family: var(--font-mono);
            color: var(--text-muted);
            background: color-mix(in srgb, var(--solar, rgb(251, 191, 36)) 10%, transparent);
            padding: 2px 8px;
            border-radius: 10px;
        }
        .panel-group-power {
            font-size: 1.8rem;
            font-weight: 700;
            color: var(--solar, #fbbf24);
            font-family: var(--font-mono);
            line-height: 1.1;
        }
        .panel-group-unit {
            font-size: 0.9rem;
            font-weight: 400;
            color: var(--text-muted);
            margin-left: 2px;
        }
        .panel-sparkline-wrap {
            margin-top: var(--space-sm);
            border-top: 1px solid color-mix(in srgb, var(--text-primary) 5%, transparent);
            padding-top: var(--space-sm);
        }

        .pg-stats {
            display: flex;
            gap: 6px;
            align-items: center;
            flex-wrap: wrap;
        }

        .pg-badge {
            display: inline-flex;
            align-items: center;
            padding: 2px 6px;
            border-radius: 4px;
            font-family: var(--font-mono);
            font-size: 0.75rem;
            font-weight: 600;
            border: 1px solid color-mix(in srgb, var(--text-primary) 3%, transparent);
            backdrop-filter: blur(4px);
            -webkit-backdrop-filter: blur(4px);
        }

        .pg-badge.actual {
            color: var(--success, #22c55e);
            background: color-mix(in srgb, var(--success, rgb(34, 197, 94)) 8%, transparent);
        }

        .pg-badge.forecast {
            color: var(--solar, #fbbf24);
            background: color-mix(in srgb, var(--solar, rgb(251, 191, 36)) 8%, transparent);
        }

        .pg-badge.progress {
            background: color-mix(in srgb, var(--text-primary) 2%, transparent);
        }

        .pg-meta-line {
            margin-top: 8px;
            color: var(--text-muted);
            font-size: 0.75rem;
            line-height: 1.35;
            font-family: var(--font-mono);
            white-space: normal;
        }

        .forecast-card-title-row {
            margin-bottom: 12px;
        }

        /* Hubble-Vertrauensband (shared dot scale: ok=green, normal=amber, warn=red, idle=grey, active=cyan) */
        .hubble-trust-band {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            gap: 6px 12px;
            padding: 7px 12px;
            margin: 0 0 var(--space-sm);
            border-radius: 10px;
            border: 1px solid var(--border-default, color-mix(in srgb, var(--text-primary) 8%, transparent));
            background: color-mix(in srgb, var(--accent, rgb(62, 201, 255)) 4%, transparent);
            font-size: 0.8rem;
            line-height: 1.35;
        }
        .hubble-trust-dot { width: 9px; height: 9px; border-radius: 50%; flex: 0 0 9px; background: var(--status-idle, #94a3b8); }
        .hubble-trust-dot.ok { background: var(--status-ok, #22c55e); box-shadow: 0 0 8px color-mix(in srgb, var(--success, rgb(34, 197, 94)) 60%, transparent); }
        .hubble-trust-dot.normal { background: var(--status-normal, #f59e0b); }
        .hubble-trust-dot.warn { background: var(--status-warn, #ef4444); }
        .hubble-trust-dot.idle { background: var(--status-idle, #94a3b8); }
        .hubble-trust-dot.active, .hubble-trust-dot.demo { background: var(--status-active, #3ec9ff); box-shadow: 0 0 8px color-mix(in srgb, var(--accent, rgb(62, 201, 255)) 70%, transparent); }
        .hubble-trust-title { font-weight: 600; color: var(--text-primary); }
        .hubble-trust-value { font-family: var(--font-mono); color: var(--solar, #fbbf24); font-weight: 700; }
        .hubble-trust-meter { position: relative; width: 96px; height: 8px; border-radius: 4px; background: rgba(148,163,184,0.15); overflow: hidden; flex: 0 0 96px; }
        .hubble-trust-meter-band { position: absolute; top: 0; bottom: 0; background: color-mix(in srgb, var(--solar, rgb(251, 191, 36)) 35%, transparent); border-radius: 4px; }
        .hubble-trust-meter-center { position: absolute; top: 0; bottom: 0; left: 50%; width: 1px; background: color-mix(in srgb, var(--text-primary) 35%, transparent); }
        .hubble-trust-meter-marker { position: absolute; top: -1px; width: 4px; height: 10px; margin-left: -2px; border-radius: 2px; background: var(--status-ok, #22c55e); }
        .hubble-trust-meter-marker.normal { background: var(--status-normal, #f59e0b); }
        .hubble-trust-meter-marker.warn { background: var(--status-warn, #ef4444); }
        .hubble-trust-dev { font-family: var(--font-mono); color: var(--text-secondary); font-size: 0.75rem; }
        .hubble-trust-sentence { color: var(--text-muted); flex: 1 1 260px; min-width: 0; }

        /* Schatten-Timeline unter der Ertragskurve */
        .shadow-timeline {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            gap: 6px 14px;
            margin-top: var(--space-sm);
            padding: 6px 12px;
            border-radius: 10px;
            border: 1px dashed rgba(148,163,184,0.35);
            background: rgba(148,163,184,0.06);
            font-size: 0.78rem;
        }
        .shadow-timeline-title { font-weight: 600; color: var(--text-primary); }
        .shadow-timeline-item { font-family: var(--font-mono); color: var(--text-secondary); }
        .shadow-timeline-label { font-family: var(--font-family); color: var(--text-muted); margin-right: 2px; }
        .shadow-timeline-tip { color: var(--text-muted); flex: 1 1 240px; }

        .forecast-metrics-wrapper {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: var(--space-md);
            margin-top: var(--space-sm);
            margin-bottom: var(--space-md);
        }

        .forecast-metrics-column {
            display: grid;
            grid-template-columns: repeat(2, 1fr);
            gap: var(--space-sm);
        }

        .metric-badge-card {
            display: flex;
            align-items: center;
            gap: var(--space-sm);
            background: color-mix(in srgb, var(--text-primary) 1.5%, transparent);
            border: 1px solid color-mix(in srgb, var(--text-primary) 4%, transparent);
            border-radius: var(--radius-md);
            padding: var(--space-xs) var(--space-sm);
            backdrop-filter: blur(8px);
            -webkit-backdrop-filter: blur(8px);
            transition: all var(--transition-normal);
        }

        .metric-badge-card:hover {
            background: color-mix(in srgb, var(--text-primary) 3.5%, transparent);
            border-color: color-mix(in srgb, var(--text-primary) 8%, transparent);
            transform: translateY(-1px);
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
        }

        .metric-badge-icon {
            font-size: 1.2rem;
            display: flex;
            align-items: center;
            justify-content: center;
        }

        .metric-badge-info {
            display: flex;
            flex-direction: column;
        }

        .metric-badge-value {
            font-size: 1rem;
            font-weight: 700;
            font-family: var(--font-mono);
            line-height: 1.2;
        }

        .metric-badge-value .unit {
            font-size: 0.75rem;
            font-weight: 500;
            opacity: 0.7;
        }

        .metric-badge-label {
            font-size: 0.75rem;
            color: var(--text-muted);
            text-transform: uppercase;
            letter-spacing: 0.04em;
            margin-top: 1px;
        }

        /* Responsive: stack forecast metrics on tablets and phones */
        @media (max-width: 900px) {
            .forecast-metrics-wrapper {
                grid-template-columns: 1fr;
                gap: var(--space-sm);
            }
        }

        @media (max-width: 480px) {
            .forecast-metrics-column {
                grid-template-columns: 1fr;
            }
        }

        /* ===== Weather Trace Glassmorphism ===== */
        .weather-trace {
            display: grid;
            grid-template-columns: auto 1fr;
            gap: 6px 10px;
            align-items: start;
            margin-top: 12px;
            margin-bottom: 6px;
            padding: 8px 10px;
            border: 1px solid color-mix(in srgb, var(--text-primary) 4%, transparent);
            border-radius: var(--radius-md);
            background: linear-gradient(135deg, color-mix(in srgb, var(--text-primary) 1%, transparent), color-mix(in srgb, var(--text-primary) 0.5%, transparent));
            backdrop-filter: blur(8px);
            -webkit-backdrop-filter: blur(8px);
        }

        .weather-trace-labels {
            display: grid;
            grid-template-rows: 16px 28px 28px;
            gap: 6px;
            color: var(--text-muted);
            font-size: 0.75rem;
            padding-top: 1px;
            align-items: center;
            justify-items: center;
            width: 24px;
        }

        .weather-trace-labels span {
            display: flex;
            align-items: center;
            justify-content: center;
            cursor: default;
        }

        .weather-trace-labels span:first-child {
            grid-row: 2;
        }

        .weather-trace-labels span:nth-child(2) {
            grid-row: 3;
        }

        .weather-trace-labels span:nth-child(3) {
            grid-row: 4;
        }

        .weather-trace.has-match-row .weather-trace-labels {
            grid-template-rows: 16px 28px 28px 20px;
        }

        .weather-trace-grid {
            display: grid;
            grid-auto-flow: column;
            grid-auto-columns: minmax(28px, 1fr);
            grid-template-rows: 16px 28px 28px;
            gap: 6px 4px;
            overflow-x: auto;
            padding-bottom: 2px;
            scrollbar-width: none; /* Hide scrollbar for clean look */
        }

        .weather-trace.has-match-row .weather-trace-grid {
            grid-template-rows: 16px 28px 28px 20px;
        }

        .weather-trace-grid::-webkit-scrollbar {
            display: none;
        }

        .weather-trace-cell {
            display: flex;
            align-items: center;
            justify-content: center;
            min-width: 28px;
            font-family: var(--font-mono);
        }

        .weather-trace-hour {
            color: var(--text-muted);
            font-size: 0.75rem;
        }

        .weather-trace-icon {
            flex-direction: column;
            gap: 2px;
            min-height: 28px;
            border-radius: var(--radius-sm);
            background: color-mix(in srgb, var(--text-primary) 1.5%, transparent);
            border: 1px solid color-mix(in srgb, var(--text-primary) 2%, transparent);
            transition: all var(--transition-normal);
        }

        .weather-trace-icon:hover {
            background: color-mix(in srgb, var(--text-primary) 3.5%, transparent);
            border-color: color-mix(in srgb, var(--text-primary) 5%, transparent);
        }

        .weather-trace-visual {
            font-size: 1rem;
            line-height: 1;
        }

        .weather-trace-indicators {
            display: flex;
            gap: 2px;
            font-size: 0.75rem;
            line-height: 1;
        }

        .weather-trace-indicator {
            opacity: 0.25;
            font-weight: 700;
        }

        .weather-trace-indicator.level-low {
            opacity: 0.45;
            color: var(--text-muted);
        }

        .weather-trace-indicator.level-medium {
            opacity: 0.75;
            color: var(--text-secondary);
        }

        .weather-trace-indicator.level-high {
            opacity: 1;
            color: var(--solar);
        }

        .weather-trace-icon.muted {
            color: rgba(148, 163, 184, 0.35);
            opacity: 0.5;
        }

        .weather-trace-match-badge {
            display: flex;
            align-items: center;
            justify-content: center;
            border-radius: var(--radius-sm);
            min-height: 20px;
            width: 20px;
            margin: auto;
            font-size: 0.75rem;
            transition: all var(--transition-normal);
        }

        .weather-trace-match-badge .match-icon {
            line-height: 1;
        }

        .weather-trace-match-badge.match-good {
            color: var(--success, #22c55e);
            background: color-mix(in srgb, var(--success, rgb(34, 197, 94)) 15%, transparent);
            box-shadow: 0 0 6px color-mix(in srgb, var(--success, rgb(34, 197, 94)) 5%, transparent);
        }

        .weather-trace-match-badge.match-mixed {
            color: var(--solar, #eab308);
            background: color-mix(in srgb, var(--solar, rgb(234, 179, 8)) 15%, transparent);
            box-shadow: 0 0 6px color-mix(in srgb, var(--solar, rgb(234, 179, 8)) 5%, transparent);
        }

        .weather-trace-match-badge.match-bad {
            color: var(--danger, #f87171);
            background: color-mix(in srgb, var(--danger, rgb(248, 113, 113)) 15%, transparent);
            box-shadow: 0 0 6px color-mix(in srgb, var(--danger, rgb(248, 113, 113)) 5%, transparent);
        }

        .weather-trace-match-badge.match-missing {
            color: rgba(148, 163, 184, 0.35);
            background: rgba(148, 163, 184, 0.05);
        }

        /* === Panel Live Cards (unter PV-Chart) === */
        .panel-live-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(130px, 1fr));
            gap: var(--space-sm);
        }

        .panel-live-card {
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            background: color-mix(in srgb, var(--text-primary) 1.5%, transparent);
            border: 1px solid color-mix(in srgb, var(--text-primary) 4%, transparent);
            border-radius: var(--radius-md);
            padding: var(--space-sm) var(--space-md);
            text-align: center;
            backdrop-filter: blur(8px);
            -webkit-backdrop-filter: blur(8px);
            transition: all var(--transition-normal);
        }

        .panel-live-card:hover {
            background: color-mix(in srgb, var(--text-primary) 3.5%, transparent);
            border-color: color-mix(in srgb, var(--solar, rgb(251, 191, 36)) 25%, transparent);
            transform: translateY(-1px);
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
        }

        .panel-live-icon {
            font-size: 1.1rem;
            margin-bottom: 4px;
            color: var(--solar);
            filter: drop-shadow(0 0 4px color-mix(in srgb, var(--solar, rgb(251, 191, 36)) 30%, transparent));
        }

        .panel-live-name {
            font-size: 0.75rem;
            color: var(--text-muted);
            text-transform: uppercase;
            letter-spacing: 0.05em;
            margin-bottom: 2px;
        }

        .panel-live-power {
            font-size: 1.4rem;
            font-weight: 700;
            font-family: var(--font-mono);
            color: var(--solar);
            line-height: 1.1;
        }

        .panel-live-unit {
            font-size: 0.75rem;
            font-weight: 500;
            color: var(--text-secondary);
        }

        .panel-group-chart-card {
            background: var(--bg-card);
            border: 1px solid var(--border-default);
            border-radius: var(--radius-lg);
            padding: var(--space-md);
            min-width: 0;
            overflow: hidden;
            backdrop-filter: var(--glass-blur);
            -webkit-backdrop-filter: var(--glass-blur);
            transition: border-color var(--transition-normal);
        }

        .panel-group-chart-card:hover {
            border-color: var(--border-hover);
        }

        .chart-card {
            transition: border-color var(--transition-normal);
        }
        .chart-card:hover {
            border-color: var(--border-hover);
        }

        .battery-chart-container {
            height: 28vh;
            min-height: 220px;
        }

        .battery-chart-stats {
            display: flex;
            align-items: center;
            flex-wrap: wrap;
            column-gap: 18px;
            row-gap: 8px;
            color: var(--text-muted);
            font-family: var(--font-mono);
            font-size: 0.78rem;
        }

        .battery-chart-stats span {
            display: inline-flex;
            align-items: baseline;
            gap: 6px;
            white-space: nowrap;
        }

        .battery-chart-stats strong {
            color: var(--text-primary);
            font-weight: 700;
        }

        .battery-chart-stats strong.charge {
            color: var(--success, #22c55e);
        }

        .battery-chart-stats strong.discharge {
            color: var(--house, #f97316);
        }

        .battery-chart-stats .battery-mode {
            padding: 2px 7px;
            border-radius: 999px;
            border: 1px solid var(--border-default);
            color: var(--text-secondary);
            font-family: var(--font-family);
            font-size: 0.75rem;
            font-weight: 700;
        }

        .battery-chart-stats .battery-mode.charging {
            border-color: color-mix(in srgb, var(--success, rgb(34, 197, 94)) 28%, transparent);
            color: var(--success, #22c55e);
        }

        .battery-chart-stats .battery-mode.discharging {
            border-color: color-mix(in srgb, var(--house, rgb(249, 115, 22)) 28%, transparent);
            color: var(--house, #f97316);
        }

        @media (max-width: 1180px) {
            .panel-groups-grid {
                grid-template-columns: repeat(2, minmax(0, 1fr));
            }
        }

        @media (max-width: 760px) {
            .panel-groups-grid,
            .panel-groups-grid.count-4,
            .panel-groups-grid.count-2 {
                grid-template-columns: minmax(0, 1fr);
            }
        }

        .weather-badges {
            display: flex;
            align-items: center;
            gap: var(--space-sm);
            margin-left: var(--space-md);
            flex-wrap: wrap;
        }
        .weather-badge {
            display: inline-flex;
            align-items: center;
            gap: 4px;
            font-size: 0.8rem;
            padding: 4px 10px;
            background: color-mix(in srgb, var(--text-primary) 3%, transparent);
            border: 1px solid var(--border-default);
            border-radius: 999px;
            color: var(--text-secondary);
            font-weight: 500;
            box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
            transition: all 0.2s ease;
        }
        [data-theme="light"] .weather-badge {
            background: rgba(15, 23, 42, 0.02);
            box-shadow: 0 2px 6px rgba(15, 23, 42, 0.03);
        }
        .weather-badge.temp-badge {
            border-color: color-mix(in srgb, var(--solar, rgb(251, 191, 36)) 25%, transparent);
            color: var(--solar);
        }
        .weather-badge.clouds-badge {
            border-color: color-mix(in srgb, var(--accent, rgb(6, 182, 212)) 25%, transparent);
            color: var(--battery);
        }
        .weather-badge.source-badge {
            background: color-mix(in srgb, var(--text-primary) 5%, transparent);
            font-size: 0.75rem;
            text-transform: uppercase;
            letter-spacing: 0.05em;
            font-weight: 600;
            color: var(--text-muted);
        }
        .flow-status-chip {
            gap: 6px;
            white-space: nowrap;
            max-width: 180px;
        }
        .flow-status-chip.sfml {
            border-color: color-mix(in srgb, var(--accent, rgb(56, 189, 248)) 24%, transparent);
            color: var(--accent, #38bdf8);
        }
        .flow-status-chip.stats {
            border-color: color-mix(in srgb, var(--chart-series-ai, rgb(168, 85, 247)) 24%, transparent);
            color: var(--chart-series-ai, #a855f7);
        }
        .flow-status-chip.active {
            border-color: color-mix(in srgb, var(--success, rgb(34, 197, 94)) 32%, transparent);
            background: color-mix(in srgb, var(--success, rgb(34, 197, 94)) 11%, transparent);
            color: var(--success, #22c55e);
        }
        .flow-status-chip.inactive {
            border-color: rgba(148, 163, 184, 0.18);
            color: var(--text-muted);
        }
        .flow-status-chip.unavailable {
            border-color: color-mix(in srgb, var(--danger, rgb(239, 68, 68)) 24%, transparent);
            color: var(--danger, #ef4444);
            opacity: 0.82;
        }
        .badge-chip-value {
            overflow: hidden;
            text-overflow: ellipsis;
            font-family: var(--font-mono);
            font-weight: 700;
            color: var(--text-primary);
        }
        .flow-status-chip.active .badge-chip-value {
            color: var(--success, #22c55e);
        }
        .flow-status-chip.inactive .badge-chip-value {
            color: var(--text-muted);
        }
        .flow-status-chip.unavailable .badge-chip-value {
            color: var(--danger, #ef4444);
        }
        .time-badge {
            display: inline-flex;
            align-items: center;
            gap: 4px;
            font-size: 0.8rem;
            padding: 4px 10px;
            background: color-mix(in srgb, var(--text-primary) 3%, transparent);
            border: 1px solid var(--border-default);
            border-radius: 999px;
            color: var(--text-muted);
            font-family: var(--font-mono);
        }
        [data-theme="light"] .time-badge {
            background: rgba(15, 23, 42, 0.02);
        }
    `;
    document.head.appendChild(style);
})();

return _HomePage;
})(Vue);

window.HomePage = HomePage;
