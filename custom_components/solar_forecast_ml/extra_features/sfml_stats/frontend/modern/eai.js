const EAI_ACTIVE_LOCALE = typeof window !== "undefined" ? window.SFMLI18n?.current : "en";
const EAI_LOCALE = ({ de: "de-DE", en: "en-US", pl: "pl-PL" })[EAI_ACTIVE_LOCALE] || "en-US";

function diagnosticCategory(issue) {
    if (issue.code === "duplicate_assignment") return "assignment";
    const categories = { setup: "setup", configuration: "setup", assignment: "assignment", data_source: "source", source: "source", forecast: "model", model: "model", plant: "plant" };
    if (categories[issue.category]) return categories[issue.category];
    const signal = `${issue.type || ""} ${issue.code || ""}`.toLowerCase();
    return /duplicate|assign|mapping/.test(signal) ? "assignment" : /setup|config/.test(signal) ? "setup" : /model|learn|forecast|confidence/.test(signal) ? "model" : /plant|system|equipment|compressor|fault|drift/.test(signal) ? "plant" : "source";
}
function cyclePeriodText(scope, locale = EAI_ACTIVE_LOCALE) {
    const texts = {
        de: {daily: "Zählerzeitraum: seit Tagesbeginn.", lifetime: "Zählerzeitraum: seit Inbetriebnahme.", unknown: "Zählerzeitraum nicht bestätigt."},
        en: {daily: "Counter period: since the start of today.", lifetime: "Counter period: lifetime.", unknown: "Counter period not confirmed."},
        pl: {daily: "Okres liczników: od początku dnia.", lifetime: "Okres liczników: od uruchomienia.", unknown: "Okres liczników nie został potwierdzony."},
    };
    const translation = texts[locale] || texts.en;
    return translation[scope] || translation.unknown;
}
function cycleDurationText(raw, locale = EAI_ACTIVE_LOCALE) {
    if (typeof raw !== "number" || !Number.isFinite(raw) || raw >= 60) return null;
    if (raw < 10 && Number(raw.toFixed(1)) >= 10) return "< 10 min";
    return `${new Intl.NumberFormat(({de: "de-DE", en: "en-US", pl: "pl-PL"})[locale] || "en-US", {maximumFractionDigits: 1}).format(raw)} min`;
}
function cycleStatusText(status, scope, locale = EAI_ACTIVE_LOCALE) {
    const messages = {
        de: {attention: "Nach mindestens 24 Stunden Beobachtung liegt die mittlere Laufzeit bei mindestens fünf Starts unter zehn Minuten.", observed: "Nach mindestens 24 Stunden Beobachtung zeigen die Zähler keine kurzen Kompressortakte.", caveat: "Das ist eine Aussage zum Taktverhalten, keine allgemeine Anlagen- oder Wartungsdiagnose."},
        en: {attention: "After at least 24 hours of observation, average runtime is under ten minutes across at least five starts.", observed: "After at least 24 hours of observation, the counters show no short compressor cycles.", caveat: "This describes compressor cycling, not the general condition or maintenance needs of the system."},
        pl: {attention: "Po co najmniej 24 godzinach obserwacji średni czas pracy przy co najmniej pięciu startach wynosi poniżej dziesięciu minut.", observed: "Po co najmniej 24 godzinach obserwacji liczniki nie wskazują krótkich cykli sprężarki.", caveat: "Dotyczy to cykli sprężarki, a nie ogólnego stanu ani potrzeby konserwacji instalacji."},
    };
    const t = messages[locale] || messages.en;
    return `${status === "cycle_attention" ? t.attention : t.observed} ${cyclePeriodText(scope, locale)} ${t.caveat}`;
}
function learningHoursText(observed, required, locale = EAI_ACTIVE_LOCALE) {
    if (observed >= required) return ({de: "Die erforderliche Beobachtungszeit ist noch nicht vollständig abgedeckt.", en: "The required observation time is not yet fully covered.", pl: "Wymagany czas obserwacji nie jest jeszcze w pełni pokryty."})[locale] || "The required observation time is not yet fully covered.";
    return `${new Intl.NumberFormat(({de: "de-DE", en: "en-US", pl: "pl-PL"})[locale] || "en-US", {maximumFractionDigits: 2}).format(observed)} / ${required} h`;
}
const EAI_THERMAL_TEXT = ({
    de: { cooling: "Passive Abkühlrate", coolingDescription: "Gemessener mittlerer Temperaturabfall ohne Heizung.", loss: "Geschätzter Wärmeverlust", progress: "Modellfortschritt", observed: "Beobachtungsstunden", of: "von", unavailable: "Noch nicht verfügbar", forecast: "Wärmebedarf und Betriebspunkt je Stunde", note: "Thermische Leistung: Verfügbare WP-Leistung für Raumheizung nach Warmwasser und Abtauung aus der Betriebspunkt-Prognose; ohne Eingang unbekannt. Die Nennleistung dient nur dem elektrischen Rückfallmodell.", time: "Zeit", demand: "Raumwärmebedarf", dhw: "Warmwasser", capacity: "WP verfügbar", allocated: "WP eingesetzt", auxiliary: "Zusatzheizung", before: "Unterdeckung vor Zusatzheizung", after: "Unterdeckung danach" },
    en: { cooling: "Passive cooling rate", coolingDescription: "Measured average temperature decrease without heating.", loss: "Estimated heat loss", progress: "Model progress", observed: "observation hours", of: "of", unavailable: "Not yet available", forecast: "Heat demand and operating point by hour", note: "Thermal power: available space-heating output after hot water and defrost from the operating-point forecast; unknown without input. Nominal power is used only by the electrical fallback model.", time: "Time", demand: "Space heating demand", dhw: "Hot water", capacity: "Heat pump available", allocated: "Heat pump allocated", auxiliary: "Auxiliary heat", before: "Shortfall before auxiliary heat", after: "Shortfall after auxiliary heat" },
    pl: { cooling: "Tempo biernego wychładzania", coolingDescription: "Zmierzony średni spadek temperatury bez ogrzewania.", loss: "Szacowana strata ciepła", progress: "Postęp modelu", observed: "godzin obserwacji", of: "z", unavailable: "Jeszcze niedostępne", forecast: "Zapotrzebowanie na ciepło i punkt pracy w godzinach", note: "Moc cieplna: dostępna moc ogrzewania po ciepłej wodzie i odszranianiu z prognozy punktu pracy; bez danych nieznana. Moc znamionowa służy tylko elektrycznemu modelowi zastępczemu.", time: "Czas", demand: "Zapotrzebowanie na ogrzewanie", dhw: "Ciepła woda", capacity: "Dostępna moc pompy", allocated: "Wykorzystana moc pompy", auxiliary: "Ogrzewanie dodatkowe", before: "Niedobór przed ogrzewaniem dodatkowym", after: "Niedobór po ogrzewaniu dodatkowym" },
})[EAI_ACTIVE_LOCALE] || ({ cooling: "Passive cooling rate", coolingDescription: "Measured average temperature decrease without heating.", loss: "Estimated heat loss", progress: "Model progress", observed: "observation hours", of: "of", unavailable: "Not yet available", forecast: "Heat demand and operating point by hour", note: "Thermal power: available space-heating output after hot water and defrost from the operating-point forecast; unknown without input. Nominal power is used only by the electrical fallback model.", time: "Time", demand: "Space heating demand", dhw: "Hot water", capacity: "Heat pump available", allocated: "Heat pump allocated", auxiliary: "Auxiliary heat", before: "Shortfall before auxiliary heat", after: "Shortfall after auxiliary heat" });
const EAI_NUMBER_FORMAT = new Intl.NumberFormat(EAI_LOCALE, { maximumFractionDigits: 2 });
const EAI_ALLOCATION = typeof module !== "undefined"
    ? require("./allocation.js")
    : window.SFMLAllocation;

const assessEaiEnergyAllocation = EAI_ALLOCATION.assessEnergyAllocation;

function finiteOrNull(value) {
    return value == null || value === "" ? null : (Number.isFinite(+value) ? +value : null);
}

function dailyRangeText(section, key, unit) {
    if (section[key] != null || !["daily_work_factor", "thermal_kwh"].includes(key)) return null;
    const bounds = section[key + "_range"];
    if (!Array.isArray(bounds) || bounds.length !== 2) return null;
    const [low, high] = bounds;
    if (!Number.isFinite(low) || !Number.isFinite(high) || low < 0 || high < low) return null;
    const lower = Math.floor(Number((low * 100).toFixed(8))) / 100;
    const upper = Math.ceil(Number((high * 100).toFixed(8))) / 100;
    return EAI_NUMBER_FORMAT.format(lower) + "–" + EAI_NUMBER_FORMAT.format(upper) + unit;
}

function buildingThermalValues(building) {
    const rate = finiteOrNull(building?.cooling_rate_k_per_h);
    const loss = finiteOrNull(building?.heat_loss_kw);
    return { rate: rate != null && rate >= 0 ? rate : null, loss: loss != null && loss >= 0 ? loss : null };
}

function ctNumber(value) {
    const amount = finiteOrNull(value);
    if (amount == null) return "\u2013";
    // Node-side callers (tests) run without the browser i18n runtime
    return typeof window !== "undefined" && window.SFMLI18n ? window.SFMLI18n.formatNumber(amount, 1) : amount.toFixed(1);
}

function ctText(value) {
    const text = ctNumber(value);
    return text === "\u2013" ? text : `${text} ct/kWh`;
}

function euroText(value) {
    const number = finiteOrNull(value);
    return number == null ? "\u2013" : `${EAI_NUMBER_FORMAT.format(number)} €`;
}

function timelineHourPrices(hourlyPrices) {
    const source = Array.isArray(hourlyPrices) ? hourlyPrices : [];
    return Array.from({ length: 24 }, (_, hour) => finiteOrNull(source[hour]));
}

function hourlySlotsFromPriceHours(priceHours) {
    const byHour = new Map();
    const rows = Array.isArray(priceHours) ? priceHours : [];
    rows.forEach((point) => {
        if (!point || point.is_tomorrow) return;
        const hour = finiteOrNull(point.hour);
        if (hour == null || !Number.isInteger(hour) || hour < 0 || hour > 23) return;
        // An hour listed twice has no single price.
        byHour.set(hour, byHour.has(hour) ? null : finiteOrNull(point.total_price));
    });
    return Array.from({ length: 24 }, (_, hour) => (byHour.has(hour) ? byHour.get(hour) : null));
}

function feedInTariffFromStatus(payload) {
    const tariff = payload && typeof payload.tariff === "object" ? payload.tariff : null;
    if (!tariff) return null;
    return finiteOrNull(tariff.feed_in_tariff_ct);
}

function liveAdvisoryMoney(options) {
    const source = options || {};
    // Live yearly euros come from the backend later; no averaged or manual price stands in.
    const price = source.demo === true ? finiteOrNull(source.manualPrice) : null;
    return advisoryMoney(price, source.feedInCt, source.annualHeatKwh, source.pvSharePercent, source.cop);
}

function advisorySavingsFromBackend(block) {
    const source = block && typeof block === "object" ? block : null;
    if (!source || source.complete !== true) {
        return { cop: 3.5, gridReduction: null, currentCost: null, advisedCost: null, savings: null };
    }
    return {
        cop: finiteOrNull(source.cop) ?? 3.5,
        gridReduction: finiteOrNull(source.grid_reduction_kwh),
        currentCost: finiteOrNull(source.current_cost_eur),
        advisedCost: finiteOrNull(source.advised_cost_eur),
        savings: finiteOrNull(source.savings_eur),
    };
}

function advisoryMoney(priceCt, feedInCt, annualHeatKwh, pvSharePercent, cop) {
    const measuredCop = finiteOrNull(cop);
    const copValue = measuredCop != null && measuredCop >= 1.5 ? measuredCop : 3.5;
    const heat = finiteOrNull(annualHeatKwh);
    const share = finiteOrNull(pvSharePercent);
    if (heat == null || share == null) {
        return { cop: copValue, gridReduction: null, currentCost: null, advisedCost: null, savings: null };
    }
    const electric = heat / copValue;
    const shiftRate = Math.min(0.18, Math.max(0, (100 - share) / 100 * 0.45));
    const gridReduction = Math.round(electric * shiftRate);
    return {
        cop: copValue,
        gridReduction,
        currentCost: null,
        advisedCost: null,
        savings: null,
    };
}

const ModernEAIPage = {
    components: { AllocationWaterfall: EAI_ALLOCATION.AllocationWaterfall },
    template: `
        <section class="eai-page" aria-labelledby="eai-title">
            <div class="eai-hero">
                <div><span class="eai-kicker">Wärmepumpe · Premium</span><h2 id="eai-title">Wärmepumpe intelligent verstehen</h2><p>Erklärt den Betrieb, prognostiziert den Bedarf und findet die besten Energiezeitfenster.</p></div>
                <div class="eai-state-badges"><span class="eai-badge" :class="status.data_mode">{{ modeLabel }}</span><span v-if="sampleReason !== 'feature_off'" class="eai-badge neutral">{{ capabilityLabel }}</span></div>
            </div>

            <div v-if="sampleReason === 'no_license'" class="eai-demo-banner demo-banner" role="status">
                <div><strong>Interaktive Premium-Demo</strong><span>Alle gezeigten Werte sind realistische Mock-Daten und keine Messwerte deiner Anlage.</span></div>
                <div class="demo-cta"><span>Mit EAI werden dieselben Ansichten aus deinen Sensoren berechnet.</span><strong>Lizenz beim Anbieter anfordern</strong></div>
            </div>
            <div v-else-if="sampleReason === 'feature_off'" class="eai-demo-banner demo-banner" role="status">
                <div><strong>Beispieldaten</strong><span>Beispieldaten – die Wärmepumpe ist in EAI noch nicht eingerichtet.</span></div>
                <div class="demo-cta"><button type="button" @click="selectTab('setup')">Einrichtung</button></div>
            </div>
            <div v-else-if="sampleReason === 'learning'" class="eai-demo-banner demo-banner" role="status">
                <div><strong>Lernphase</strong><span>Noch keine Historie – die Werte sind Beispiele.</span></div>
            </div>
            <div v-else-if="notice" class="eai-notice" :class="status.data_mode" role="status"><strong>{{ notice.title }}</strong><span>{{ notice.text }}</span></div>

            <nav class="eai-tabs" role="tablist" aria-label="EAI Bereiche" @keydown="handleTabKeydown"><button v-for="tab in tabs" :id="'eai-tab-' + tab.id" :key="tab.id" type="button" role="tab" :aria-selected="activeTab === tab.id ? 'true' : 'false'" :aria-controls="'eai-panel-' + tab.id" :tabindex="activeTab === tab.id ? 0 : -1" :class="{ active: activeTab === tab.id }" @click="selectTab(tab.id)">{{ tab.label }}</button></nav>
            <div class="eai-data-status" role="status"><strong>{{ dataStatus.title }}</strong><span>{{ dataStatus.text }}</span></div>
            <hubble-say v-if="!loading" class="eai-hubble" :tone="hubbleSay.tone" :headline="hubbleSay.headline" :detail="hubbleSay.detail"></hubble-say>
            <div v-if="loading" class="eai-loading" role="status">EAI wird geladen …</div>
            <div v-else-if="error" class="eai-empty" role="alert"><strong>Daten nicht verfügbar</strong><span>{{ error }}</span></div>

            <div v-else class="eai-tab-panel" role="tabpanel" :id="'eai-panel-' + activeTab" :aria-labelledby="'eai-tab-' + activeTab" tabindex="0">
            <template v-if="activeTab === 'overview'">
                <article class="eai-card savings-lab" aria-labelledby="savings-title">
                    <header class="savings-header">
                        <div><span class="eyebrow">Interaktives Beratungsszenario</span><h3 id="savings-title">Was könnte ein besser genutztes PV-Zeitfenster wert sein?</h3><p>Der Rechner gibt Empfehlungen. EAI schaltet oder steuert deine Wärmepumpe nicht.</p></div>
                        <div class="simulation-badges"><span class="simulation-badge">Simulation · keine Einspargarantie</span><span class="tariff-badge">{{ tariffMode }}</span></div>
                    </header>
                    <div class="savings-layout">
                        <div class="calculator-controls">
                            <label><span>Strompreis <strong>{{ ctText(shownElectricityPrice) }}</strong></span><input v-if="status.is_demo" :value="electricityPrice == null ? 15 : electricityPrice" @input="setElectricityPrice" type="range" min="15" max="70" step="0.5" aria-label="Strompreis in Cent pro Kilowattstunde"></label>
                            <label><span>Heutige PV-Deckung der Wärmepumpe <strong>{{ pvShare }} %</strong></span><input v-model.number="pvShare" type="range" min="0" max="80" step="1" aria-label="Heutige PV-Deckung in Prozent"></label>
                            <label><span>Jährlicher Wärmebedarf <strong>{{ annualHeat.toLocaleString(EAI_LOCALE) }} kWh</strong></span><input v-model.number="annualHeat" type="range" min="3000" max="30000" step="250" aria-label="Jährlicher Wärmebedarf in Kilowattstunden"></label>
                            <p class="calculator-source">{{ calculatorSource }}</p>
                            <p v-if="status.is_demo && demoSliderActive" class="calculator-source" role="status"><strong>Simulation – Beispielwerte</strong> Die Euro-Beträge zeigen weiterhin die Ausgangs-Beispielwerte aus dem Backend.</p>
                        </div>
                        <div class="savings-result" aria-live="polite">
                            <span>Orientierungswert pro Jahr</span><strong v-if="potential.savings == null">–</strong><strong v-else><small>≈</small> {{ animatedSavings.toLocaleString(EAI_LOCALE) }} €</strong><p>{{ potential.gridReduction == null ? "–" : potential.gridReduction.toLocaleString(EAI_LOCALE) }} kWh weniger Netzbezug im dargestellten Szenario</p>
                            <div class="result-comparison"><span><small>Heute</small>{{ euroText(potential.currentCost) }}</span><i>→</i><span><small>Mit genutzten Zeitfenstern</small>{{ euroText(potential.advisedCost) }}</span></div>
                        </div>
                    </div>
                    <allocation-waterfall :model="pvWaterfall"></allocation-waterfall>
                    <div class="timeline-card">
                        <div class="timeline-heading"><div><strong>24-Stunden-Potenzial</strong><span>Vorher und empfohlenes Zeitfenster – keine ausgeführten Schaltungen</span></div><div class="timeline-legend"><span class="before-key">Heute</span><span class="after-key">Beratung</span><span class="pv-key">PV</span></div></div>
                        <div class="advisory-timeline"><div v-for="point in timeline" :key="point.hour" class="timeline-hour" :class="{ cheap: point.cheap }" tabindex="0" role="img" :title="timelinePointLabel(point)" :aria-label="timelinePointLabel(point)"><span class="price-layer" :style="{ height: point.priceHeight + '%' }"></span><span class="pv-layer" :style="{ height: point.pv + '%' }"></span><span class="before-layer" :style="{ height: point.before + '%' }"></span><span class="after-layer" :style="{ height: point.after + '%' }"></span><small v-if="point.hour % 3 === 0">{{ point.hour }}</small></div></div>
                    </div>
                    <footer class="calculator-disclaimer">STATS-Preisbasis: {{ tariffSourceLabel }}. Annahmen: COP {{ $n(potential.cop, 1) }}, {{ ctNumber(feedInTariff) }} ct/kWh Einspeisevergütung und maximal 18 % zeitlich nutzbarer Wärmepumpenstrom. Grundgebühren werden nicht als Einsparung gerechnet. Das Ergebnis ist eine Modellrechnung, keine Steuerung und keine Garantie.</footer>
                </article>
                <div class="eai-wow-grid">
                    <article v-if="devOn" class="eai-card wow-card accent"><span class="eyebrow">Warum läuft sie gerade?</span><h3>{{ whyNow.headline || "Noch keine Erklärung verfügbar" }}</h3><p>{{ whyNow.explanation }}</p><ul><li v-for="item in whyNow.evidence || []" :key="item">{{ item }}</li></ul><footer><span class="confidence">{{ format(whyNow.confidence_percent, " % Vertrauen") }}</span></footer></article>
                    <article class="eai-card wow-card"><span class="eyebrow">Tägliches Energie-Briefing</span><h3>{{ briefing.headline || "Briefing wird vorbereitet" }}</h3><p>{{ briefing.summary }}</p><ol><li v-for="item in briefing.actions || []" :key="item">{{ item }}</li></ol></article>
                    <article class="eai-card wow-card"><span class="eyebrow">Bestes Wärmepumpen-PV-Fenster</span><h3>{{ windowLabel }}<span v-if="windowProvisional"> vorläufig</span></h3><strong class="wow-number">{{ format(optimization.pv_surplus_kwh, " kWh") }}</strong><p>{{ optimizationExplanation.summary || optimization.recommendation || "Noch kein belastbares Wärmepumpen-PV-Fenster erkannt." }}</p><ul><li v-for="item in optimizationExplanation.evidence || []" :key="item">{{ item }}</li></ul><footer><span class="confidence">{{ format(windowConfidence, " % Vertrauen") }}</span><span v-if="coldStartHint">{{ coldStartHint }}</span></footer></article>
                    <article class="eai-card wow-card"><span class="eyebrow">Betriebsbeobachtung</span><h3>{{ healthStatus.title }}</h3><p>{{ healthStatus.text }}</p></article>
                    <article v-if="devOn" class="eai-card wow-card"><span class="eyebrow">Gebäude-Fingerabdruck</span><h3>{{ buildingStatus.title }}</h3><p>{{ buildingStatus.text }}</p><div class="learning"><span :style="{ width: buildingStatus.progress + '%' }"></span></div></article>
                </div>
                <article v-if="thermalLossDisplay.configured" class="eai-card thermal-loss-card">
                    <header><div><span class="eyebrow">Speicher- & Zirkulationsverluste</span><h3>Wo verschwindet die gespeicherte Wärme?</h3></div></header>
                    <p>{{ thermalLossDisplay.explanation }}</p>
                    <div v-if="!thermalLossDisplay.available" class="eai-validation-warning"><strong>{{ thermalLossDisplay.title }}</strong><span>{{ thermalLossDisplay.reason }}</span></div>
                    <div class="thermal-loss-flow">
                        <div><span>Speicher</span><strong>{{ format(thermalLossDisplay.storage_temperature_c, " °C") }}</strong><small>{{ format(thermalLossDisplay.storage_volume_l, " l") }}</small></div>
                        <i>→</i><div><span>Heizraum</span><strong>{{ format(thermalLossDisplay.ambient_temperature_c, " °C") }}</strong><small>Referenztemperatur</small></div>
                        <i>→</i><div><span>Passiver Speicherverlust</span><strong>{{ thermalLossDisplay.available ? format(thermalLossDisplay.standby_loss_kwh_day, " kWh/Tag") : "Noch nicht belastbar" }}</strong><small>{{ thermalLossDisplay.available ? format(thermalLossDisplay.standby_loss_coefficient_w_k, " W/K") : "Plausibilitätsprüfung läuft" }}</small></div>
                        <i>+</i><div><span>Zirkulationsverlust</span><strong>{{ thermalLossDisplay.circulationAvailable ? format(thermalLossDisplay.circulation_loss_kwh_day, " kWh/Tag") : "Noch nicht ermittelt" }}</strong><small>nur bei ausreichenden Schaltbeobachtungen</small></div>
                    </div>
                    <footer><strong>24-h-Schätzung: {{ thermalLossDisplay.available ? format(thermalLossDisplay.forecast_thermal_loss_kwh_24h, " kWh thermisch") : "ausstehend" }}</strong><span>{{ thermalLossDisplay.qualityLabel }}</span></footer>
                </article>
                <section class="glass-card eai-ac">
                    <header class="chart-header">
                        <h3 class="chart-title">{{ acText('title') }}</h3>
                        <span v-if="acDemo" class="demo-chip">Demo</span>
                        <span v-else-if="ac.available" class="status-badge">{{ acText(ac.status) }}</span>
                    </header>
                    <p v-if="acError" class="error-state" role="alert">{{ acText('error') }}</p>
                    <p v-else-if="!ac.available" class="unavailable-state">{{ acText(ac.status === 'disabled' ? 'disabled' : 'unavailable') }}</p>
                    <template v-else>
                        <p v-if="!ac.automation_ready" class="chart-subtitle">{{ acText('optimizationOff') }}</p>
                        <div class="kpi-grid">
                            <div v-for="item in acTotals" :key="item.label" class="kpi-card">
                                <span class="kpi-label">{{ item.label }}</span>
                                <strong class="kpi-value">{{ item.value == null ? '–' : $n(item.value, 1) }}<small> kWh</small></strong>
                            </div>
                        </div>
                        <p class="chart-subtitle">{{ acText('signals') }} · {{ acSignals.join(' · ') || acText('noSignals') }}</p>
                        <div v-if="ac.units?.length" class="table-wrapper">
                            <table>
                                <thead><tr>
                                    <th>{{ acText('device') }}</th><th>{{ acText('outdoor') }}</th>
                                    <th class="num">{{ acText('room') }}</th><th>{{ acText('recommendation') }}</th><th>{{ acText('reason') }}</th>
                                </tr></thead>
                                <tbody><tr v-for="unit in ac.units" :key="unit.id">
                                    <td>{{ acDemo ? acText(unit.id) : unit.name }}</td>
                                    <td>{{ ac.outdoor_units?.find(outdoor => outdoor.id === unit.outdoor_unit)?.name || '–' }}</td>
                                    <td class="num">{{ unit.room_temp_c == null ? '–' : $n(unit.room_temp_c, 1) + ' °C' }}</td>
                                    <td>{{ acSuggestion(unit) }}</td><td>{{ acReason(unit) }}</td>
                                </tr></tbody>
                            </table>
                        </div>
                        <p v-else class="empty-state">{{ acText('empty') }}</p>
                        <p v-if="ac.device_choice?.status" class="chart-subtitle">
                            <strong>{{ acText('choice') }}</strong> · {{ acText(ac.device_choice.status) }}
                            <template v-if="ac.device_choice.comparable_days != null && ac.device_choice.required_days != null">
                                · {{ $n(ac.device_choice.comparable_days, 0) }} / {{ $n(ac.device_choice.required_days, 0) }} {{ acText('days') }}
                            </template>
                            <template v-if="ac.device_choice.net_savings_eur_30d != null">
                                · {{ acText('savings') }} {{ $n(ac.device_choice.net_savings_eur_30d, 2) }} €
                            </template>
                        </p>
                    </template>
                </section>
                <div class="eai-grid metric-grid"><article v-for="metric in overviewMetrics" :key="metric.label" class="eai-card metric-card"><span class="metric-label">{{ metric.label }}</span><strong>{{ metric.value }}</strong></article></div>
            </template>

            <div v-else-if="activeTab === 'forecast'" class="eai-card forecast-card">
                <header><div><span class="eyebrow">72 Stunden · mit Unsicherheitsband</span><h3>Wärmepumpenbedarf und PV-Potenzial</h3></div></header>
                <div class="forecast-intelligence">
                    <div><div class="confidence-orbit" :style="confidenceOrbitStyle"><div><strong>{{ format(orbitConfidence, " %") }}</strong><span v-if="!splitConfidence">Vertrauen</span></div></div><span v-if="splitConfidence" style="display:block;margin-top:8px;max-width:9.5rem;text-align:center;color:var(--text-secondary);font-size:.75rem;line-height:1.3">Vertrauen (gewählte Stunde)</span></div>
                    <div class="forecast-explanation"><span class="eyebrow">KEPLER erklärt die Empfehlung</span><h4>{{ optimizationExplanation.headline || "Prognose wird eingeordnet" }}</h4><p>{{ optimizationExplanation.summary || forecastUncertainty.explanation }}</p><ul><li v-for="item in optimizationExplanation.evidence || []" :key="item">{{ item }}</li></ul><small v-if="coldStartHint">{{ coldStartHint }}</small></div>
                    <div class="uncertainty-facts"><span>Mittlere Unsicherheit</span><strong>± {{ format(forecastUncertainty.average_percent, " %") }}</strong><template v-if="horizonAverageConfidence != null"><span>Ø Vertrauen 72 h</span><strong>{{ format(horizonAverageConfidence, " %") }}</strong></template><small>Das Band zeigt die aktuelle Modellspanne transparent und ist keine Garantie.</small></div>
                </div>
                <div class="forecast-plot" aria-label="72-Stunden-Prognose"><div v-for="point in forecast.hours || []" :key="point.timestamp" class="forecast-column" tabindex="0" role="img" :title="forecastPointTitle(point)" :aria-label="forecastPointTitle(point)"><span class="forecast-band" :style="bandStyle(point)"></span><span class="forecast-value" :style="{ height: powerHeight(point.forecast_kw) }"></span><span v-if="point.actual_kw != null" class="actual-dot" :style="{ bottom: powerHeight(point.actual_kw) }"></span></div></div>
                <details v-if="(forecast.hours || []).length" class="eai-caption">
                    <summary>{{ thermalText.forecast }}</summary><p>{{ thermalText.note }}</p>
                    <div style="overflow-x:auto"><table><thead><tr><th>{{ thermalText.time }}</th><th v-for="column in thermalColumns" :key="column.key">{{ column.label }} (kW)</th></tr></thead><tbody><tr v-for="point in forecast.hours" :key="point.timestamp"><td>{{ new Date(point.timestamp).toLocaleString(EAI_LOCALE) }}</td><td v-for="column in thermalColumns" :key="column.key">{{ thermalValue(point[column.key]) }}</td></tr></tbody></table></div>
                </details>
                <div class="chart-legend"><span><i class="forecast-line"></i>Prognose</span><span><i class="actual-line"></i>Ist</span><span><i class="band-line"></i>Unsicherheit</span></div><p class="eai-caption">Haupttreiber: {{ (forecast.main_drivers || []).join(" · ") || "Nicht verfügbar" }}</p>
            </div>

            <div v-else-if="locked" class="eai-card locked-card"><span class="lock-icon">◆</span><h3>Premium-Modul nicht freigeschaltet</h3><p>Für diesen Bereich wird <strong>{{ entitlementLabel }}</strong> benötigt.</p><span v-if="sampleReason === 'no_license'">Lizenz beim Anbieter anfordern und anschließend im EAI-Config-Flow hinterlegen.</span></div>
            <template v-else-if="activeTab === 'energy'">
                <allocation-waterfall class="energy-waterfall" :model="pvWaterfall"></allocation-waterfall>
                <div class="eai-grid detail-grid"><article v-for="item in energyItems" :key="item.label" class="eai-card detail-card"><span class="metric-label">{{ item.label }}</span><strong>{{ item.value }}</strong><small>{{ item.description }}</small></article></div>
                <article class="eai-card energy-audit-card" :class="{ warning: !energyAudit.valid }">
                    <span class="eyebrow">Selbstprüfung · Verteilung der PV-Prognose</span>
                    <h3>{{ energyAudit.title }}</h3><p>{{ energyAudit.text }}</p>
                    <div class="energy-equation"><span>PV-Prognose</span><i>=</i><span>Haus</span><i>+</i><span>Wärmepumpe</span><i>+</i><span>Speicher</span><i>+</i><span>Sicherheitsabschlag</span><i>+</i><span>Wallbox</span><i>+</i><span>Überschuss / Einspeisung</span><i>±</i><strong>{{ energyAudit.difference }}</strong></div>
                </article>
            </template>
            <div v-else-if="activeTab === 'setup'" class="eai-setup">
                <p v-if="sampleReason === 'feature_off'" class="eai-notice" role="status">Die Wärmepumpe wird in EAI unter Funktionen eingeschaltet.</p>
                <p class="eai-caption">In EAI unter Einstellungen → <a :href="setupLink" target="_top">{{ setupMenu }}</a> ändern.</p>
                <section v-for="group in setupGroups" :key="group.tier" class="eai-setup-group">
                    <h3>{{ group.tier }}</h3>
                    <div class="eai-grid detail-grid">
                        <article v-for="row in group.sensors" :key="row.key" class="eai-card detail-card">
                            <span class="metric-label">{{ row.label }}</span>
                            <strong>{{ row.state || "—" }}<small v-if="row.unit"> {{ row.unit }}</small></strong>
                            <span class="eai-badge" :class="setupChipClass(row.status)">{{ setupStatusLabel(row.status) }}</span>
                            <small>{{ row.entity_id || "keine Entität" }}</small>
                            <small>{{ row.effect }}</small>
                        </article>
                    </div>
                </section>
            </div>
            <div v-else-if="devOn && activeTab === 'diagnostics'" class="diagnostics-layout">
                <article v-for="group in diagnosticGroups" :key="group.id" class="eai-card diagnostic-group"><span class="eyebrow">{{ group.eyebrow }}</span><h3>{{ group.title }}</h3><p>{{ group.text }}</p><ul v-if="group.issues.length"><li v-for="issue in group.issues" :key="issue.id"><strong>{{ issue.title }}</strong><span>{{ issue.impact }}</span><span>{{ issue.action }}</span></li></ul></article>
            </div>
            <div v-else class="eai-grid detail-grid"><article v-for="item in detailItems" :key="item.label" class="eai-card detail-card"><span class="metric-label">{{ item.label }}</span><strong>{{ item.value }}</strong><small>{{ item.description }}</small></article></div>
            </div>
        </section>`,
    setup() {
        const { ref, reactive, computed, onMounted, onUnmounted, watch } = Vue;
        const devOn = computed(() => window.sfmlDevState?.active === true);
        const tabs = computed(() => [["overview", "Übersicht"], ["operation", "Live-Betrieb"], ["forecast", "Prognose"], ["efficiency", "Effizienz"], ["building", "Gebäude"], ["energy", "Energieeinsatz"], ["diagnostics", "Diagnose"], ["setup", "Einrichtung"]]
            .filter(([id]) => devOn.value || !["building", "diagnostics"].includes(id))
            .map(([id, label]) => ({ id, label })));
        const activeTab = ref("overview");
        const loading = ref(true);
        const error = ref("");
        const status = reactive({ data_mode: "mock", capability_level: "preview", is_demo: true });
        const sections = reactive({
            overview: {},
            operation: {},
            forecast: {},
            efficiency: {},
            building: {},
            energy: {},
            diagnostics: {},
            setup: {},
        });
        const ac = ref({});
        const acDemo = ref(false);
        const acError = ref(false);
        const acText = key => {
            const id = "airConditioning." + key;
            const label = window.SFMLI18n.t(id);
            return label === id ? "–" : label;
        };
        const acSignals = computed(() => Object.entries(ac.value.signals || {})
            .filter(([, active]) => active === true).map(([key]) => acText(key)));
        const acTotals = computed(() => [
            ["demand", "cooling_demand_kwh_today"], ["today", "consumption_forecast_kwh_today"],
            ["tomorrow", "consumption_forecast_kwh_tomorrow"], ["pv", "allocated_pv_kwh"],
        ].map(([label, key]) => ({ label: acText(label), value: ac.value.totals?.[key] })));
        const acSuggestion = unit => {
            const mode = unit.recommended_mode;
            if (!unit.supported || !unit.start_permitted || !["heat", "cool", "dry", "off"].includes(mode)) return acText("none");
            if (!acDemo.value && !(Date.parse(unit.valid_until) > Date.now())) return acText("expired");
            const label = window.SFMLI18n.t("heating.hvac." + mode);
            const temp = unit.recommended_setpoint_c;
            return temp != null && ["heat", "cool"].includes(mode) ? label + " · " + window.SFMLI18n.formatNumber(temp, 1) + " °C" : label;
        };
        const acReason = unit => {
            if (!unit.supported) return acText("unsupported");
            const reason = !unit.start_permitted && ["min_pause", "min_run", "mode_conflict"].includes(unit.start_status)
                ? unit.start_status : unit.reason;
            if (!reason || reason === "none") return "–";
            const key = "heating.reasons." + reason;
            const label = window.SFMLI18n.t(key);
            return label === key ? acText(reason) : label;
        };
        const electricityPrice = ref(null);
        const pvShare = ref(35);
        const annualHeat = ref(12000);
        const animatedSavings = ref(0);
        const feedInTariff = ref(null);
        const tariffMode = ref("Dynamischer Mock-Tarif");
        const tariffSourceLabel = ref("Mock-Tarifdaten");
        const liveEnergyFlow = reactive({ household_kw: null, solar_to_house_kw: null, battery_to_house_kw: null, grid_to_house_kw: null });
        const hourlyPrices = ref(Array(24).fill(null));
        const hourlyCheap = ref(Array(24).fill(null));
        const scenario = new URLSearchParams(window.location.search).get("eai_scenario");
        const endpoint = (section) => `/api/sfml_stats/modern/eai/${section}${scenario ? `?scenario=${encodeURIComponent(scenario)}` : ""}`;
        const refreshIntervalMs = 15000;
        let refreshTimer = null;
        let loadInFlight = false;
        let hasLoaded = false;
        const selectTab = (id) => { if (tabs.value.some((tab) => tab.id === id)) activeTab.value = id; };
        const handleTabKeydown = (event) => {
            const currentIndex = tabs.value.findIndex((tab) => tab.id === activeTab.value);
            const keys = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
            let nextIndex = currentIndex;
            if (event.key in keys) nextIndex = (currentIndex + keys[event.key] + tabs.value.length) % tabs.value.length;
            else if (event.key === "Home") nextIndex = 0;
            else if (event.key === "End") nextIndex = tabs.value.length - 1;
            else return;
            event.preventDefault();
            selectTab(tabs.value[nextIndex].id);
            Vue.nextTick(() => document.getElementById(`eai-tab-${tabs.value[nextIndex].id}`)?.focus());
        };
        async function load(background = false) {
            if (loadInFlight) return;
            loadInFlight = true;
            if (!background) {
                loading.value = true;
                error.value = "";
            }
            try {
                await SFMLApi.ensureDevMode();
                const names = ["status", ...tabs.value.map((tab) => tab.id), "air_conditioning"];
                const settled = await Promise.allSettled(names.map((section) => SFMLApi.fetch(endpoint(section), { forceRefresh: true, ttl: 0 })));
                const responses = settled.map((item) => item.status === "fulfilled" ? item.value : null);
                if (responses.every((item) => !item)) throw new Error("eai_unavailable");
                const unwrap = (response) => response?.success === true ? response.data : response;
                const statusPayload = unwrap(responses[0]);
                if (statusPayload && typeof statusPayload === "object") Object.assign(status, statusPayload);
                tabs.value.forEach((tab, index) => { sections[tab.id] = unwrap(responses[index + 1])?.data || {}; });
                const air = unwrap(responses[names.indexOf("air_conditioning")]);
                ac.value = air?.data || {};
                acDemo.value = air?.is_demo === true;
                acError.value = !air?.data;
                const overviewPayload = unwrap(responses[1]);
                if (typeof overviewPayload?.is_demo === "boolean") {
                    status.is_demo = overviewPayload.is_demo;
                    if (overviewPayload.data_mode) status.data_mode = overviewPayload.data_mode;
                }
                if (overviewPayload?.sample_reason) status.sample_reason = overviewPayload.sample_reason;
                hasLoaded = true;
                error.value = "";
                if (status.is_demo) {
                    const mockTariff = sections.overview?.calculator_defaults || {};
                    electricityPrice.value = finiteOrNull(mockTariff.electricity_price_ct);
                    feedInTariff.value = finiteOrNull(mockTariff.feed_in_tariff_ct);
                    const mockHeat = finiteOrNull(mockTariff.annual_heat_demand_kwh);
                    const mockShare = finiteOrNull(mockTariff.heat_pump_pv_coverage_percent);
                    if (mockHeat != null) annualHeat.value = mockHeat;
                    if (mockShare != null) pvShare.value = mockShare;
                    tariffMode.value = mockTariff.tariff_mode || "Mock-Tarif";
                    tariffSourceLabel.value = mockTariff.tariff_source || "Mock-Tarifdaten";
                    hourlyCheap.value = Array(24).fill(null);
                    if (Array.isArray(mockTariff.hourly_prices_ct) && mockTariff.hourly_prices_ct.length === 24) {
                        const hours = mockTariff.hourly_prices_ct.map(finiteOrNull);
                        if (hours.every((value) => value != null)) hourlyPrices.value = hours;
                    }
                }
                const livePv = Number(sections.energy?.pv_coverage_percent ?? sections.overview?.pv_coverage_percent);
                if (!status.is_demo && Number.isFinite(livePv)) pvShare.value = Math.round(livePv);
                if (!status.is_demo) {
                    const forecastElectric = Number(sections.overview?.expected_today_kwh);
                    const measuredCop = Number(sections.efficiency?.cop);
                    if (Number.isFinite(forecastElectric) && forecastElectric > 0) annualHeat.value = Math.min(30000, Math.max(3000, Math.round(forecastElectric * (Number.isFinite(measuredCop) ? measuredCop : 3.5) * 365 / 250) * 250));
                    const [pricesResult, energyFlowResult, gpmStatusResult] = await Promise.allSettled([
                        SFMLApi.fetch("/api/sfml_stats/gpm_prices", { forceRefresh: true, ttl: 0 }),
                        SFMLApi.fetch("/api/sfml_stats/energy_flow", { forceRefresh: true, ttl: 0 }),
                        SFMLApi.fetch("/api/sfml_stats/gpm/status", { forceRefresh: true, ttl: 0 }),
                    ]);
                    const prices = pricesResult.status === "fulfilled" ? pricesResult.value : {};
                    const energyFlow = energyFlowResult.status === "fulfilled" ? energyFlowResult.value : {};
                    const gpmStatus = gpmStatusResult.status === "fulfilled" ? gpmStatusResult.value : null;
                    const wattsToKw = (value) => Number.isFinite(Number(value)) ? Math.round(Number(value) / 10) / 100 : null;
                    liveEnergyFlow.household_kw = wattsToKw(energyFlow?.home?.consumption);
                    liveEnergyFlow.solar_to_house_kw = wattsToKw(energyFlow?.flows?.solar_to_house);
                    liveEnergyFlow.battery_to_house_kw = wattsToKw(energyFlow?.flows?.battery_to_house);
                    const withheldFlows = energyFlow?.flows?.withheld;
                    liveEnergyFlow.grid_to_house_kw = Array.isArray(withheldFlows) && withheldFlows.includes("grid_to_house")
                        ? null
                        : wattsToKw(energyFlow?.flows?.grid_to_house);
                    const currentPrice = finiteOrNull(prices?.total_price);
                    electricityPrice.value = null;
                    feedInTariff.value = feedInTariffFromStatus(gpmStatus);
                    tariffMode.value = prices?.price_mode || "—";
                    const cheapByHour = new Map();
                    (prices?.price_hours || []).forEach((point) => {
                        if (point?.is_tomorrow) return;
                        const hour = finiteOrNull(point?.hour);
                        if (hour == null || !Number.isInteger(hour) || hour < 0 || hour > 23) return;
                        if (typeof point.is_cheap === "boolean") cheapByHour.set(hour, point.is_cheap);
                    });
                    hourlyPrices.value = hourlySlotsFromPriceHours(prices?.price_hours);
                    hourlyCheap.value = Array.from({ length: 24 }, (_, hour) => cheapByHour.has(hour) ? cheapByHour.get(hour) : null);
                    tariffSourceLabel.value = currentPrice == null ? "kein GPM-Stundenpreis" : `GPM-Stundenpreis, ${tariffMode.value}`;
                }
            } catch {
                if (!hasLoaded) {
                    error.value = "EAI-Daten konnten nicht geladen werden. Technische Details stehen im Home-Assistant-Protokoll.";
                }
            } finally {
                if (!background) loading.value = false;
                loadInFlight = false;
            }
        }
        const stopRefresh = () => {
            if (refreshTimer !== null) {
                window.clearInterval(refreshTimer);
                refreshTimer = null;
            }
        };
        const startRefresh = () => {
            if (document.hidden || refreshTimer !== null) return;
            refreshTimer = window.setInterval(() => load(true), refreshIntervalMs);
        };
        const handleVisibilityChange = () => {
            if (document.hidden) {
                stopRefresh();
                return;
            }
            load(true);
            startRefresh();
        };
        const isValue = (value) => value !== null && value !== undefined && value !== "" && Number.isFinite(Number(value));
        const format = (value, unit = "") => isValue(value) ? `${EAI_NUMBER_FORMAT.format(Number(value))}${unit}` : "Noch nicht verfügbar";
        const formatDurationMinutes = (value) => {
            if (!isValue(value) || Number(value) < 0 || Number(value) > 24 * 60) return "Noch nicht verfügbar";
            const minutes = Math.round(Number(value));
            if (minutes < 60) return `${minutes} min`;
            const hours = Math.floor(minutes / 60);
            const remainder = String(minutes % 60).padStart(2, "0");
            return `${EAI_NUMBER_FORMAT.format(hours)} h ${remainder} min`;
        };
        const stateLabels = {
            off: "Aus", heating: "Heizbetrieb", dhw: "Warmwasser", standby: "Bereitschaft",
            defrost: "Abtauung", good: "Gut", critical: "Kritisch", estimated: "Geschätzt",
            preview: "Vorläufig", learning: "Lernphase", stable: "Stabil", demo_model: "Demo-Modell",
            on: "Ein", idle: "Wartet", cooling: "Kühlbetrieb", unavailable: "Nicht verfügbar",
            unknown: "Unbekannt", warning: "Warnung", error: "Fehler", degraded: "Eingeschränkt",
            configured: "Eingerichtet", incomplete: "Unvollständig", missing: "Fehlt", valid: "Gültig",
            invalid: "Ungültig", stale: "Veraltet", fresh: "Aktuell", ready: "Bereit", partial: "Teilweise",
        };
        const displayState = (value) => value == null || value === "" ? "Noch nicht verfügbar" : stateLabels[String(value).toLowerCase()] || "Unbekannter Zustand";
        const safeCustomerText = (value, fallback) => {
            const resolved = fallback === undefined
                ? (devOn.value ? "Details sind in der Diagnose zusammengefasst." : "Details stehen im Reiter Einrichtung.")
                : fallback;
            return value && !containsTechnicalId(value) ? String(value) : resolved;
        };
        const safeTextList = (values) => Array.isArray(values) ? values.filter((value) => value && !containsTechnicalId(value)).map(String) : [];
        const current = computed(() => sections[activeTab.value] || {});
        const entitlementLabel = computed(() => ({
            energy: "die Premium-Funktion Energieeinsatz",
            mobility: "die Premium-Funktion Wallbox und Mobilität",
            building: "die Premium-Funktion Gebäudeanalyse",
            diagnostics: "die erweiterte Premium-Diagnose",
            efficiency: "die Premium-Funktion Effizienzanalyse",
            forecast_enabled: "die Premium-Funktion Prognose und Energieeinsatz",
            building_analysis_enabled: "die Premium-Funktion Gebäudeanalyse",
            advanced_diagnostics_enabled: "die erweiterte Premium-Diagnose",
        }[String(current.value.required_entitlement || "").split(/[.:/]/).at(-1)] || "eine passende Premium-Freischaltung"));
        const overview = computed(() => sections.overview || {});
        const operation = computed(() => sections.operation || {});
        const forecast = computed(() => sections.forecast || {});
        const diagnostics = computed(() => sections.diagnostics || {});
        const readiness = computed(() => resolveCustomerReadiness(overview.value, diagnostics.value));
        const setupComplete = computed(() => resolveSetupComplete(overview.value, diagnostics.value));
        const building = computed(() => sections.building || {});
        const thermalLoss = computed(() => building.value.thermal_loss || {});
        const sampleReason = computed(() => {
            const value = status.sample_reason;
            if (value === "no_license" || value === "feature_off" || value === "learning" || value === "live") return value;
            return status.is_demo ? "no_license" : "live";
        });
        const capabilityLabel = computed(() => ({
            preview: "Vorschau", essential: "Basis", standard: "Standard", advanced: "Erweitert",
        }[status.capability_level] || "Vorschau"));
        const dataStatus = computed(() => customerDataStatus({
            sampleReason: sampleReason.value,
            dataMode: status?.data_mode,
            readiness: readiness.value,
            sensorQuality: diagnostics.value.sensor_quality,
            devOn: devOn.value,
        }));
        const sensorAvailability = computed(() => {
            if (!isValue(diagnostics.value.sensor_count_available)
                || !isValue(diagnostics.value.sensor_count_configured)) return null;
            return {
                available: Number(diagnostics.value.sensor_count_available),
                configured: Number(diagnostics.value.sensor_count_configured),
                supported: isValue(diagnostics.value.sensor_count_supported)
                    ? Number(diagnostics.value.sensor_count_supported)
                    : null,
            };
        });
        const metricReason = (key) => {
            const metricStatus = current.value.metric_status?.[key]
                ?? current.value.metric_reasons?.[key]
                ?? current.value[`${key}_status`]
                ?? current.value[`${key}_reason`];
            if (!metricStatus) return null;
            const reasonText = {
                volume_flow_non_positive: "Der Volumenstrom ist null oder negativ; daraus kann keine thermische Leistung berechnet werden.",
                flow_temperature_not_above_return: "Die Vorlauftemperatur liegt nicht über der Rücklauftemperatur; daraus kann keine positive Wärmeleistung berechnet werden.",
                hydraulic_inputs_not_synchronous: "Vorlauf, Rücklauf und Volumenstrom wurden nicht zeitgleich aktualisiert.",
                electrical_power_too_low: "Die elektrische Leistung liegt unter 100 W; ein momentaner COP wäre nicht belastbar.",
                electrical_power_boundary_incomplete: "Bei getrennter Messung fehlt die Heizstableistung; der gesamte elektrische Bedarf ist deshalb nicht vollständig erfasst.",
                cop_inputs_not_synchronous: "Elektrische und hydraulische Messwerte wurden nicht zeitgleich aktualisiert.",
                cop_outside_plausible_range: "Der berechnete COP liegt außerhalb des plausiblen Bereichs von 0,5 bis 12.",
                runtime_unavailable: "Der kumulierte Laufzeitzähler ist nicht verfügbar.",
                starts_unavailable: "Der kumulierte Startzähler ist nicht verfügbar.",
                starts_zero: "Der Startzähler steht bei null; eine mittlere Laufzeit kann noch nicht berechnet werden.",
                starts_invalid: "Der Startzähler liefert keinen gültigen, nichtnegativen Ganzzahlwert.",
                counter_scope_unverified: "Die Zeiträume von Laufzeit- und Startzähler sind noch nicht bestätigt. Wähle beide Zählerzeiträume in der EAI-Konfiguration aus.",
                counter_scope_mismatch: "Laufzeit- und Startzähler decken unterschiedliche Zeiträume ab und dürfen nicht miteinander verrechnet werden.",
                runtime_scope_implausible: "Der als täglich konfigurierte Laufzeitzähler überschreitet selbst unter Berücksichtigung der Zeitumstellung einen Kalendertag.",
                learning_samples_insufficient: "Das Gebäudemodell hat noch nicht mindestens 12 gültige Temperaturmesspunkte gesammelt.",
                observation_window_too_short: "Die gültigen Temperaturmesspunkte decken noch keine volle Stunde ab.",
                temperature_change_insufficient: "Die Innentemperatur hat sich im Beobachtungszeitraum um weniger als 0,1 °C verändert; daraus lässt sich noch keine thermische Reaktion bestimmen.",
                thermal_power_unavailable: "Für den Gebäude-Wärmeverlust fehlt noch eine belastbare thermische Leistung aus zeitgleichen Vorlauf-, Rücklauf- und Volumenstromwerten.",
                compressor_not_running: "Der Wärmeverlust wird erst in einer geeigneten Heizphase mit laufendem Kompressor bestimmt.",
                comfort_reference_unavailable: "Für den stationären Wärmeverlust werden Innen- und Solltemperatur benötigt.",
                steady_state_not_reached: "Die Anlage befindet sich noch nicht in einem stationären Heizpunkt nahe der Solltemperatur.",
                steady_state_samples_insufficient: "Für die Wärmeverlustschätzung werden mindestens sechs geeignete Heizpunkte benötigt.",
                steady_state_observation_too_short: "Die geeigneten Heizpunkte decken noch keine zwei Stunden ab.",
                indoor_temperature_not_stable: "Die Innentemperatur war in den geeigneten Heizpunkten noch nicht stabil genug.",
                heat_loss_coefficient_implausible: "Aus den geeigneten Heizpunkten lässt sich noch kein plausibler Wärmeverlustkoeffizient ableiten.",
                temperature_spread_unavailable: "Für die Hochrechnung fehlt der aktuelle Unterschied zwischen Innen- und Außentemperatur.",
                temperature_spread_insufficient: "Der aktuelle Unterschied zwischen Innen- und Außentemperatur ist für eine belastbare Hochrechnung zu klein.",
                average_cycle_implausible: "Das Ergebnis liegt außerhalb des sicheren Plausibilitätsbereichs und wird deshalb nicht angezeigt.",
            };
            if (typeof metricStatus === "string") {
                if (reasonText[metricStatus]) return reasonText[metricStatus];
                const fields = {
                    flow_temperature: "Vorlauftemperatur",
                    return_temperature: "Rücklauftemperatur",
                    volume_flow: "Volumenstrom",
                    electrical_power: "Elektrische Leistung",
                };
                const match = metricStatus.match(/^(flow_temperature|return_temperature|volume_flow|electrical_power)_(stale|not_configured|unavailable|not_numeric|unsupported_unit)$/);
                if (match) {
                    const [, field, reason] = match;
                    const messages = {
                        stale: "wurde nicht rechtzeitig aktualisiert",
                        not_configured: "ist noch nicht zugeordnet",
                        unavailable: "liefert aktuell keinen verfügbaren Wert",
                        not_numeric: "liefert keinen numerischen Messwert",
                        unsupported_unit: "verwendet eine nicht unterstützte Einheit",
                    };
                    return `${fields[field]} ${messages[reason]}.`;
                }
                return devOn.value
                    ? "Die Berechnungsgrundlage ist aktuell nicht belastbar. Details stehen in der Diagnose."
                    : "Die Berechnungsgrundlage ist aktuell nicht belastbar. Prüfe die Zuordnung im Reiter Einrichtung.";
            }
            const message = metricStatus.customer_message
                ?? metricStatus.message
                ?? metricStatus.reason_text
                ?? metricStatus.reason;
            return safeCustomerText(message, null) || reasonText[metricStatus.reason_code ?? metricStatus.code] || null;
        };
        const diagnosticIssues = computed(() => {
            const issues = Array.isArray(diagnostics.value.issues) ? diagnostics.value.issues : [];
            return issues.map((issue, index) => {
                const structured = issue && typeof issue === "object" ? issue : { code: issue };
                const category = diagnosticCategory(structured);
                const copy = {
                    setup: ["Einrichtung ergänzen", "Öffne die EAI-Einrichtung und ordne diese Messgröße einer Datenquelle zu."],
                    assignment: ["Doppelte Zuordnung korrigieren", "Ordne jeder betroffenen Messgröße eine eigenständige Datenquelle zu."],
                    source: ["Datenquelle prüfen", "Prüfe Verfügbarkeit, Aktualität und Einheit der zugeordneten Messung."],
                    model: ["Temperaturprognose prüfen", "Stelle eine aktuelle stündliche Temperaturprognose bereit und aktualisiere die Auswertung."],
                    plant: ["Anlagenhinweis prüfen", "Prüfe den realen Betriebszustand der Wärmepumpe und die zugehörigen Messwerte."],
                }[category];
                const affectedInputs = Array.isArray(structured.affected_inputs) ? structured.affected_inputs : [];
                const inputLabels = affectedInputs
                    .map((input) => safeCustomerText(input?.display_name || input?.display_label, ""))
                    .filter(Boolean);
                const directLabels = safeTextList(
                    structured.display_names || structured.display_labels,
                );
                const labels = [...new Set([...inputLabels, ...directLabels])];
                const affected = labels.join(", ") || "Betroffene Messgröße";
                const impact = {
                    not_configured: `Ohne ${affected} kann EAI die grundlegende Wärmepumpenbewertung nicht vollständig berechnen.`,
                    unavailable: `${affected} liefert aktuell keinen gültigen Wert. Abhängige Auswertungen bleiben deshalb nicht verfügbar.`,
                    stale: `${affected} ist nicht mehr aktuell. Abhängige Aussagen werden bis zur nächsten gültigen Aktualisierung zurückgehalten.`,
                    duplicate_assignment: `${affected} verwenden dieselbe Datenquelle. EAI kann daraus keine unabhängigen Messwerte ableiten und hält betroffene Auswertungen zurück.`,
                    forecast_temperature_fallback: `Der aktuelle Außentemperatursensor funktioniert. Für Teile des zukünftigen Prognosezeitraums fehlen jedoch stündliche Temperaturwerte; nur dort verwendet EAI ersatzweise den aktuellen Messwert.`,
                    short_cycling_observed: `Bei mindestens fünf bestätigten Kompressorstarts liegt die mittlere Laufzeit unter zehn Minuten. Das kann auf häufiges Takten hinweisen.`,
                }[structured.code] || `${affected} kann derzeit nicht belastbar ausgewertet werden.`;
                const instruction = safeCustomerText(
                    structured.remediation?.instruction,
                    copy[1],
                );
                const title = structured.code === "flow_return_inverted" ? ({de: "Vorlauf und Rücklauf prüfen", en: "Check flow and return", pl: "Sprawdź zasilanie i powrót"})[EAI_ACTIVE_LOCALE] || "Check flow and return" : copy[0];
                return { id: `${category}-${index}`, category, title: `${affected}: ${title}`, impact, action: instruction };
            });
        });
        const plantIssues = computed(() => diagnosticIssues.value.filter((issue) => issue.category === "plant"));
        const diagnosticGroups = computed(() => {
            const availability = sensorAvailability.value;
            const setupState = setupComplete.value;
            const dataState = displayState(normalizeDataState(readiness.value.data?.status ?? diagnostics.value.sensor_quality));
            const modelState = displayState(readiness.value.model?.status ?? diagnostics.value.model_status);
            const hasAssignmentIssue = diagnosticIssues.value.some((issue) => issue.category === "assignment");
            const groups = [
                { id: "setup", eyebrow: "Einrichtung", title: setupState === true ? "Einrichtung vollständig" : setupState === false ? "Einrichtung unvollständig" : "Einrichtungsstatus nicht prüfbar", text: setupState === true ? "Alle erforderlichen Eingaben sind eingerichtet." : setupState === false ? "Mindestens eine erforderliche Eingabe fehlt noch." : "Der Provider hat keinen eindeutigen Einrichtungsstatus geliefert." },
                { id: "source", eyebrow: "Datenquellen", title: dataState, text: availability ? `${availability.available} von ${availability.configured} zugeordneten Messgrößen aktuell nutzbar. Verfügbarkeit und Aktualität der Messdaten – keine Anlagenbewertung.` : "Verfügbarkeit und Aktualität der Messdaten – keine Anlagenbewertung." },
                { id: "assignment", eyebrow: "Messgrößen-Zuordnung", title: hasAssignmentIssue ? "Zuordnungen prüfen" : "Keine Zuordnungskonflikte erkannt", text: hasAssignmentIssue ? "Prüfe die aufgeführten Hinweise zur Zuordnung der Messgrößen." : "Zulässige gemeinsame Sensoren werden passend zur Anlagenkonfiguration berücksichtigt." },
                { id: "model", eyebrow: "Modell", title: modelState, text: "Lernreife und Prognosegrundlage – getrennt vom technischen Anlagenzustand." },
                { id: "plant", eyebrow: "Betriebsbeobachtung", title: healthStatus.value.title, text: healthStatus.value.text },
            ];
            return groups.map((group) => ({ ...group, issues: diagnosticIssues.value.filter((issue) => issue.category === group.id) }));
        });
        const healthStatus = computed(() => {
            const plantReadiness = readiness.value.plant || {};
            const plantStatus = plantReadiness.status ?? diagnostics.value.plant_assessment?.status;
            const observedHours = Number(plantReadiness.observed_hours ?? diagnostics.value.plant_assessment?.observed_hours ?? 0);
            const requiredHours = Number(plantReadiness.required_hours ?? diagnostics.value.plant_assessment?.required_hours ?? 24);
            if (plantStatus === "learning") {
                return { title: ({de: "Betriebsbeobachtung läuft", en: "Operation observation in progress", pl: "Trwa obserwacja pracy"})[EAI_ACTIVE_LOCALE] || "Operation observation in progress", text: `${learningHoursText(observedHours, requiredHours)} ${({de: "Home Assistant muss weiterlaufen; zusätzliche Eingaben sind nicht erforderlich.", en: "Keep Home Assistant running; no additional input is required.", pl: "Home Assistant musi nadal działać; dodatkowe dane nie są wymagane."})[EAI_ACTIVE_LOCALE] || "Keep Home Assistant running; no additional input is required."}` };
            }
            if (plantStatus === "data_required") {
                const names = customerMissingInputs(readiness.value);
                return {
                    title: "Messdaten für Betriebsbeobachtung fehlen",
                    text: names.length
                        ? setupGapText(devOn.value, names)
                        : (devOn.value
                            ? "Prüfe die unter Datenquellen genannten Pflichtmessungen. Nach gültigen Messwerten beginnt die 24-stündige Betriebsbeobachtung automatisch."
                            : "Prüfe die Pflichtmessungen im Reiter Einrichtung. Nach gültigen Messwerten beginnt die 24-stündige Betriebsbeobachtung automatisch."),
                };
            }
            if (plantStatus === "operation_data_required") {
                return { title: "Taktbeobachtung wartet auf vergleichbare Zähler", text: "Bestätige in der EAI-Konfiguration für Laufzeit und Kompressorstarts denselben Zählerzeitraum. Nach mindestens fünf Starts kann EAI das Taktverhalten einordnen." };
            }
            if (plantStatus === "cycle_attention") {
                return { title: ({de: "Kurze Kompressortakte erkannt", en: "Short compressor cycles detected", pl: "Wykryto krótkie cykle sprężarki"})[EAI_ACTIVE_LOCALE] || "Short compressor cycles detected", text: cycleStatusText(plantStatus, plantReadiness.counter_scope ?? diagnostics.value.plant_assessment?.counter_scope) };
            }
            if (plantStatus === "cycle_observed") {
                return { title: ({de: "Taktverhalten beobachtet", en: "Compressor cycling observed", pl: "Zaobserwowano cykle sprężarki"})[EAI_ACTIVE_LOCALE] || "Compressor cycling observed", text: cycleStatusText(plantStatus, plantReadiness.counter_scope ?? diagnostics.value.plant_assessment?.counter_scope) };
            }
            if (plantStatus === "not_assessed") {
                return { title: "Taktbeobachtung nicht bereitgestellt", text: "Diese EAI-Vertragsversion liefert noch keine Taktbeobachtung. Dafür gibt es keine fehlende Kundeneingabe; die Anzeige wird mit einem Provider aktualisiert, der den aktuellen Vertrag unterstützt." };
            }
            const setupStatus = customerSetupStatus(setupComplete.value, devOn.value, readiness.value.missing_inputs);
            if (setupStatus) return setupStatus;
            return {
                title: "Taktbeobachtung noch nicht möglich",
                text: devOn.value
                    ? "Die konkrete fehlende Voraussetzung steht in dieser Diagnose. Die Auswertung startet automatisch, sobald sie erfüllt ist."
                    : "Die konkrete fehlende Voraussetzung steht im Reiter Einrichtung. Die Auswertung startet automatisch, sobald sie erfüllt ist.",
            };
        });
        const buildingStatus = computed(() => {
            const progress = Math.min(100, Math.max(0, Number(building.value.learning_progress_percent || 0)));
            const { rate, loss } = buildingThermalValues(building.value);
            const observed = finiteOrNull(building.value.learning_observed_hours);
            const required = finiteOrNull(building.value.learning_required_hours);
            const learningHours = observed != null && required != null
                ? ` · ${EAI_NUMBER_FORMAT.format(observed)} ${EAI_THERMAL_TEXT.of} ${EAI_NUMBER_FORMAT.format(required)} ${EAI_THERMAL_TEXT.observed}`
                : "";
            return {
                progress,
                title: `${EAI_THERMAL_TEXT.cooling}: ${rate != null ? format(rate, " K/h") : EAI_THERMAL_TEXT.unavailable}`,
                text: `${EAI_THERMAL_TEXT.loss}: ${loss != null ? format(loss, " kW") : EAI_THERMAL_TEXT.unavailable} · ${EAI_THERMAL_TEXT.progress}: ${window.SFMLI18n.formatNumber(progress, 0)} %${learningHours}.`,
            };
        });
        const thermalLossDisplay = computed(() => {
            const loss = thermalLoss.value;
            const intervals = Number(loss.passive_cooling_intervals || 0);
            const coefficient = Number(loss.standby_loss_coefficient_w_k);
            const daily = Number(loss.standby_loss_kwh_day);
            const forecastLoss = Number(loss.forecast_thermal_loss_kwh_24h);
            const enoughSamples = intervals >= 24;
            const hasPlausibilityValues = [coefficient, daily, forecastLoss].every(Number.isFinite);
            const plausible = hasPlausibilityValues
                && coefficient > 0 && coefficient <= 15
                && daily > 0 && daily <= 12
                && forecastLoss > 0 && forecastLoss <= 16;
            const available = loss.available === true && enoughSamples && plausible;
            const reasons = [];
            if (!enoughSamples) reasons.push(`erst ${intervals} von mindestens 24 geeigneten Abkühlintervallen`);
            else if (!hasPlausibilityValues) reasons.push("Plausibilitätsprüfung läuft");
            else if (!plausible) reasons.push("physikalische Plausibilitätsgrenze nicht bestanden");
            return {
                ...loss,
                configured: loss.configured !== false && Object.keys(loss).length > 0,
                available,
                circulationAvailable: available && isValue(loss.circulation_loss_kwh_day) && Number(loss.circulation_loss_kwh_day) >= 0,
                title: "Verlustmodell noch nicht freigegeben",
                reason: reasons.join(" · ") || "Die Datengrundlage wird noch geprüft.",
                explanation: available ? (loss.explanation || "Schätzung aus passiven Abkühlphasen.") : "Ungeprüfte Hochrechnungen werden nicht als Anlagenwert angezeigt.",
                qualityLabel: `${intervals} geeignete Intervalle · Modell ${available ? "plausibel" : "noch nicht belastbar"}`,
            };
        });
        const whyNow = computed(() => {
            const source = overview.value.why_now || operation.value.why_now || {};
            return { ...source, headline: safeCustomerText(source.headline, "Betrieb wird eingeordnet"), explanation: safeCustomerText(source.explanation, "Die aktuelle Datengrundlage wird geprüft."), evidence: safeTextList(source.evidence) };
        });
        const briefing = computed(() => {
            const source = overview.value.briefing || {};
            const actions = safeTextList(source.actions).map((item) => (
                !devOn.value && item === "Die priorisierten Diagnosehinweise prüfen"
                    ? "Offene Punkte im Reiter Einrichtung prüfen"
                    : item
            ));
            return { ...source, headline: safeCustomerText(source.headline, "Briefing wird vorbereitet"), summary: safeCustomerText(source.summary, "Noch keine belastbare Zusammenfassung verfügbar."), actions };
        });
        const optimization = computed(() => forecast.value.optimization || sections.energy?.optimization || {});
        const optimizationExplanation = computed(() => {
            const source = optimization.value.explanation || {};
            return { ...source, headline: safeCustomerText(source.headline, "Prognose wird eingeordnet"), summary: safeCustomerText(source.summary || optimization.value.recommendation, "Noch kein belastbares Zeitfenster erkannt."), evidence: safeTextList(source.evidence) };
        });
        const forecastUncertainty = computed(() => forecast.value.uncertainty || {});
        const finitePercent = (value) => {
            const number = Number(value);
            return Number.isFinite(number) ? Math.min(100, Math.max(0, number)) : null;
        };
        const selectedHourConfidence = computed(() => finitePercent(
            optimization.value.selected_hour_confidence_percent
            ?? optimizationExplanation.value.selected_hour_confidence_percent
        ));
        const horizonAverageConfidence = computed(() => finitePercent(
            optimization.value.horizon_average_confidence_percent
            ?? optimizationExplanation.value.horizon_average_confidence_percent
            ?? forecastUncertainty.value.horizon_average_confidence_percent
        ));
        const splitConfidence = computed(() => selectedHourConfidence.value != null || horizonAverageConfidence.value != null);
        const orbitConfidence = computed(() => {
            if (selectedHourConfidence.value != null) return selectedHourConfidence.value;
            if (splitConfidence.value) {
                return finitePercent(optimization.value.confidence_percent ?? optimizationExplanation.value.confidence_percent);
            }
            return finitePercent(forecastUncertainty.value.confidence_percent);
        });
        const windowConfidence = computed(() => (
            selectedHourConfidence.value != null
                ? selectedHourConfidence.value
                : optimizationExplanation.value.confidence_percent
        ));
        const confidenceOrigin = computed(() => optimization.value.confidence_origin || optimizationExplanation.value.confidence_origin || "");
        const coldStartHint = computed(() => (
            confidenceOrigin.value === "cold_start" ? "Lernphase – Vertrauen steigt mit Messdaten" : ""
        ));
        const confidenceOrbitStyle = computed(() => {
            const confidence = Math.min(100, Math.max(0, Number(orbitConfidence.value) || 0));
            return { background: `conic-gradient(var(--accent, #45c7bb) ${confidence}%, color-mix(in srgb, var(--accent, #45c7bb) 12%, var(--bg-elevated)) 0)` };
        });
        const modeLabel = computed(() => {
            if (sampleReason.value === "feature_off") return "Beispieldaten";
            if (sampleReason.value === "learning") return "Lernphase";
            return ({ mock: "Premium-Demo", onboarding: "Lernphase", live: "Live", degraded: "Eingeschränkt", unavailable: "Nicht verfügbar" }[status.data_mode] || status.data_mode);
        });
        const notice = computed(() => status.data_mode === "degraded" ? { title: "Datenquelle eingeschränkt", text: "Fehlende Werte werden nicht erfunden oder als Null dargestellt." } : null);
        const windowStart = computed(() => {
            const start = optimization.value.start ? new Date(optimization.value.start) : null;
            return start && Number.isFinite(start.getTime()) ? start : null;
        });
        const windowStatusProvisional = computed(() => (
            optimization.value.window_status === "provisional"
            || optimizationExplanation.value.window_status === "provisional"
        ));
        const windowProvisional = computed(() => windowStatusProvisional.value && windowStart.value != null);
        const windowLabel = computed(() => {
            const showTime = optimization.value.available === true || windowStatusProvisional.value;
            if (!showTime || !windowStart.value) return "Wird ermittelt";
            return windowStart.value.toLocaleTimeString(EAI_LOCALE, { hour: "2-digit", minute: "2-digit" });
        });
        const overviewMetrics = computed(() => [
            ["Aktuelle elektrische Leistung", overview.value.current_power_kw, " kW"],
            [EAI_ACTIVE_LOCALE === "en" ? "Electrical energy today" : "Elektrische Energie heute", overview.value.energy_today_kwh, " kWh"],
            ["Elektrischer Bedarf morgen", overview.value.expected_tomorrow_kwh, " kWh"],
            ["PV-Anteil Wärmepumpe", overview.value.pv_coverage_percent, " %"],
            ["Netzbezug Wärmepumpe erwartet", overview.value.expected_grid_import_kwh, " kWh"],
            ["Messdaten-Abdeckung", overview.value.data_quality_percent, " %"],
        ].map(([label, value, unit]) => ({ label, value: format(value, unit) })));
        const energyAudit = computed(() => {
            const energy = sections.energy || {};
            const assessment = assessEaiEnergyAllocation(energy);
            const error = assessment.complete ? Math.abs(assessment.calculatedBalanceError) : null;
            if (!assessment.complete) return { valid: false, title: "Prüfung noch nicht möglich", text: "Es liegen noch nicht alle Werte vor, um die Verteilung der PV-Prognose zu prüfen. Der Überschuss wird erst angezeigt, wenn die Prüfung möglich ist.", difference: "Prüfung ausstehend" };
            return {
                valid: assessment.valid,
                difference: `${format(error, " kWh Abweichung")}`,
                title: assessment.valid ? "Rechnung geht auf – PV-Prognose vollständig verteilt" : "Rechnung geht nicht auf",
                text: assessment.valid
                    ? "Die erwartete Solarenergie ist Stunde für Stunde vollständig auf Haus, Wärmepumpe, Speicher, Sicherheitsabschlag und Wallbox verteilt. Was übrig bleibt, wird voraussichtlich eingespeist. Strom aus dem Netz zählt hier nicht mit. Es ist nichts zu tun."
                    : "Die Summe der Anteile ergibt nicht die PV-Prognose, oder die Werte beziehen sich nicht auf denselben Zeitraum. Der Überschuss wird deshalb vorerst nicht angezeigt.",
            };
        });
        const allocationPeriod = computed(() => {
            const energy = sections.energy || {};
            if (!energy.forecast_period_start || !energy.forecast_interval_end) return "Zeitraum nicht bestätigt";
            const start = new Date(energy.forecast_period_start).toLocaleString(EAI_LOCALE, { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
            const end = new Date(energy.forecast_interval_end).toLocaleString(EAI_LOCALE, { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
            return `${start}–${end} Uhr`;
        });
        const pvWaterfall = computed(() => {
            const energy = sections.energy || {};
            return EAI_ALLOCATION.createAllocationViewModel(energy, {
                period: allocationPeriod.value,
                message: energyAudit.value.text,
            });
        });
        const energyItems = computed(() => {
            const energy = sections.energy || {};
            const providerResidual = energyAudit.value.valid ? energy.unallocated_or_export_kwh : null;
            const heatPumpGridImport = energy.heat_pump_grid_import_kwh
                ?? energy.expected_grid_import_kwh;
            const householdPower = liveEnergyFlow.household_kw ?? energy.household_power_kw ?? overview.value.household_power_kw;
            return [
                { label: "PV-Prognose", value: format(energy.pv_forecast_kwh, " kWh"), description: "Erwartete PV-Energie im ausgewiesenen Prognosezeitraum." },
                { label: "Haus-Grundlast", value: format(energy.household_base_load_kwh, " kWh"), description: "Prognostizierter Hausverbrauch ohne Wärmepumpe im selben Zeitraum." },
                { label: "Hausverbrauch aktuell", value: format(householdPower, " kW"), description: "Momentane elektrische Leistung des Hauses; kein fehlender Wert wird als null interpretiert." },
                { label: "Haus aus PV", value: format(liveEnergyFlow.solar_to_house_kw ?? energy.solar_to_house_power_kw, " kW"), description: "Momentaner, direkt durch PV gedeckter Hausverbrauch." },
                { label: "Haus aus Batterie", value: format(liveEnergyFlow.battery_to_house_kw ?? energy.battery_to_house_power_kw, " kW"), description: "Momentaner, durch die Batterie gedeckter Hausverbrauch." },
                { label: "Haus aus Netz", value: format(liveEnergyFlow.grid_to_house_kw ?? energy.grid_to_house_power_kw, " kW"), description: "Momentaner Netzanteil am Hausverbrauch." },
                { label: "Wärmepumpenbedarf", value: format(energy.heat_pump_kwh, " kWh"), description: "Prognostizierte elektrische Energie der Wärmepumpe." },
                { label: "PV direkt fürs Haus", value: format(energy.household_pv_kwh, " kWh"), description: "Zeitgleicher PV-Anteil am prognostizierten Hausverbrauch." },
                { label: "PV direkt für Wärmepumpe", value: format(energy.heat_pump_pv_kwh, " kWh"), description: "Zeitgleicher PV-Anteil am elektrischen Wärmepumpenbedarf." },
                { label: "Speicherreserve", value: format(energy.battery_pv_reserve_kwh, " kWh"), description: "Für den Batteriespeicher reservierte PV-Energie." },
                { label: "Rest-PV", value: format(providerResidual, " kWh"), description: energyAudit.value.valid ? "Nach Abzug aller Anteile übrig; wird voraussichtlich eingespeist. Keine Zusage für die Wallbox." : "Ausgeblendet, weil die Verteilung der PV-Prognose nicht aufgeht." },
                { label: "Konservativer Sicherheitsabschlag", value: format(energy.pv_calibration_reserve_kwh, " kWh"), description: "Nicht zusätzlich verplante PV-Energie aufgrund historischer Prognose- und Überschussabweichungen." },
                { label: "PV-Anteil Wärmepumpe", value: format(energy.pv_coverage_percent, " %"), description: "Anteil des elektrischen Wärmepumpenbedarfs, den PV voraussichtlich deckt." },
                { label: "Netzbezug Wärmepumpe", value: format(heatPumpGridImport, " kWh"), description: "Vom EAI-Provider für denselben Prognosezeitraum ausgewiesener Netzbezug." },
                { label: "Energiekontext-Abdeckung", value: format(energy.energy_context_quality_percent, " %"), description: "Abdeckung der benötigten STATS-Kontextdaten; keine Gesamtbewertung der Modellqualität." },
            ];
        });
        const shownElectricityPrice = computed(() => (
            status.is_demo === true ? electricityPrice.value : null
        ));
        const demoSliderActive = computed(() => {
            if (status.is_demo !== true) return false;
            const defaults = sections.overview?.calculator_defaults || {};
            const price = finiteOrNull(defaults.electricity_price_ct);
            const heat = finiteOrNull(defaults.annual_heat_demand_kwh);
            const share = finiteOrNull(defaults.heat_pump_pv_coverage_percent);
            return electricityPrice.value !== price
                || annualHeat.value !== heat
                || pvShare.value !== share;
        });
        const potential = computed(() => (
            status.is_demo === true
                ? advisorySavingsFromBackend(sections.overview?.advisory_savings)
                : advisoryMoney(
                    shownElectricityPrice.value,
                    feedInTariff.value,
                    annualHeat.value,
                    pvShare.value,
                    sections.efficiency?.cop,
                )
        ));
        const calculatorSource = computed(() => {
            if (status.is_demo === true) return "Demo: Strompreis, Einspeisevergütung und Stundenprofil sind eindeutig gekennzeichnete Mock-Tarifdaten.";
            return "Live: Jahresbeträge in Euro werden hier noch nicht berechnet; Stundenpreise siehe Zeitleiste.";
        });
        const setElectricityPrice = (event) => {
            if (status.is_demo !== true) return;
            electricityPrice.value = finiteOrNull(event?.target?.value);
        };
        const timeline = computed(() => {
            const hourPrices = timelineHourPrices(hourlyPrices.value);
            const finitePrices = hourPrices.filter((value) => value != null);
            const maxPrice = finitePrices.length ? Math.max(...finitePrices) : null;
            const minPrice = finitePrices.length ? Math.min(...finitePrices) : null;
            return Array.from({ length: 24 }, (_, hour) => {
                const morning = Math.max(0, 1 - Math.abs(hour - 6) / 4);
                const evening = Math.max(0, 1 - Math.abs(hour - 19) / 5);
                const solar = Math.max(0, Math.sin((hour - 6) * Math.PI / 12));
                const before = 24 + Math.max(morning, evening) * 66;
                const reduction = Number(potential.value.gridReduction);
                const shiftStrength = Number.isFinite(reduction) ? Math.min(1, reduction / 900) : 0;
                const price = hourPrices[hour];
                const priceAdvantage = price != null && maxPrice != null && minPrice != null && maxPrice > minPrice
                    ? (maxPrice - price) / (maxPrice - minPrice)
                    : 0;
                const advisedWindow = Math.max(solar, priceAdvantage * 0.8);
                const after = Math.max(14, before * (1 - shiftStrength * 0.3) + advisedWindow * shiftStrength * 45);
                const priceHeight = price != null && maxPrice != null && maxPrice !== 0
                    ? Math.max(0, Math.round(price / maxPrice * 100))
                    : 0;
                return {
                    hour,
                    before: Math.round(before),
                    after: Math.round(after),
                    pv: Math.round(solar * pvShare.value),
                    price,
                    priceHeight,
                    cheap: hourlyCheap.value[hour] === true,
                };
            });
        });
        const timelinePointLabel = (point) => `${point.hour}:00 Uhr, Strompreis ${point.price == null ? "nicht verfügbar" : `${window.SFMLI18n.formatNumber(point.price, 1)} Cent pro Kilowattstunde`}, PV-Potenzial ${point.pv} Prozent, heutiges Lastprofil ${point.before} Prozent, beratenes Lastprofil ${point.after} Prozent${point.cheap ? ", günstige Stunde" : ""}`;
        let savingsAnimation = null;
        watch(() => potential.value.savings, (target, previous = 0) => {
            if (target == null || !Number.isFinite(Number(target))) {
                if (savingsAnimation !== null) cancelAnimationFrame(savingsAnimation);
                savingsAnimation = null;
                animatedSavings.value = 0;
                return;
            }
            if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) { animatedSavings.value = target; return; }
            if (savingsAnimation !== null) cancelAnimationFrame(savingsAnimation);
            const start = Number(animatedSavings.value || previous);
            const started = performance.now();
            const tick = (time) => {
                const progress = Math.min(1, (time - started) / 420);
                animatedSavings.value = Math.round(start + (target - start) * (1 - Math.pow(1 - progress, 3)));
                if (progress < 1) savingsAnimation = requestAnimationFrame(tick);
            };
            savingsAnimation = requestAnimationFrame(tick);
        }, { immediate: true });
        const thermalText = EAI_THERMAL_TEXT;
        const thermalValue = (value) => finiteOrNull(value) == null ? thermalText.unavailable : EAI_NUMBER_FORMAT.format(Number(value));
        const thermalColumns = [["space_heating_demand_kw", "demand"], ["dhw_thermal_kw", "dhw"], ["heat_pump_available_kw", "capacity"], ["heat_pump_allocated_kw", "allocated"], ["auxiliary_heat_allocated_kw", "auxiliary"], ["shortfall_before_aux_kw", "before"], ["shortfall_after_aux_kw", "after"]].map(([key, label]) => ({ key, label: thermalText[label] }));
        const labels = {
            operation: {
                current_power_kw: ["Aktuelle elektrische Leistung", " kW", "Momentane Leistungsaufnahme der Wärmepumpe."],
                current_mode: ["Betriebszustand", "", "Aktueller, übersetzter Zustand der Wärmepumpe.", true],
                runtime_hours: ["Gesamtlaufzeit", " h", "Kumulierter Betriebsstundenzähler."],
                runtime_heating_hours: ["Laufzeit Heizung", " h", "Davon für Raumheizung."],
                runtime_dhw_hours: ["Laufzeit Warmwasser", " h", "Davon für Warmwasserbereitung."],
                starts: ["Kompressorstarts", "", "Kumulierter Startzähler des Kompressors."],
                average_cycle_minutes: ["Durchschnittliche Laufzeit je Start", "", "Mittlere Kompressorlaufzeit pro Start."],
                sensor_coverage_percent: ["Datenabdeckung", " %", "Anteil verfügbarer Betriebsdaten."],
            },
            efficiency: {
                electric_kwh: [EAI_ACTIVE_LOCALE === "en" ? "Electrical energy today" : "Elektrische Energie heute", " kWh", "Heute gemessener Stromverbrauch der Wärmepumpe."],
                thermal_kwh: ["Thermische Energie heute", " kWh", "Heute abgegebene oder aus validen Messwerten berechnete Wärme."],
                daily_work_factor: ["Arbeitszahl heute", "", "Thermische Energie geteilt durch elektrische Energie desselben Tages."],
                reported_jaz: ["Jahresarbeitszahl", "", "Vom zugeordneten Sensor gelieferte langfristige Arbeitszahl."],
                cop: ["Momentaner COP", "", "Nur aus zeitgleichen elektrischen und thermischen Leistungswerten."],
                electric_power_kw: ["Elektrische Leistung", " kW", "Momentane elektrische Aufnahmeleistung."],
                thermal_power_kw: ["Thermische Leistung", " kW", "Momentane Wärmeleistung aus synchronen Messgrößen."],
                flow_c: ["Vorlauftemperatur", " °C", "Für die hydraulische Wärmeleistung verwendete Vorlauftemperatur."],
                return_c: ["Rücklauftemperatur", " °C", "Für die hydraulische Wärmeleistung verwendete Rücklauftemperatur."],
                volume_flow_l_min: ["Volumenstrom", " l/min", "Aktueller Volumenstrom des Heizkreises."],
            },
            building: {
                indoor_c: ["Innentemperatur", " °C", "Aktuell gemessene Innenraumtemperatur."],
                outdoor_c: ["Außentemperatur", " °C", "Aktuelle Außentemperatur der verwendeten Datenquelle."],
                comfort_delta_c: ["Abweichung vom Komfortziel", " K", "Differenz zwischen Innenraumtemperatur und Komfortziel."],
                cooling_rate_k_per_h: [EAI_THERMAL_TEXT.cooling, " K/h", EAI_THERMAL_TEXT.coolingDescription],
                heat_loss_kw: ["Geschätzter Gebäude-Wärmeverlust am aktuellen Temperaturpunkt", " kW", "Aus stabilen Heizphasen abgeleitete Schätzung über den Wärmeverlustkoeffizienten; kein geeichter Wärmemesswert."],
                learning_progress_percent: ["Fortschritt Gebäudemodell", " %", "Reife des Gebäudemodells, nicht die Messdatenqualität."],
            },
            diagnostics: {
                health_score: ["Anlagenzustand", " / 100", "Nur bei ausreichender Datenbasis belastbar."],
                sensor_quality: ["Qualität der Sensordaten", "", "Plausibilität und Aktualität der Messwerte.", true],
                data_gaps: ["Erkannte Datenlücken", "", "Fehlende oder veraltete Eingangsgrößen."],
                forecast_quality: ["Qualität der Prognose", "", "Reife und Belastbarkeit der Vorhersage.", true],
                model_status: ["Modellstatus", "", "Aktueller Lern- oder Betriebszustand des Modells.", true],
                drift: ["Modellabweichung", "", "Zeigt, ob sich das Anlagenverhalten gegenüber dem gelernten Muster verändert.", true],
            },
        };
        const detailItems = computed(() => Object.entries(labels[activeTab.value] || {}).map(([key, [label, unit, description, isState]]) => {
            const range = dailyRangeText(current.value, key, unit);
            const missingReason = !isState ? metricReason(key) : null;
            const scope = key === "starts" ? current.value.starts_scope
                : ["runtime_hours", "runtime_heating_hours", "runtime_dhw_hours"].includes(key) ? current.value.runtime_scope
                    : null;
            const scopedLabel = key === "starts" && scope === "daily" ? "Kompressorstarts heute"
                : key === "runtime_hours" ? scope === "daily" ? "Laufzeit heute"
                    : scope === "lifetime" ? "Gesamtlaufzeit"
                        : "Kompressorlaufzeit"
                    : key === "runtime_heating_hours" && scope === "daily" ? "Laufzeit Heizung heute"
                    : key === "runtime_dhw_hours" && scope === "daily" ? "Laufzeit Warmwasser heute"
                    : label;
            const scopedDescription = key === "starts"
                ? scope === "daily" ? "Seit Tagesbeginn gezählte Kompressorstarts."
                    : scope === "lifetime" ? "Kumulierter Startzähler seit Inbetriebnahme."
                        : "Zeitraum des Startzählers noch nicht bestätigt."
                : ["runtime_hours", "runtime_heating_hours", "runtime_dhw_hours"].includes(key)
                    ? scope === "daily" ? "Kompressorlaufzeit seit Tagesbeginn."
                        : scope === "lifetime" ? "Kumulierter Betriebsstundenzähler seit Inbetriebnahme."
                            : "Zeitraum des Laufzeitzählers noch nicht bestätigt."
                    : key === "average_cycle_minutes" ? cyclePeriodText(current.value.runtime_scope === current.value.starts_scope ? current.value.runtime_scope : null) : description;
            return {
                label: scopedLabel,
                value: range ?? (key === "average_cycle_minutes"
                    ? (missingReason ? "Noch nicht verfügbar" : (cycleDurationText(current.value.average_cycle_minutes_unrounded) ?? formatDurationMinutes(current.value[key])))
                    : isState ? displayState(current.value[key]) : key === "cooling_rate_k_per_h" && (finiteOrNull(current.value[key]) == null || Number(current.value[key]) < 0) ? EAI_THERMAL_TEXT.unavailable : format(current.value[key], unit)),
                description: range ? ({ en: "Range from the meter readings immediately before and after midnight.", pl: "Zakres z odczytów licznika tuż przed północą i po niej." }[EAI_ACTIVE_LOCALE] || "Spanne aus den Zählerständen kurz vor und nach Mitternacht.") : missingReason
                    || (key === "sensor_coverage_percent" && sensorAvailability.value
                        ? `${sensorAvailability.value.available} von ${sensorAvailability.value.configured} zugeordneten Messgrößen aktuell nutzbar.`
                        : scopedDescription),
            };
        }));
        const setupPayload = computed(() => sections.setup || {});
        const setupLink = computed(() => setupPayload.value.integration_path || "/config/integrations/integration/solar_forecast_eai");
        const setupMenu = computed(() => setupPayload.value.menu_name || "Sensoren");
        const setupGroups = computed(() => ["Pflicht", "Standard", "Erweitert"].map((tier) => ({
            tier,
            sensors: (setupPayload.value.sensors || []).filter((sensor) => sensor.tier === tier),
        })).filter((group) => group.sensors.length));
        const setupStatusLabel = (statusName) => ({ ok: "in Ordnung", missing: "fehlt", unavailable: "nicht verfügbar", wrong_unit: "falsche Einheit" })[statusName] || statusName;
        const setupChipClass = (statusName) => ({ ok: "", missing: "neutral", unavailable: "unavailable", wrong_unit: "degraded" })[statusName] || "neutral";
        const locked = computed(() => current.value.locked === true);
        const powerHeight = (value) => `${Math.min(100, Math.max(2, Number(value || 0) * 26))}%`;
        const bandStyle = (point) => ({ bottom: powerHeight(point.lower_kw), height: `${Math.max(2, (point.upper_kw - point.lower_kw) * 26)}%` });
        const forecastPointTitle = (point) => {
            const time = new Date(point.timestamp).toLocaleString(EAI_LOCALE, { weekday: "short", hour: "2-digit", minute: "2-digit" });
            return `${time} · ${format(point.forecast_kw, " kW")} · Band ${format(point.lower_kw, "")}–${format(point.upper_kw, " kW")} · ± ${format(point.uncertainty_percent, " %")}`;
        };
        onMounted(() => {
            load();
            startRefresh();
            document.addEventListener("visibilitychange", handleVisibilityChange);
        });
        onUnmounted(() => {
            stopRefresh();
            document.removeEventListener("visibilitychange", handleVisibilityChange);
        });
        const hT = (k, p) => (window.SFMLI18n?.t?.("hubbleSay." + k, p)) || k;
        const hubbleSay = Vue.computed(() => {
            const parts = [whyNow.value.explanation];
            if (briefing.value.actions?.length) parts.push(hT("eai.next", { action: briefing.value.actions[0] }));
            const live = status.data_mode === "live";
            return { tone: live ? "ok" : (status.data_mode === "degraded" ? "normal" : "demo"), headline: hT("eai.head", { headline: whyNow.value.headline }), detail: parts.filter(Boolean).join(" ") };
        });
        return { ac, acDemo, acError, acText, acSignals, acTotals, acSuggestion, acReason, hubbleSay, EAI_LOCALE, thermalText, thermalColumns, thermalValue, tabs, devOn, activeTab, selectTab, handleTabKeydown, loading, error, status, sampleReason, current, operation, forecast, diagnostics, building, diagnosticGroups, thermalLossDisplay, whyNow, briefing, optimization, optimizationExplanation, forecastUncertainty, confidenceOrbitStyle, orbitConfidence, splitConfidence, horizonAverageConfidence, windowConfidence, coldStartHint, windowProvisional, modeLabel, capabilityLabel, dataStatus, notice, windowLabel, healthStatus, buildingStatus, overviewMetrics, detailItems, energyItems, energyAudit, pvWaterfall, locked, entitlementLabel, electricityPrice, shownElectricityPrice, setElectricityPrice, ctText, ctNumber, euroText, pvShare, annualHeat, animatedSavings, feedInTariff, tariffMode, tariffSourceLabel, potential, demoSliderActive, calculatorSource, timeline, timelinePointLabel, format, formatDurationMinutes, powerHeight, bandStyle, forecastPointTitle, setupGroups, setupLink, setupMenu, setupStatusLabel, setupChipClass };
    },
};


function containsTechnicalId(value) {
    return /(?:^|[^a-z0-9])(?:sensor|binary_sensor|switch|climate|number|input_number)\.[a-z0-9_]+|\b[a-z0-9]+_entity\b/i.test(String(value || ""));
}

function normalizeDataState(value) {
    if (value == null || value === "") return null;
    const state = String(value).toLowerCase();
    if (state === "good" || state === "ready") return "ready";
    if (state === "attention" || state === "critical" || state === "degraded") return "degraded";
    if (state === "unavailable") return "unavailable";
    return state;
}

function readinessPayload(section) {
    if (!section || typeof section !== "object" || section.locked === true) return null;
    const readiness = section.readiness;
    if (!readiness || typeof readiness !== "object" || readiness.locked === true) return null;
    if (!readiness.setup && !readiness.data && !readiness.model && !readiness.plant) return null;
    return readiness;
}

function resolveCustomerReadiness(overview, diagnostics) {
    return readinessPayload(overview) || readinessPayload(diagnostics) || {};
}

function resolveSetupComplete(overview, diagnostics) {
    const readiness = resolveCustomerReadiness(overview, diagnostics);
    if (typeof readiness.setup?.complete === "boolean") return readiness.setup.complete;
    if (overview && typeof overview.setup_complete === "boolean") return overview.setup_complete;
    if (diagnostics && diagnostics.locked === true) return null;
    if (diagnostics && typeof diagnostics.setup_complete === "boolean") return diagnostics.setup_complete;
    return null;
}

function customerMissingInputs(readiness) {
    const values = Array.isArray(readiness?.missing_inputs) ? readiness.missing_inputs : [];
    return values.filter((value) => value && !containsTechnicalId(value)).map(String);
}

function setupGapText(devOn, missingInputs) {
    const names = customerMissingInputs({ missing_inputs: missingInputs });
    if (names.length) return `Es fehlt noch: ${names.join(", ")}. Ordne das im Reiter Einrichtung zu.`;
    return devOn
        ? "Details stehen in der Diagnose."
        : "Den Einrichtungsstand prüfst du im Reiter Einrichtung.";
}

function customerDataStatus({ sampleReason, dataMode, readiness, sensorQuality, devOn }) {
    if (sampleReason === "feature_off") return { title: "Datenstatus: Beispieldaten", text: "Die Wärmepumpe ist in EAI noch nicht eingerichtet." };
    if (sampleReason === "learning") return { title: "Datenstatus: Lernphase", text: "Noch keine Historie – die Werte sind Beispiele." };
    if (sampleReason === "no_license") return { title: "Datenstatus: Premium-Demo", text: "Alle Werte dieser Ansicht sind gekennzeichnete Beispieldaten." };
    const dataReadiness = readiness?.data || {};
    const dataState = normalizeDataState(dataReadiness.status ?? sensorQuality);
    if (dataReadiness.ready === true || dataState === "ready") {
        return { title: "Datenstatus: bereit", text: "Messwerte, Prognosen und Modellergebnisse werden in ihren Beschreibungen getrennt ausgewiesen." };
    }
    if (dataState === "degraded") {
        return { title: "Datenstatus: eingeschränkt", text: "Mindestens eine zugeordnete Messgröße ist nicht aktuell oder nicht ausreichend belastbar; abhängige Werte werden zurückgehalten." };
    }
    if (dataState === "unavailable") {
        const names = customerMissingInputs(readiness);
        return {
            title: "Datenstatus: nicht verfügbar",
            text: names.length
                ? setupGapText(devOn, names)
                : (devOn
                    ? "Die erforderliche Datengrundlage ist noch nicht vollständig nutzbar. Details stehen in der Diagnose."
                    : "Die erforderliche Datengrundlage ist noch nicht vollständig nutzbar. Offene Punkte stehen im Reiter Einrichtung."),
        };
    }
    if (dataMode === "degraded") {
        return { title: "Datenstatus: eingeschränkt", text: "Messwerte, Prognosen und Modellergebnisse werden nur angezeigt, wenn ihre Grundlage belastbar ist." };
    }
    return {
        title: "Datenstatus: nicht prüfbar",
        text: devOn
            ? "Der Provider liefert keinen eindeutigen Datenstatus. Details stehen in der Diagnose."
            : "Der Provider liefert keinen eindeutigen Datenstatus. Den Einrichtungsstand prüfst du im Reiter Einrichtung.",
    };
}

function customerSetupStatus(setupComplete, devOn, missingInputs) {
    if (setupComplete === false) {
        const names = customerMissingInputs({ missing_inputs: missingInputs });
        return {
            title: "Einrichtung noch unvollständig",
            text: names.length
                ? `Es fehlt noch: ${names.join(", ")}. Das ist kein nachgewiesener Defekt der Wärmepumpe. Ordne das im Reiter Einrichtung zu.`
                : "Mindestens eine erforderliche Eingabe fehlt noch. Das ist kein nachgewiesener Defekt der Wärmepumpe. Ordne sie im Reiter Einrichtung zu.",
        };
    }
    if (setupComplete !== true) {
        return {
            title: "Einrichtungsstatus nicht prüfbar",
            text: devOn
                ? "Der Provider hat keinen eindeutigen Einrichtungsstatus geliefert. Details stehen in der Diagnose."
                : "Der Provider hat keinen eindeutigen Einrichtungsstatus geliefert. Den Stand prüfst du im Reiter Einrichtung.",
        };
    }
    return null;
}

if (typeof window !== "undefined") window.ModernEAIPage = ModernEAIPage;
if (typeof module !== "undefined") {
    module.exports = {
        diagnosticCategory, cyclePeriodText, learningHoursText, cycleDurationText, cycleStatusText,
        assessEaiEnergyAllocation,
        normalizeDataState,
        resolveCustomerReadiness,
        resolveSetupComplete,
        customerDataStatus,
        customerSetupStatus,
        finiteOrNull,
        buildingThermalValues,
        dailyRangeText,
        ctNumber,
        ctText,
        euroText,
        timelineHourPrices,
        hourlySlotsFromPriceHours,
        feedInTariffFromStatus,
        liveAdvisoryMoney,
        advisoryMoney,
        advisorySavingsFromBackend,
    };
}
