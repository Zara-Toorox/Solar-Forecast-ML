// Solar Analytics Page — SFML Stats V17
// (C) 2026 Zara-Toorox

const SolarPage = ((Vue) => {
const { ref, reactive, computed, onMounted, onUnmounted, watch, nextTick } = Vue;

function getThemeColor(varName, fallback) {
    try {
        const val = getComputedStyle(document.documentElement).getPropertyValue(varName).trim();
        return val || fallback;
    } catch (e) {
        return fallback;
    }
}

// Filled in setup() once the active locale is resolved. Keep a fallback for
// helpers that may run before setup.
let MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function forecastBandColor(errorPercent) {
    if (errorPercent == null || Number.isNaN(errorPercent)) return '#8b949e';
    const error = Math.abs(errorPercent);
    if (error <= 15) return (window.sfmlThemeColor?.("--success") || "#22c55e");
    if (error <= 25) return (window.sfmlThemeColor?.("--solar") || "#eab308");
    if (error <= 35) return (window.sfmlThemeColor?.("--house") || "#f97316");
    return (window.sfmlThemeColor?.("--danger") || "#ef4444");
}

function forecastBandBackground(errorPercent) {
    if (errorPercent == null || Number.isNaN(errorPercent)) return 'rgba(139,148,158,0.15)';
    const error = Math.abs(errorPercent);
    if (error <= 15) return (window.sfmlThemeColor?.("--success", 0.2) || 'rgba(34,197,94,0.2)');
    if (error <= 25) return (window.sfmlThemeColor?.("--solar", 0.2) || 'rgba(234,179,8,0.2)');
    if (error <= 35) return (window.sfmlThemeColor?.("--house", 0.2) || 'rgba(249,115,22,0.2)');
    return (window.sfmlThemeColor?.("--danger", 0.2) || 'rgba(239,68,68,0.2)');
}

function forecastBandColorFromAccuracy(accuracyPercent) {
    if (accuracyPercent == null || Number.isNaN(accuracyPercent)) return '#8b949e';
    return forecastBandColor(100 - accuracyPercent);
}

function forecastBandBackgroundFromAccuracy(accuracyPercent) {
    if (accuracyPercent == null || Number.isNaN(accuracyPercent)) return 'rgba(139,148,158,0.15)';
    return forecastBandBackground(100 - accuracyPercent);
}

function panelGroupSortKey(name) {
    const label = String(name || '').trim();
    const match = label.match(/^gruppe\s+(\d+)$/i);
    if (match) return [0, parseInt(match[1], 10), label.toLowerCase()];
    return [1, Number.MAX_SAFE_INTEGER, label.toLowerCase()];
}

const _SolarPage = {
    props: ['liveData', 'config'],
    template: `
        <div class="page page-solar">
            <div class="section-header">
                <h2 class="section-title">{{ $t('solar.title') }}</h2>
            </div>

            <!-- ========== KARTE 1: MONATLICHER SOLARERTRAG ========== -->
            <div class="chart-card" style="margin-bottom: var(--space-lg);">
                <!-- Datengrundlage Info -->
                <div v-if="dataCoverage" class="data-coverage-bar">
                    {{ $t('solar.dataCoverage', {
                        days: dataCoverage.totalDays,
                        first: dataCoverage.firstDate,
                        last: dataCoverage.lastDate,
                        measured: dataCoverage.measuredMonths,
                        estimated: dataCoverage.estimatedMonths
                    }) }}
                </div>

                <div class="chart-header" style="margin-bottom: var(--space-md);">
                    <span class="chart-title">☀ {{ $t('solar.monthlyYield') }}</span>
                </div>
                <div class="origin-chip-row" v-if="solarOriginChips.length">
                    <span v-for="chip in solarOriginChips" :key="chip.key" class="origin-chip" :title="chip.title">{{ chip.label }}</span>
                </div>

                <p v-if="blocks.annual && blocks.annual !== 'ready'" role="status" :class="{ 'error-state': blocks.annual === 'error' }">
                    {{ $t('solar.yearOverview.title') }} · {{ blocks.annual === 'loading' ? $t('common.loading') : $t('common.blockLoadFailed') }}
                </p>
                <!-- 4 KPI Cards -->
                <div v-if="blocks.annual === 'ready'" class="annual-kpi-grid">
                    <div class="annual-kpi" style="--kpi-accent: var(--solar);" :title="$t('solar.kpi.measuredYieldHint')">
                        <div class="annual-kpi-value" style="color: var(--solar);">
                            {{ annualKpis.totalKwh }} kWh
                        </div>
                        <div class="annual-kpi-label">{{ $t('solar.kpi.measuredYield') }}</div>
                    </div>
                    <div class="annual-kpi" style="--kpi-accent: var(--accent); background: color-mix(in srgb, var(--accent, rgb(0, 212, 255)) 8%, transparent);">
                        <div class="annual-kpi-value" style="color: var(--text-primary); font-size: 1.3rem;">
                            {{ annualKpis.bestMonth }}
                        </div>
                        <div class="annual-kpi-label">{{ $t('solar.kpi.strongestForecastMonth') }}</div>
                    </div>
                    <div class="annual-kpi" style="--kpi-accent: var(--price-cheap);" :title="$t('solar.kpi.last12MonthsHint')">
                        <div class="annual-kpi-value" style="color: var(--price-cheap);">
                            {{ annualKpis.windowYield }}
                        </div>
                        <div class="annual-kpi-label">{{ $t('solar.kpi.last12Months', { range: annualKpis.range }) }}</div>
                        <div v-if="annualKpis.windowCoverage" class="annual-kpi-coverage">{{ annualKpis.windowCoverage }}</div>
                    </div>
                    <div class="annual-kpi" style="--kpi-accent: var(--chart-series-ai, #a855f7);">
                        <div class="annual-kpi-value" style="color: var(--chart-series-ai, #a855f7);">
                            {{ annualKpis.avgMonth }}
                        </div>
                        <div class="annual-kpi-label">{{ $t('solar.kpi.avgMeasuredMonth') }}</div>
                    </div>
                </div>

                <!-- Monthly Bar Chart -->
                <p v-if="blocks.summary && blocks.summary !== 'ready'" role="status" :class="{ 'error-state': blocks.summary === 'error' }">
                    {{ $t('solar.monthlyYield') }} · {{ blocks.summary === 'loading' ? $t('common.loading') : $t('common.blockLoadFailed') }}
                </p>
                <div v-show="blocks.summary === 'ready'" ref="monthlyChartEl" class="monthly-chart-target" style="height: 320px; width: 100%; margin-top: var(--space-md);"></div>
            </div>

            <!-- ========== KARTE 2: PRODUKTIONS-HEATMAP ========== -->
            <div class="chart-card" style="margin-bottom: var(--space-lg);">
                <div class="chart-header">
                    <span class="chart-title">🔥 {{ $t('solar.productionHeatmap') }}</span>
                </div>
                <p v-if="blocks.solar && blocks.solar !== 'ready'" role="status" :class="{ 'error-state': blocks.solar === 'error' }">
                    {{ $t('solar.productionHeatmap') }} · {{ blocks.solar === 'loading' ? $t('common.loading') : $t('common.blockLoadFailed') }}
                </p>
                <div v-show="blocks.solar === 'ready'" class="heatmap-chart-target" style="height: 320px; width: 100%;"></div>
            </div>

            <!-- ========== KARTE 2b: PROGNOSE-VERGLEICH ========== -->
            <p v-if="!devOn && publicShadowKwh != null" class="public-result-line">{{ publicShadowSentence }}</p>
            <section class="chart-card comparison-card" style="margin-bottom: var(--space-lg);" :aria-busy="blocks.comparison === 'loading'">
                <header class="chart-header comparison-head">
                    <div class="comparison-heading">
                        <h3 class="chart-title">{{ $t('solar.forecastComparison.title') }}</h3>
                        <p class="chart-subtitle">{{ $t('solar.forecastComparison.subtitle') }}</p>
                    </div>
                    <div class="comparison-controls">
                        <div class="comparison-toggle" role="tablist" :aria-label="$t('solar.forecastComparison.periodLabel')">
                            <button v-for="option in comparisonPeriods" :key="option" type="button" role="tab"
                                class="period-btn" :class="{ active: comparisonDays === option }"
                                :aria-selected="comparisonDays === option" @click="setComparisonDays(option)">
                                {{ $t('solar.forecastComparison.days', { n: option }) }}
                            </button>
                        </div>
                        <div class="comparison-toggle" role="tablist" :aria-label="$t('solar.forecastComparison.viewLabel')">
                            <button v-for="option in ['trend', 'quality']" :key="option" type="button" role="tab"
                                class="period-btn" :class="{ active: comparisonView === option }"
                                :aria-selected="comparisonView === option" @click="setComparisonView(option)">
                                {{ $t('solar.forecastComparison.view.' + option) }}
                            </button>
                        </div>
                    </div>
                </header>
                <p v-if="blocks.comparison === 'loading' && !forecastComparisonData" class="loading-state" role="status">{{ $t('common.loading') }}</p>
                <p v-else-if="blocks.comparison === 'error'" class="error-state" role="status">{{ $t('common.blockLoadFailed') }}</p>
                <template v-if="forecastComparisonData && blocks.comparison !== 'error'">
                    <div class="kpi-grid comparison-kpis">
                        <div v-for="tile in comparisonTiles" :key="tile.key" class="kpi-card comparison-kpi">
                            <span class="kpi-label">
                                <span class="comparison-swatch" :style="{ background: tile.color }" aria-hidden="true"></span>
                                {{ tile.name }}
                                <span v-if="tile.best" class="chip comparison-best">{{ $t('solar.forecastComparison.best') }}</span>
                            </span>
                            <strong class="kpi-value">{{ tile.accuracy }}<small v-if="tile.accuracy !== '–'"> %</small></strong>
                            <span class="chart-subtitle">{{ tile.detail }}</span>
                        </div>
                    </div>
                    <p class="comparison-verdict" role="status">{{ comparisonVerdict }}</p>
                </template>
                <div v-show="forecastComparisonData && blocks.comparison !== 'error'" ref="comparisonChartEl" class="comparison-chart-target" style="height: 320px; width: 100%;"></div>
                <p v-if="forecastComparisonData && blocks.comparison !== 'error'" class="chart-subtitle comparison-method">{{ comparisonMethod }}</p>
            </section>


            <p v-if="blocks.shadow && blocks.shadow !== 'ready'" role="status" :class="{ 'error-state': blocks.shadow === 'error' }">
                {{ $t('solar.shadowAnalysis') }} · {{ blocks.shadow === 'loading' ? $t('common.loading') : $t('common.blockLoadFailed') }}
            </p>
            <!-- ========== KARTE 3: SCHATTEN-ANALYSE ========== -->
            <div class="chart-card" style="margin-bottom: var(--space-lg);" v-if="devOn && shadowStats">
                <div class="chart-header" style="margin-bottom: var(--space-md);">
                    <span class="chart-title">🌑 {{ $t('solar.shadowAnalysis') }}</span>
                </div>

                <!-- Shadow KPIs -->
                <div class="annual-kpi-grid" style="margin-bottom: var(--space-lg);">
                    <div class="annual-kpi" style="--kpi-accent: var(--danger, #ef4444);">
                        <div class="annual-kpi-value" style="color: var(--danger, #ef4444);">{{ shadowStats.totalLoss }} kWh</div>
                        <div class="annual-kpi-label">{{ $t('solar.shadow.lossKwh') }}</div>
                    </div>
                    <div class="annual-kpi" style="--kpi-accent: var(--solar, #f59e0b);">
                        <div class="annual-kpi-value" style="color: var(--solar, #f59e0b);">{{ shadowStats.hours }} h</div>
                        <div class="annual-kpi-label">{{ $t('solar.shadow.hours') }}</div>
                    </div>
                    <div class="annual-kpi" style="--kpi-accent: #8b949e;">
                        <div class="annual-kpi-value" style="color: #8b949e;">{{ shadowStats.efficiency != null ? shadowStats.efficiency + '%' : '--' }}</div>
                        <div class="annual-kpi-label">{{ $t('solar.shadow.avgEfficiency') }}</div>
                    </div>
                    <div class="annual-kpi" style="--kpi-accent: var(--accent, #06b6d4);">
                        <div class="annual-kpi-value" style="color: var(--accent, #06b6d4);">{{ shadowStats.daysAnalyzed }}</div>
                        <div class="annual-kpi-label">{{ $t('solar.shadow.daysAnalyzed') }}</div>
                    </div>
                </div>

                <!-- Shadow Charts: Causes Donut + Daily Loss -->
                <div style="display: grid; grid-template-columns: 1fr 2fr; gap: var(--space-lg);" class="shadow-charts-row">
                    <div>
                        <div style="font-size: 0.85rem; color: var(--text-secondary); margin-bottom: var(--space-sm);">{{ $t('solar.shadow.causes') }}</div>
                        <div class="shadow-causes-target" style="height: 250px; width: 100%;"></div>
                    </div>
                    <div>
                        <div style="font-size: 0.85rem; color: var(--text-secondary); margin-bottom: var(--space-sm);">{{ $t('solar.shadow.dailyLoss') }}</div>
                        <div class="shadow-loss-target" style="height: 250px; width: 100%;"></div>
                    </div>
                </div>
            </div>

            <!-- ========== KARTE 3b: SCHATTEN-FINGERPRINT (Monat × Stunde) ========== -->
            <div class="chart-card" style="margin-bottom: var(--space-lg);" v-if="devOn && shadowFingerprint.loaded">
                <div class="chart-header fingerprint-header" style="margin-bottom: var(--space-md);">
                    <div class="fingerprint-header-copy">
                        <div class="fingerprint-title-row">
                            <span class="chart-title">🌓 {{ $t('solar.fingerprint.title') }}</span>
                            <span class="fingerprint-scope-badge">{{ shadowFingerprintGroupLabel(shadowFingerprint.displayedGroup) }}</span>
                        </div>
                        <span class="fingerprint-subtitle">{{ $t('solar.fingerprint.subtitle', {
                            currentSamples: shadowFingerprint.summary.current_window_samples || shadowFingerprint.summary.evaluated_samples || 0,
                            historySamples: shadowFingerprint.summary.seasonal_evaluated_samples || 0
                        }) }}</span>
                    </div>
                    <label class="fingerprint-group-control" v-if="shadowFingerprint.availableGroups.length > 1">
                        <span>{{ $t('solar.fingerprint.analysisScope') }}</span>
                        <select :value="shadowFingerprint.selectedGroup"
                                :disabled="shadowFingerprint.loading"
                                :aria-label="$t('solar.fingerprint.analysisScope')"
                                @change="selectShadowFingerprintGroup($event.target.value)">
                            <option v-for="group in shadowFingerprint.availableGroups" :key="group" :value="group">
                                {{ shadowFingerprintGroupLabel(group) }}
                            </option>
                        </select>
                    </label>
                </div>

                <div class="fingerprint-status" role="status" aria-live="polite" v-if="shadowFingerprint.loading">
                    {{ $t('solar.fingerprint.loading') }}
                </div>
                <div class="fingerprint-status fingerprint-status-error" role="alert" v-else-if="shadowFingerprint.error">
                    <span>{{ $t('solar.fingerprint.loadError') }}</span>
                    <button type="button" @click="retryShadowFingerprint">{{ $t('solar.fingerprint.retry') }}</button>
                </div>

                <template v-else>
                <!-- Fingerprint KPIs -->
                <div class="annual-kpi-grid" style="margin-bottom: var(--space-md);">
                    <div class="annual-kpi" style="--kpi-accent: var(--danger, #ef4444);">
                        <div class="annual-kpi-value" style="color: var(--danger, #ef4444);">{{ shadowFingerprint.summary.fixed_obstructions || 0 }}</div>
                        <div class="annual-kpi-label">{{ $t('solar.fingerprint.fixedObstructions') }}</div>
                    </div>
                    <div class="annual-kpi" style="--kpi-accent: var(--solar, #f59e0b);">
                        <div class="annual-kpi-value" style="color: var(--solar, #f59e0b);">{{ shadowFingerprint.summary.shadow_hours || 0 }}</div>
                        <div class="annual-kpi-label">{{ $t('solar.fingerprint.localShadowHours') }}</div>
                    </div>
                    <div class="annual-kpi" style="--kpi-accent: var(--chart-series-ai, #a855f7);">
                        <div class="annual-kpi-value" style="color: var(--chart-series-ai, #a855f7); font-size: 1.2rem;">{{ shadowFingerprint.summary.history_since || '--' }}</div>
                        <div class="annual-kpi-label">{{ $t('solar.fingerprint.dataSince') }}</div>
                    </div>
                    <div class="annual-kpi" style="--kpi-accent: var(--accent, #06b6d4);">
                        <div class="annual-kpi-value" style="color: var(--accent, #06b6d4);">{{ shadowFingerprint.maxIntensity > 0 ? shadowFingerprint.maxIntensity + '%' : '--' }}</div>
                        <div class="annual-kpi-label">{{ $t('solar.fingerprint.maxExpectedShadow') }}</div>
                    </div>
                </div>

                <!-- Heatmap: Monat × Stunde -->
                <div ref="shadowFingerprintEl" style="height: 380px; width: 100%;" v-if="shadowFingerprint.seasonal.length > 0"></div>
                <div v-else style="padding: 2.5rem 1rem; text-align: center; color: var(--text-secondary);">
                    <div style="font-size: 1.05rem; font-weight: 600; color: var(--text-primary); margin-bottom: 0.5rem;">{{ shadowFingerprint.modelReady ? $t('solar.fingerprint.emptyTitle') : $t('solar.fingerprint.modelPendingTitle') }}</div>
                    <div>{{ shadowFingerprint.modelReady ? shadowFingerprintEmptyText : $t('solar.fingerprint.modelPendingText') }}</div>
                </div>

                <!-- Pattern Legend + Insights -->
                <div class="shadow-insights" v-if="shadowFingerprint.insights.length">
                    <div class="shadow-insights-title">💡 {{ $t('solar.fingerprint.patternsTitle') }}</div>
                    <div class="shadow-insights-list">
                        <div v-for="ins in shadowFingerprint.insights" :key="ins.hour" class="shadow-insight-item" :class="'insight-' + ins.severity">
                            <span class="insight-time">{{ ins.hour }}:00</span>
                            <span class="insight-text">{{ ins.text }}</span>
                            <span class="insight-pct">{{ $n(ins.avg_percent, 0, 1) }}%</span>
                        </div>
                    </div>
                </div>
                </template>
            </div>

            <p v-if="devOn && blocks.movement && blocks.movement !== 'ready'" role="status" :class="{ 'error-state': blocks.movement === 'error' }">
                {{ $t('solar.movement.title') }} · {{ blocks.movement === 'loading' ? $t('common.loading') : $t('common.blockLoadFailed') }}
            </p>
            <!-- ========== KARTE 3c: SCHATTEN-WANDERUNG ========== -->
            <div class="chart-card" style="margin-bottom: var(--space-lg);" v-if="devOn && shadowMovement.loaded">
                <div class="chart-header" style="margin-bottom: var(--space-md);">
                    <span class="chart-title">🌗 {{ $t('solar.movement.title') }}</span>
                    <div class="sm-date-bar">
                        <button v-for="d in shadowMovement.availableDates" :key="d.key"
                                class="sm-mode-btn" :class="{ active: shadowMovement.selectedDate === d.key }"
                                @click="smSelectDate(d.key)">{{ d.label }}</button>
                        <button v-if="smHasTypicalPattern" class="sm-mode-btn" :class="{ active: shadowMovement.selectedDate === 'typical' }"
                                @click="smSelectDate('typical')">{{ $t('solar.movement.typical') }}</button>
                    </div>
                </div>

                <div class="annual-kpi-grid" style="margin-bottom: var(--space-md);">
                    <div class="annual-kpi" style="--kpi-accent: var(--solar, #fbbf24);">
                        <div class="annual-kpi-value" style="color: var(--solar, #fbbf24);">{{ shadowMovement.currentHour }}:00</div>
                        <div class="annual-kpi-label">{{ $t('solar.movement.time') }}</div>
                    </div>
                    <div class="annual-kpi" style="--kpi-accent: var(--danger, #ef4444);">
                        <div class="annual-kpi-value" :style="{ color: smLossColor }">
                            {{ shadowMovement.hourData.shadowPct }}%
                        </div>
                        <div class="annual-kpi-label">{{ $t('solar.movement.shading') }}</div>
                    </div>
                    <div class="annual-kpi" style="--kpi-accent: var(--success, #22c55e);">
                        <div class="annual-kpi-value" style="color: var(--success, #22c55e);">
                            {{ shadowMovement.hourData.efficiency }}%
                        </div>
                        <div class="annual-kpi-label">{{ $t('solar.movement.efficiency') }}</div>
                    </div>
                    <div class="annual-kpi" style="--kpi-accent: var(--solar, #f59e0b);">
                        <div class="annual-kpi-value" style="color: var(--solar, #f59e0b); font-size: 1.1rem;">
                            {{ shadowMovement.hourData.cause }}
                        </div>
                        <div class="annual-kpi-label">{{ $t('solar.movement.cause') }}</div>
                    </div>
                </div>

                <div class="sm-panel-container">
                    <div class="sm-scene-header">
                        <div>
                            <div class="sm-scene-title">{{ $t('solar.movement.dailyByGroup') }}</div>
                            <div class="sm-scene-subtitle">{{ smSceneModeLabel }}</div>
                        </div>
	                    <div class="sm-scene-badges">
	                        <span class="sm-badge">{{ shadowMovement.hourData.panels.length }} {{ $t('settings.groupsSuffix') }}</span>
	                        <span class="sm-badge" :class="smCauseBadgeClass">{{ shadowMovement.hourData.shadowPct }}% {{ $t('solar.movement.shadowShort') }}</span>
	                        <span class="sm-badge severity-throttled" v-if="shadowMovement.hourData.throttledPanelsCount > 0">
	                            {{ shadowMovement.hourData.throttledPanelsCount }} {{ $t('solar.movement.throttledShort') }}
	                        </span>
	                        <span class="sm-badge severity-nodata" v-if="shadowMovement.hourData.excludedPanelsCount > shadowMovement.hourData.throttledPanelsCount">
	                            {{ shadowMovement.hourData.excludedPanelsCount - shadowMovement.hourData.throttledPanelsCount }} {{ $t('solar.movement.excludedShort') }}
	                        </span>
	                    </div>
                    </div>

                    <div class="sm-sun-track">
                        <div class="sm-sun-line"></div>
                        <div class="sm-sun-glow" :style="{ left: smSunPosition + '%' }"></div>
                        <div class="sm-sun" :style="{ left: smSunPosition + '%' }">☀</div>
                    </div>

                    <div class="sm-panels" :class="'sm-panels-count-' + shadowMovement.hourData.panels.length">
                        <div
                            v-for="panel in shadowMovement.hourData.panels"
                            :key="panel.name"
                            class="sm-panel"
                            :style="smPanelStyle(panel)"
                        >
                            <div class="sm-panel-top">
                                <div class="sm-panel-label">{{ panel.name }}</div>
                                <div class="sm-panel-status" :class="'severity-' + panel.severity">{{ panel.statusLabel }}</div>
                            </div>
                            <div class="sm-panel-eff" :style="{ color: smEffColor(panel.efficiencyValue) }">
                                {{ panel.efficiencyLabel }}
                            </div>
                            <div class="sm-panel-kwh">{{ panel.actualLabel }} kWh</div>
                            <div class="sm-panel-meter">
                                <div class="sm-panel-meter-fill" :style="smPanelMeterStyle(panel)"></div>
                            </div>
                            <div class="sm-panel-meta">
                                <span>{{ panel.shadowLabel }}</span>
                                <span>{{ panel.sourceLabel }}</span>
                            </div>
	                            <div class="sm-panel-shadow-overlay"
	                                 :class="{ 'is-excluded': panel.excluded }"
	                                 :style="{ opacity: panel.excluded ? 0.12 : (panel.shadowPct || 0) / 100 }"></div>
                        </div>
                    </div>

                    <div class="sm-loss-bar" v-if="shadowMovement.hourData.lossKwh > 0">
                        <span style="color: var(--danger, #ef4444);">▼ {{ $n(shadowMovement.hourData.lossKwh, 3) }} kWh {{ $t('solar.movement.loss') }}</span>
                    </div>
                </div>

                <div class="sm-slider-container">
                    <div class="sm-controls">
                        <button class="sm-play-btn" @click="smToggleAutoPlay">
                            {{ shadowMovement.playing ? '⏸' : '▶' }}
                        </button>
                        <input type="range" class="sm-slider" min="6" max="20"
                               :value="shadowMovement.currentHour"
                               @input="smOnSlider($event.target.value)" />
                    </div>
                    <div class="sm-hour-labels">
                        <span v-for="h in smHourRange" :key="h"
                              :class="{ 'sm-hour-active': h === shadowMovement.currentHour }"
                              @click="smOnSlider(h)">{{ h }}</span>
                    </div>
                </div>

                <div class="sm-timeline-target" style="height: 60px; width: 100%; margin-top: var(--space-sm);"></div>
            </div>

            <!-- ========== KARTE 4: WOCHEN-TABELLE ========== -->
            <div class="chart-card" v-if="weeklyRows.length > 0">
                <div class="chart-header" style="margin-bottom: var(--space-md);">
                    <span class="chart-title">📅 {{ $t('solar.weeklyTable.title') }}</span>
                </div>
                <div class="data-table-scroll">
                <table class="data-table">
                    <thead>
                        <tr>
                            <th>{{ $t('solar.weeklyTable.day') }}</th>
                            <th>{{ $t('common.yield') }}</th>
                            <th>{{ $t('common.forecast') }}</th>
                            <th>{{ $t('solar.weeklyTable.yieldDelta') }}</th>
                            <th>{{ $t('solar.weeklyTable.forecastError') }}</th>
                            <th>{{ $t('solar.weeklyTable.forecastQuality') }}</th>
                            <th>{{ $t('solar.weeklyTable.learningBasis') }}</th>
                            <th>{{ $t('solar.weeklyTable.discarded') }}</th>
                            <th>{{ $t('common.peak') }}</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr v-for="(row, idx) in weeklyRows" :key="idx" :class="{ 'zebra-odd': idx % 2 === 1 }">
                            <td style="font-weight: 600;">{{ row.day }}</td>
                            <td style="font-family: var(--font-mono);">{{ row.actual }} kWh</td>
                            <td style="font-family: var(--font-mono); color: var(--text-secondary);">{{ row.forecast }} kWh</td>
                            <td :style="{ fontFamily: 'var(--font-mono)', color: row.deltaColor }">
                                {{ row.delta > 0 ? '+' : '' }}{{ $n(row.delta, 0, 1) }}%
                            </td>
                            <td :style="{ fontFamily: 'var(--font-mono)', color: row.forecastErrorColor }">
                                {{ row.forecastErrorText }}
                            </td>
                            <td><span class="accuracy-badge" :style="{ background: row.accuracyBg, color: row.accuracyColor }">{{ row.accuracy }}</span></td>
                            <td style="font-family: var(--font-mono); color: var(--text-secondary);">{{ row.learningBasis }}</td>
                            <td style="font-family: var(--font-mono); color: var(--text-secondary);">{{ row.discardedLearning }}</td>
                            <td style="font-family: var(--font-mono); color: var(--text-secondary); font-size: 0.85rem;">{{ row.peak }}</td>
                        </tr>
                    </tbody>
                </table>
                </div>
            </div>

            <!-- ========== KARTE 5: JAHRESÜBERSICHT ========== -->
            <div class="chart-card" style="margin-top: var(--space-lg);" v-if="yearOverview">
                <div class="chart-header" style="margin-bottom: var(--space-md);">
                    <span class="chart-title">📈 {{ $t('solar.yearOverview.title') }}</span>
                </div>

                <!-- Top Row: 3 Prognose KPIs -->
                <div class="annual-kpi-grid" style="grid-template-columns: repeat(3, 1fr); margin-bottom: var(--space-md);">
                    <div class="annual-kpi" style="border-left: 3px solid var(--solar, #fbbf24);">
                        <div class="annual-kpi-value" style="color: var(--solar, #fbbf24);">{{ yearOverview.optimistic }} kWh</div>
                        <div class="annual-kpi-label">{{ $t('solar.yearOverview.optimistic') }}</div>
                    </div>
                    <div class="annual-kpi" style="border-left: 3px solid var(--success, #22c55e);">
                        <div class="annual-kpi-value" style="color: var(--success, #22c55e);">{{ yearOverview.expected }} kWh</div>
                        <div class="annual-kpi-label">{{ $t('solar.yearOverview.expected') }}</div>
                    </div>
                    <div class="annual-kpi" style="border-left: 3px solid var(--danger, #ef4444);">
                        <div class="annual-kpi-value" style="color: var(--danger, #ef4444);">{{ yearOverview.pessimistic }} kWh</div>
                        <div class="annual-kpi-label">{{ $t('solar.yearOverview.pessimistic') }}</div>
                    </div>
                </div>

                <!-- Bottom Row: 3 System KPIs -->
                <div class="annual-kpi-grid" style="grid-template-columns: repeat(3, 1fr); margin-bottom: var(--space-md);">
                    <div class="annual-kpi" style="border-left: 3px solid var(--solar, #fbbf24);">
                        <div class="annual-kpi-value" style="color: var(--solar, #fbbf24); font-size: 1.3rem;">{{ yearOverview.bestDay }} kWh</div>
                        <div class="annual-kpi-label">{{ $t('solar.yearOverview.recordDay') }} ({{ yearOverview.bestDayDate }})</div>
                    </div>
                    <div class="annual-kpi">
                        <div class="annual-kpi-value" style="font-size: 1.3rem;">{{ yearOverview.peakPower }} W</div>
                        <div class="annual-kpi-label">{{ $t('solar.yearOverview.peakPower') }}</div>
                    </div>
                    <div class="annual-kpi" style="border-left: 3px solid var(--success, #22c55e);">
                        <div class="annual-kpi-value" style="color: var(--success, #22c55e); font-size: 1.3rem;">{{ yearOverview.installedKwp }} kWp</div>
                        <div class="annual-kpi-label">{{ $t('solar.yearOverview.installedPower') }}</div>
                    </div>
                </div>

                <!-- Panel Groups -->
                <div v-if="yearOverview.panelGroups.length > 0" class="annual-kpi-grid" style="grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));">
                    <div class="annual-kpi" v-for="pg in yearOverview.panelGroups" :key="pg.name"
                         style="background: linear-gradient(135deg, color-mix(in srgb, var(--chart-series-ai, rgb(139, 92, 246)) 6%, transparent), color-mix(in srgb, var(--accent, rgb(6, 182, 212)) 6%, transparent));">
                        <div class="annual-kpi-value" style="font-size: 1.1rem; color: var(--text-primary);">{{ pg.name }}</div>
                        <div class="annual-kpi-label" style="margin-top: var(--space-sm);">
                            {{ $t('solar.yearOverview.factorSamples', { factor: pg.factor, samples: pg.samples }) }}
                        </div>
                    </div>
                </div>
            </div>

            <modern-page-guide page="solar"></modern-page-guide>
        </div>
    `,

    setup(props) {
        const t = window.SFMLI18n ? window.SFMLI18n.t : (key) => key;
        const locale = { value: window.SFMLI18n ? window.SFMLI18n.current : 'en' };
        const bcp = (l) => ({ de: 'de-DE', en: 'en-US', pl: 'pl-PL' }[l] || 'en-US');
        const timeContext = reactive({
            timezone: null,
            today: null,
            current_hour: null,
            current_month: null,
            current_year: null,
        });
        function syncTimeContext(payload) {
            const ctx = payload?.time_context;
            if (!ctx || typeof ctx !== 'object') return;
            Object.assign(timeContext, ctx);
        }
        const localDateKey = (date = null) => {
            if (!date && timeContext.today) return timeContext.today;
            date = date || new Date();
            const y = date.getFullYear();
            const m = String(date.getMonth() + 1).padStart(2, '0');
            const d = String(date.getDate()).padStart(2, '0');
            return `${y}-${m}-${d}`;
        };
        function haCurrentHour() {
            const hour = Number(timeContext.current_hour);
            return Number.isFinite(hour) ? hour : new Date().getHours();
        }
        function haCurrentMonth() {
            const month = Number(timeContext.current_month);
            return Number.isFinite(month) && month >= 1 && month <= 12 ? month : new Date().getMonth() + 1;
        }
        function smCurrentHourInRange() {
            const hour = haCurrentHour();
            return hour >= 6 && hour <= 20 ? hour : 12;
        }
        function formatDateOnly(dateStr, options) {
            if (!dateStr) return '--';
            const d = new Date(dateStr + 'T12:00:00');
            return new Intl.DateTimeFormat(bcp(locale.value), {
                ...options,
                timeZone: timeContext.timezone || undefined,
            }).format(d);
        }

        // Localize month-short names at the active locale.
        MONTH_NAMES = ['shortJan','shortFeb','shortMar','shortApr','shortMay','shortJun',
                       'shortJul','shortAug','shortSep','shortOct','shortNov','shortDec'].map(k => t('months.' + k));

        const monthlyChartEl = ref(null);
        let monthlyChart = null;

        const comparisonChartEl = ref(null);
        let comparisonChart = null;
        const forecastComparisonData = ref(null);
        const comparisonPeriods = [7, 30];
        const comparisonDays = ref(7);
        const comparisonView = ref('trend');
        let comparisonRequest = 0;

        function comparisonColor(key) {
            const tokens = {
                actual: ['--price-cheap', window.sfmlThemeColor?.('--success') || '#22c55e'],
                sfml: ['--solar', window.sfmlThemeColor?.('--solar') || '#fbbf24'],
                external_1: ['--grid', window.sfmlThemeColor?.('--grid') || '#6366f1'],
                external_2: ['--status-idle', window.sfmlThemeColor?.('--status-idle') || '#7d8b96'],
            };
            const [token, fallback] = tokens[key] || tokens.external_2;
            return getThemeColor(token, fallback);
        }

        function comparisonSourceName(source) {
            if (!source) return '';
            if (source.key === 'sfml') return 'SFML';
            return source.name || t('solar.forecastComparison.externalFallback', { n: source.key.slice(-1) });
        }

        const comparisonTiles = computed(() => {
            const data = forecastComparisonData.value;
            const summary = data?.summary;
            if (!summary) return [];
            const days = summary.scored_days || 0;
            return (summary.sources || []).map(source => {
                let detail;
                if (!source.scored) detail = t('solar.forecastComparison.tooFewDays');
                else if (source.accuracy_percent == null) detail = t('solar.forecastComparison.noScoredDays');
                else if (source.wins != null) detail = t('solar.forecastComparison.wins', { wins: source.wins, days });
                else detail = t('solar.forecastComparison.scoredDays', { days });
                return {
                    key: source.key,
                    name: comparisonSourceName(source),
                    color: comparisonColor(source.key),
                    accuracy: source.accuracy_percent == null ? '–' : window.SFMLI18n.formatNumber(source.accuracy_percent, 1),
                    detail,
                    best: summary.best_source === source.key,
                };
            });
        });

        const comparisonVerdict = computed(() => {
            const data = forecastComparisonData.value;
            const summary = data?.summary;
            if (!summary) return '';
            const sources = summary.sources || [];
            const days = summary.scored_days || 0;
            if (sources.length < 2) return t('solar.forecastComparison.verdictNoExternal');
            if (sources.filter(source => source.scored).length < 2) return t('solar.forecastComparison.verdictExternalSparse');
            if (days < (summary.min_scored_days || 3)) {
                return t('solar.forecastComparison.verdictTooFew', { days, min: summary.min_scored_days || 3 });
            }
            const best = sources.find(source => source.key === summary.best_source);
            if (!best) return t('solar.forecastComparison.verdictTie', { days });
            return t(best.key === 'sfml' ? 'solar.forecastComparison.verdictSfml' : 'solar.forecastComparison.verdictOther', {
                name: comparisonSourceName(best),
                accuracy: window.SFMLI18n.formatNumber(best.accuracy_percent, 1),
                days,
            });
        });

        const comparisonMethod = computed(() => t('solar.forecastComparison.method'));

        async function loadComparison() {
            const request = ++comparisonRequest;
            const generation = SFMLApi.generation;
            const current = () => !disposed && request === comparisonRequest && generation === SFMLApi.generation;
            blocks.comparison = 'loading';
            try {
                const data = await SFMLApi.fetch('/api/sfml_stats/forecast_comparison?days=' + comparisonDays.value, { forceRefresh: true });
                if (!current()) return;
                if (!data || data.success === false || data.error || !Array.isArray(data.dates)) throw new Error('Unavailable section');
                forecastComparisonData.value = data;
                blocks.comparison = 'ready';
                await nextTick();
                if (current()) renderComparisonChart();
            } catch {
                if (current()) blocks.comparison = 'error';
            }
        }

        function setComparisonDays(days) {
            if (comparisonDays.value === days && blocks.comparison !== 'error') return;
            comparisonDays.value = days;
            loadComparison();
        }

        function setComparisonView(view) {
            if (comparisonView.value === view) return;
            comparisonView.value = view;
            nextTick(renderComparisonChart);
        }

        const annualData = ref(null);

        const dataCoverage = computed(() => {
            const d = annualData.value?.data_coverage;
            if (!d) return null;
            return {
                totalDays: d.total_measured_days || 0,
                firstDate: d.first_date || '--',
                lastDate: d.last_date || '--',
                measuredMonths: d.measured_months || 0,
                estimatedMonths: d.estimated_months || 0,
            };
        });

        const annualKpis = computed(() => {
            const a = annualData.value;
            if (!a) {
                return {
                    totalKwh: '--',
                    bestMonth: '--',
                    windowYield: '--',
                    windowCoverage: '',
                    avgMonth: '--',
                    range: '--',
                };
            }

            const months = a.months || [];
            const measured = months.filter(m => m.source === 'measured');
            const totalMeasured = measured.reduce((s, m) => s + (m.measured_yield_kwh || 0), 0);
            const monthLabel = (m) => MONTH_NAMES[(m.month - 1) % 12] + ' ' + m.year;

            // Best month carries the year its data comes from
            let bestMonthName = '--';
            if (months.length > 0) {
                const best = a.annual?.best_month
                    ? months.find(m => m.month === a.annual.best_month)
                    : [...months].sort((x, y) => (y.projected_yield_kwh || 0) - (x.projected_yield_kwh || 0))[0];
                if (best) bestMonthName = monthLabel(best);
            }

            const period = a.window;
            const periodLabel = (key) => {
                const [year, month] = key.split('-');
                return monthLabel({ year, month: Number(month) });
            };
            const range = period
                ? periodLabel(period.start_month) + ' – ' + periodLabel(period.end_month)
                : '--';
            const windowYield = period?.measured_kwh == null
                ? t('solar.kpi.noWindowData')
                : window.SFMLI18n.formatNumber(period.measured_kwh, 0, 3) + ' kWh';
            const windowCoverage = period ? t('solar.kpi.windowCoverage', {
                complete: period.complete_months,
                through_date: new Date(period.through_date).toLocaleDateString(bcp(locale.value), {
                    timeZone: 'UTC', day: '2-digit', month: '2-digit', year: 'numeric',
                }),
            }) : '';

            // Average per month (measured only)
            const avgPerMonth = measured.length > 0 ? totalMeasured / measured.length : 0;

            return {
                totalKwh: window.SFMLI18n.formatNumber(totalMeasured, 0),
                bestMonth: bestMonthName,
                windowYield,
                windowCoverage,
                avgMonth: window.SFMLI18n.formatNumber(avgPerMonth, 1),
                range,
            };
        });

        // Real monthly data from daily_summaries (grouped by year)
        const monthlyByYear = ref([]);
        const shadowStats = ref(null);
        const devOn = computed(() => window.sfmlDevState?.active === true);
        const publicShadowKwh = ref(null);
        const publicShadowSentence = computed(() => {
            if (publicShadowKwh.value == null) return "";
            return t("solar.shadowToday").replace("{kwh}", publicShadowKwh.value);
        });
        const weeklyRows = ref([]);
        const shadowData = ref(null);
        const solarDailyData = ref(null);

        // Shadow Fingerprint (new) -----------------------------------
        const shadowFingerprintEl = ref(null);
        let shadowFingerprintChart = null;
        const shadowFingerprint = reactive({
            loaded: false,
            loading: false,
            error: false,
            modelReady: false,
            availableGroups: ['_system_'],
            selectedGroup: '_system_',
            displayedGroup: '_system_',
            hourly: [],
            seasonal: [],
            summary: {},
            insights: [],
            maxIntensity: 0,
        });
        let shadowFingerprintRequestId = 0;
        // Reuse the locale-aware short months from setup.
        const MONTH_SHORT = MONTH_NAMES;

        function shadowFingerprintGroupLabel(group) {
            return group === '_system_' ? t('solar.fingerprint.systemScope') : String(group || '');
        }

        const shadowFingerprintEmptyText = computed(() => (
            shadowFingerprint.displayedGroup === '_system_'
                ? t('solar.fingerprint.emptyText')
                : t('solar.fingerprint.emptyGroupText', {
                    group: shadowFingerprintGroupLabel(shadowFingerprint.displayedGroup),
                })
        ));

        function normalizeShadowFingerprintGroups(groups) {
            const unique = new Set(['_system_']);
            (Array.isArray(groups) ? groups : []).forEach(group => {
                if (typeof group === 'string' && group.trim()) unique.add(group);
            });
            return [...unique].sort((left, right) => {
                if (left === '_system_') return -1;
                if (right === '_system_') return 1;
                return left.localeCompare(right, 'de', { numeric: true, sensitivity: 'base' });
            });
        }

        async function loadShadowFingerprint(group = shadowFingerprint.selectedGroup) {
            const dev = await SFMLApi.ensureDevMode();
            if (!dev.active) return;
            if (disposed) return;
            const requestedGroup = group || '_system_';
            const requestId = ++shadowFingerprintRequestId;
            shadowFingerprint.loading = true;
            shadowFingerprint.loaded = true;
            shadowFingerprint.error = false;
            if (shadowFingerprintChart) {
                shadowFingerprintChart.dispose();
                shadowFingerprintChart = null;
            }
            try {
                const url = `/api/sfml_stats/solar/shadow_fingerprint?group=${encodeURIComponent(requestedGroup)}`;
                const res = await SFMLApi.fetch(url, { forceRefresh: true });
                if (requestId !== shadowFingerprintRequestId) return;
                if (!res?.success || res.group !== requestedGroup) throw new Error('invalid_shadow_fingerprint_response');

                shadowFingerprint.availableGroups = normalizeShadowFingerprintGroups(res.available_groups);
                shadowFingerprint.selectedGroup = requestedGroup;
                shadowFingerprint.displayedGroup = requestedGroup;
                shadowFingerprint.hourly = res.hourly || [];
                shadowFingerprint.seasonal = res.seasonal || [];
                shadowFingerprint.summary = res.summary || {};
                shadowFingerprint.modelReady = res.model_ready === true;
                shadowFingerprint.maxIntensity = shadowFingerprint.seasonal.length
                    ? Math.round(Math.max(...shadowFingerprint.seasonal.map(s => s.intensity || 0)))
                    : 0;
                shadowFingerprint.insights = buildInsights(shadowFingerprint.hourly);

                await nextTick();
                // Two-phase render: first initialize when DOM is ready, then re-render after layout stabilizes
                setTimeout(() => {
                    if (requestId !== shadowFingerprintRequestId) return;
                    renderShadowFingerprint();
                    setTimeout(() => shadowFingerprintChart?.resize(), 100);
                }, 50);
            } catch (e) {
                if (requestId !== shadowFingerprintRequestId) return;
                console.error('Shadow fingerprint load error:', e);
                shadowFingerprint.error = true;
            } finally {
                if (requestId === shadowFingerprintRequestId) {
                    shadowFingerprint.loading = false;
                    shadowFingerprint.loaded = true;
                }
            }
        }

        function selectShadowFingerprintGroup(group) {
            if (!group || group === shadowFingerprint.displayedGroup) return;
            shadowFingerprint.selectedGroup = group;
            loadShadowFingerprint(group);
        }

        function retryShadowFingerprint() {
            loadShadowFingerprint(shadowFingerprint.selectedGroup);
        }

        function buildInsights(hourly) {
            return hourly
                .filter(h => h.pattern === 'fixed_obstruction' && h.avg_percent > 10)
                .map(h => {
                    let text, severity;
                    if (h.avg_percent >= 80) {
                        text = t('solar.fingerprint.insight.full');
                        severity = 'high';
                    } else if (h.avg_percent >= 40) {
                        text = t('solar.fingerprint.insight.strong');
                        severity = 'high';
                    } else {
                        text = t('solar.fingerprint.insight.recurring');
                        severity = 'mid';
                    }
                    return { hour: h.hour, avg_percent: h.avg_percent, text, severity };
                })
                .sort((a, b) => a.hour - b.hour);
        }

        function renderShadowFingerprint() {
            if (!shadowFingerprintEl.value || !shadowFingerprint.seasonal.length) return;
            if (!shadowFingerprintChart) shadowFingerprintChart = echarts.init(shadowFingerprintEl.value);

            // Filter out empty (0-intensity) cells. ECharts heatmap expects strict [x, y, value].
            const filtered = shadowFingerprint.seasonal.filter(s => (s.intensity || 0) > 0.5);
            const data = filtered.map(s => [s.hour, s.month - 1, s.intensity]);
            // Side-table for tooltip enrichment (lookup by "hour-month")
            const metaMap = {};
            filtered.forEach(s => { metaMap[`${s.hour}-${s.month - 1}`] = s; });
            const hours = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'));

            shadowFingerprintChart.setOption({
                backgroundColor: 'transparent',
                grid: { left: 60, right: 40, top: 30, bottom: 95 },
                tooltip: {
                    renderMode: 'richText',
                    confine: true,
                    backgroundColor: getThemeColor('--bg-app', 'rgba(10,14,20,0.95)'),
                    borderColor: getThemeColor('--border-default', window.sfmlThemeColor?.("--text-primary", 0.1) || "rgba(245, 238, 227, 0.1)"),
                    textStyle: { color: getThemeColor('--text-primary', '#f0f6fc') },
                    formatter: (p) => {
                        const d = metaMap[`${p.data[0]}-${p.data[1]}`] || {};
                        return `${shadowFingerprintGroupLabel(shadowFingerprint.displayedGroup)} · ${MONTH_SHORT[p.data[1]]} · ${hours[p.data[0]]}:00\n`
                            + `${t('solar.fingerprint.tooltipShadow')}: ${window.SFMLI18n.formatNumber(d.avg_percent || 0, 0, 1)}%\n`
                            + `${t('solar.fingerprint.tooltipFrequency')}: ${window.SFMLI18n.formatNumber((d.rate || 0) * 100, 0)}%\n`
                            + `${t('solar.fingerprint.tooltipCause')}: ${d.cause ? shadowCauseLabel(d.cause) : '--'}\n`
                            + `${t('solar.fingerprint.tooltipSamples')}: ${d.samples || 0} · ${t('solar.fingerprint.tooltipConfidence')}: ${window.SFMLI18n.formatNumber((d.confidence || 0) * 100, 0)}%`;
                    },
                },
                xAxis: {
                    type: 'category', data: hours,
                    axisLabel: { color: getThemeColor('--text-secondary', '#94a3b8'), interval: 1, fontSize: 12 },
                    axisLine: { lineStyle: { color: getThemeColor('--border-default', '#334155') } },
                    axisTick: { show: false },
                },
                yAxis: {
                    type: 'category', data: MONTH_SHORT,
                    axisLabel: { color: getThemeColor('--text-secondary', '#94a3b8') },
                    axisLine: { lineStyle: { color: getThemeColor('--border-default', '#334155') } },
                    axisTick: { show: false },
                },
                visualMap: {
                    min: 5, max: 100, calculable: false, orient: 'horizontal',
                    left: 'center', bottom: 5,
                    textStyle: { color: getThemeColor('--text-secondary', '#94a3b8') },
                    itemWidth: 20,
                    inRange: {
                        color: [(window.sfmlThemeColor?.("--grid") || "#1e40af"), (window.sfmlThemeColor?.("--chart-series-ai") || "#7c3aed"), (window.sfmlThemeColor?.("--chart-series-conservative") || "#db2777"), (window.sfmlThemeColor?.("--house") || "#ea580c"), (window.sfmlThemeColor?.("--danger") || "#dc2626")],
                    },
                    text: [t('solar.fingerprint.visualMapHigh'), t('solar.fingerprint.visualMapLow')],
                },
                series: [{
                    name: t('solar.fingerprint.tooltipShadow'),
                    type: 'heatmap',
                    data,
                    label: { show: false },
                    emphasis: { itemStyle: { borderColor: '#fff', borderWidth: 2 } },
                }],
            });
            shadowFingerprintChart.resize();
        }

        // === SCHATTEN-WANDERUNG ===
        const smHourRange = Array.from({ length: 15 }, (_, i) => i + 6);
        const smCurrentMonthName = computed(() => MONTH_NAMES[haCurrentMonth() - 1]);
        let smTimeline = null;
        let smAutoPlayTimer = null;

        const shadowMovement = reactive({
            loaded: false,
            selectedDate: null,
            currentHour: smCurrentHourInRange(),
            playing: false,
            groupNames: [],
            availableDates: [],
	            allDates: {},
	            hourData: {
	                shadowPct: 0, efficiency: 100, cause: '--', lossKwh: 0,
	                panels: [], validPanelsCount: 0, excludedPanelsCount: 0, throttledPanelsCount: 0,
	            },
	            typicalData: {},
	        });
        const smHasTypicalPattern = computed(() => Object.keys(shadowMovement.typicalData || {}).length > 0);

        const smSunPosition = computed(() => ((shadowMovement.currentHour - 6) / 14) * 100);

        const smLossColor = computed(() => {
            const p = shadowMovement.hourData.shadowPct;
            if (p >= 60) return (window.sfmlThemeColor?.("--danger") || "#ef4444");
            if (p >= 30) return (window.sfmlThemeColor?.("--warning") || "#f59e0b");
            if (p > 5) return (window.sfmlThemeColor?.("--solar") || "#eab308");
            return (window.sfmlThemeColor?.("--success") || "#22c55e");
        });
        const smSceneModeLabel = computed(() => shadowMovement.selectedDate === 'typical'
            ? t('solar.movement.sceneTypical')
            : t('solar.movement.sceneHourly'));
	        const smCauseBadgeClass = computed(() => {
	            if ((shadowMovement.hourData.excludedPanelsCount || 0) > 0
	                && (shadowMovement.hourData.validPanelsCount || 0) === 0) {
	                return 'severity-throttled';
	            }
	            const p = shadowMovement.hourData.shadowPct || 0;
	            if (p >= 60) return 'severity-heavy';
	            if (p >= 30) return 'severity-medium';
            if (p > 5) return 'severity-light';
            return 'severity-clear';
        });

        function smEffColor(v) {
            if (typeof v !== 'number') return '#94a3b8';
            if (v >= 85) return (window.sfmlThemeColor?.("--success") || "#22c55e");
            if (v >= 60) return (window.sfmlThemeColor?.("--solar") || "#eab308");
            return (window.sfmlThemeColor?.("--danger") || "#ef4444");
        }
        function smShadowSeverity(shadowPct, hasData) {
            if (!hasData) return 'nodata';
            if (hasData === 'forecast_only') return 'forecast';
            if (shadowPct >= 60) return 'heavy';
            if (shadowPct >= 30) return 'medium';
	            if (shadowPct > 5) return 'light';
	            return 'clear';
	        }
	        function smDiscardReasonLabel(reason) {
	            const reasonLabels = {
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
	                snow_covered_group: t('solar.discarded.snow'),
	                fog: t('solar.discarded.fog'),
	                grid_failure: t('solar.discarded.gridFailure'),
	                external_limit: t('solar.discarded.externalLimit'),
	                inverter_limit: t('solar.discarded.inverterLimit'),
	                manual_limit: t('solar.discarded.manualLimit'),
	                battery_full: t('solar.discarded.batteryFull'),
	                curtailment: t('solar.discarded.curtailment'),
	                group_excluded_from_learning: t('solar.movement.excluded'),
	                topology_incompatible: t('solar.movement.excluded'),
	            };
	            return reasonLabels[reason] || reason || t('solar.movement.excluded');
	        }
	        function smIsThrottleReason(reason) {
	            return reason === 'mppt_throttled';
	        }
	        function smPanelExclusionStatus(reason) {
	            return smIsThrottleReason(reason) ? t('solar.movement.throttled') : smDiscardReasonLabel(reason);
	        }
	        function smShadowStatusLabel(shadowPct, hasData, reason = null) {
	            if (hasData === 'excluded') return smPanelExclusionStatus(reason);
	            const severity = smShadowSeverity(shadowPct, hasData);
	            if (severity === 'nodata') return t('common.noData');
	            if (severity === 'forecast') return t('solar.movement.forecastOnly');
            if (severity === 'heavy') return t('solar.movement.heavyShaded');
            if (severity === 'medium') return t('solar.movement.partiallyShaded');
            if (severity === 'light') return t('solar.movement.lightlyShaded');
            return t('solar.movement.clear');
        }
	        function smPanelBg(eff) {
	            const a = 0.15 * (eff / 100);
	            const b = 0.05 * (eff / 100);
	            return { background: 'linear-gradient(180deg, rgba(251,191,36,' + a + '), rgba(251,191,36,' + b + '))' };
	        }
	        function smNumber(value) {
	            if (value === null || value === undefined || value === '') return null;
	            const num = Number(value);
	            return Number.isFinite(num) ? num : null;
	        }
	        function smRoundPct(value) {
	            const num = smNumber(value);
	            if (num == null) return 0;
	            return Math.round(Math.max(0, Math.min(100, num)));
	        }
	        function smDominantExclusionLabel(panels) {
	            const reasons = {};
	            panels.forEach(panel => {
	                const reason = panel.exclusionReason || 'excluded';
	                reasons[reason] = (reasons[reason] || 0) + 1;
	            });
	            const dominant = Object.entries(reasons).sort((a, b) => b[1] - a[1])[0]?.[0];
	            return smPanelExclusionStatus(dominant);
	        }
	        function smSummarizePanels(panels, cleanShadow = null, fallbackShadow = {}) {
	            const validPanels = panels.filter(panel => !panel.excluded && typeof panel.shadowPct === 'number');
	            const excludedPanels = panels.filter(panel => panel.excluded);
	            const throttledPanels = excludedPanels.filter(panel => smIsThrottleReason(panel.exclusionReason));
	            const cleanPct = smNumber(cleanShadow?.pct);
	            const cleanEfficiency = smNumber(cleanShadow?.efficiency);
	            const cleanLoss = smNumber(cleanShadow?.loss);
	            const panelEfficiencies = validPanels
	                .map(panel => panel.efficiencyValue)
	                .filter(value => typeof value === 'number' && value >= 0);
	            const panelLoss = validPanels.reduce((sum, panel) => sum + (panel.lossKwh || 0), 0);
	            const hasBackendClean = cleanShadow && (cleanShadow.valid_groups || validPanels.length);
	            const shadowPct = hasBackendClean && cleanPct != null
	                ? smRoundPct(cleanPct)
	                : (validPanels.length
	                    ? smRoundPct(validPanels.reduce((sum, panel) => sum + panel.shadowPct, 0) / validPanels.length)
	                    : 0);
	            const efficiency = cleanEfficiency != null
	                ? smRoundPct(cleanEfficiency)
	                : (panelEfficiencies.length
	                    ? smRoundPct(panelEfficiencies.reduce((sum, value) => sum + value, 0) / panelEfficiencies.length)
	                    : (validPanels.length ? Math.max(0, 100 - shadowPct) : 0));
	            const lossKwh = cleanLoss != null
	                ? Math.round(cleanLoss * 1000) / 1000
	                : (panelLoss > 0 ? Math.round(panelLoss * 1000) / 1000 : (excludedPanels.length ? 0 : (fallbackShadow.loss || 0)));
	            const cause = validPanels.length
	                ? (SHADOW_CAUSE_LABELS[fallbackShadow.cause] || fallbackShadow.cause || t('solar.movement.noShadow'))
	                : (excludedPanels.length ? smDominantExclusionLabel(excludedPanels) : t('solar.movement.noShadow'));
	            return {
	                shadowPct,
	                efficiency,
	                cause,
	                lossKwh,
	                validPanelsCount: validPanels.length,
	                excludedPanelsCount: excludedPanels.length,
	                throttledPanelsCount: throttledPanels.length,
	            };
	        }

	        function smFormatPanel(panelName, rawPanel, fallbackShadowPct = 0) {
	            const panel = rawPanel || {};
	            const actualValue = smNumber(panel.actual);
	            const predictionValue = smNumber(panel.prediction);
	            const theoreticalValue = smNumber(panel.theoretical);
	            const hasActual = actualValue != null;
	            const hasPrediction = predictionValue != null && predictionValue > 0;
	            const isExcluded = panel.excluded === true || Boolean(panel.exclusion_reason);
	            const exclusionReason = panel.exclusion_reason || (isExcluded ? 'excluded' : null);
	            const hasAnySignal = hasActual || hasPrediction || fallbackShadowPct > 0;
	            const statusMode = isExcluded ? 'excluded' : (hasActual ? true : (hasPrediction ? 'forecast_only' : hasAnySignal));
	            const rawEfficiency = smNumber(panel.efficiency);
	            const efficiencyValue = !isExcluded && hasActual && rawEfficiency != null
	                ? rawEfficiency
	                : null;
	            const rawShadowPct = smNumber(panel.shadow_pct);
	            const shadowPct = isExcluded
	                ? null
	                : (hasActual && rawShadowPct != null ? rawShadowPct : (hasPrediction ? null : fallbackShadowPct));
	            const lossKwh = !isExcluded && hasActual && theoreticalValue != null && theoreticalValue > actualValue
	                ? Math.max(0, theoreticalValue - actualValue)
	                : 0;
	            return {
	                name: panelName,
	                efficiencyValue,
	                efficiencyLabel: efficiencyValue != null
	                    ? `${efficiencyValue}%`
	                    : '--',
	                shadowPct,
	                shadowLabel: isExcluded
	                    ? t('solar.movement.notShadow')
	                    : (shadowPct == null ? t('solar.movement.shadowUnknown') : `${window.SFMLI18n.formatNumber(shadowPct || 0, 0)}% ${t('solar.movement.shadowShort')}`),
	                actualLabel: hasActual
	                    ? window.SFMLI18n.formatNumber(actualValue, 3)
	                    : (hasPrediction ? `~${window.SFMLI18n.formatNumber(predictionValue, 3)}` : '--'),
	                sourceLabel: isExcluded
	                    ? t('solar.movement.excluded')
	                    : (hasActual ? t('solar.movement.actual') : (hasPrediction ? t('solar.movement.forecastValue') : t('common.noData'))),
	                severity: isExcluded ? 'throttled' : smShadowSeverity(shadowPct || 0, statusMode),
	                statusLabel: smShadowStatusLabel(shadowPct || 0, statusMode, exclusionReason),
	                excluded: isExcluded,
	                exclusionReason,
	                lossKwh,
	            };
	        }

        function smBuildPanelsFromGroups(groups, fallbackShadowPct = 0) {
            const orderedNames = shadowMovement.groupNames.length
                ? shadowMovement.groupNames
                : Object.keys(groups || {});
            return orderedNames.map((name, index) => {
                const fallbackName = name || t('solar.movement.groupFallback', { n: index + 1 });
                return smFormatPanel(fallbackName, groups?.[name], fallbackShadowPct);
            });
        }

	        function smPanelStyle(panel) {
	            if (panel?.excluded) {
	                return { background: 'linear-gradient(180deg, color-mix(in srgb, var(--grid, rgb(59, 130, 246)) 10%, transparent), rgba(15,23,42,0.08))' };
	            }
	            return smPanelBg(panel?.efficiencyValue || 0);
	        }
	        function smPanelMeterStyle(panel) {
	            const width = typeof panel?.efficiencyValue === 'number'
                ? Math.max(0, Math.min(100, panel.efficiencyValue))
                : 0;
            return {
	                width: `${width}%`,
	                background: panel?.excluded
	                    ? 'linear-gradient(90deg, color-mix(in srgb, var(--grid, rgb(59, 130, 246)) 65%, transparent), color-mix(in srgb, var(--grid, rgb(96, 165, 250)) 35%, transparent))'
	                    : typeof panel?.efficiencyValue !== 'number'
	                    ? 'linear-gradient(90deg, rgba(148,163,184,0.45), rgba(148,163,184,0.2))'
	                    : width >= 85
	                        ? 'linear-gradient(90deg, color-mix(in srgb, var(--success, rgb(34, 197, 94)) 95%, transparent), color-mix(in srgb, var(--success, rgb(74, 222, 128)) 85%, transparent))'
	                        : width >= 60
	                            ? 'linear-gradient(90deg, color-mix(in srgb, var(--solar, rgb(234, 179, 8)) 95%, transparent), color-mix(in srgb, var(--solar, rgb(251, 191, 36)) 85%, transparent))'
	                            : 'linear-gradient(90deg, color-mix(in srgb, var(--danger, rgb(239, 68, 68)) 95%, transparent), color-mix(in srgb, var(--danger, rgb(248, 113, 113)) 85%, transparent))',
	            };
	        }

        async function loadShadowMovement() {
            const dev = await SFMLApi.ensureDevMode();
            if (!dev.active) return;
            if (disposed) return;
            blocks.movement = 'loading';
            function applyMovement(movement) {
                shadowMovement.allDates = movement.dates || {};
                shadowMovement.groupNames = movement.groups || [];
                const avail = movement.available_dates || [];
                shadowMovement.availableDates = avail.map(d => {
                    const today = localDateKey();
                    const parts = d.split('-').map(Number);
                    const label = d === today
                        ? t('common.today')
                        : formatDateOnly(d, { weekday: 'short' }) + ' ' + parts[2] + '.' + parts[1];
                    return { key: d, label };
                });
                shadowMovement.selectedDate = movement.selected_date || avail[avail.length - 1] || null;
            }
            function applyPattern(fingerprint) {
                const month = haCurrentMonth();
                (fingerprint?.seasonal || []).filter(s => s.month === month).forEach(s => {
                    shadowMovement.typicalData[s.hour] = {
                        shadowPct: Math.round(s.avg_percent || s.intensity || 0),
                        cause: SHADOW_CAUSE_LABELS[s.cause] || s.cause || '--',
                        rate: Math.round((s.rate || 0) * 100),
                    };
                });

            }
            async function loadPart(url, apply) {
                try {
                    const data = await SFMLApi.fetch(url, { forceRefresh: true });
                    if (disposed) return;
                    if (!data?.success) throw new Error('Unavailable shadow data');
                    syncTimeContext(data);
                    if (!shadowMovement.loaded) shadowMovement.currentHour = smCurrentHourInRange();
                    apply(data);
                    shadowMovement.loaded = true;
                    smUpdateHour(shadowMovement.currentHour);
                    await nextTick();
                    setTimeout(() => { if (!disposed) smRenderTimeline(); }, 150);
                } catch {
                    if (!disposed) blocks.movement = 'error';
                }
            }
            await Promise.allSettled([
                loadPart('/api/sfml_stats/solar/shadow_movement?days=7', applyMovement),
                loadPart('/api/sfml_stats/solar/shadow_fingerprint', applyPattern),
            ]);
            if (!disposed && blocks.movement === 'loading') blocks.movement = 'ready';
        }

        function smSelectDate(key) {
            shadowMovement.selectedDate = key;
            smUpdateHour(shadowMovement.currentHour);
            smRenderTimeline();
        }

        function smGetCurrentDateData() {
            const sel = shadowMovement.selectedDate;
            if (!sel || sel === 'typical') return null;
            return shadowMovement.allDates[sel] || null;
        }

        function smUpdateHour(hour) {
            shadowMovement.currentHour = parseInt(hour);
            const h = String(shadowMovement.currentHour);

            if (shadowMovement.selectedDate !== 'typical') {
                const dateData = smGetCurrentDateData();
                const hd = dateData ? dateData[h] : null;
                if (hd) {
	                    const groups = hd.groups || {};
	                    const sh = hd.shadow || {};
	                    const cleanShadow = hd.clean_shadow || null;
	                    const panels = smBuildPanelsFromGroups(groups);
	                    const summary = smSummarizePanels(panels, cleanShadow, sh);
	                    shadowMovement.hourData = {
	                        ...summary,
	                        panels,
	                    };
	                } else {
	                    shadowMovement.hourData = {
	                        shadowPct: 0, efficiency: 0, cause: t('common.noData'), lossKwh: 0,
	                        panels: smBuildPanelsFromGroups({}, 0),
	                        validPanelsCount: 0, excludedPanelsCount: 0, throttledPanelsCount: 0,
	                    };
	                }
	            } else {
	                const d = shadowMovement.typicalData[parseInt(h)] || {};
	                const eff = d.shadowPct ? Math.max(0, 100 - d.shadowPct) : 100;
                shadowMovement.hourData = {
	                    shadowPct: d.shadowPct || 0,
	                    efficiency: eff,
	                    cause: d.cause || t('solar.movement.noShadow'),
	                    lossKwh: 0,
	                    panels: (shadowMovement.groupNames.length ? shadowMovement.groupNames : ['']).map((name, index) => ({
	                        name: name || t('solar.movement.groupFallback', { n: index + 1 }),
	                        efficiencyValue: eff,
	                        efficiencyLabel: `${eff}%`,
	                        shadowPct: d.shadowPct || 0,
	                        shadowLabel: `${window.SFMLI18n.formatNumber(d.shadowPct || 0, 0)}% ${t('solar.movement.shadowShort')}`,
	                        actualLabel: '--',
	                        sourceLabel: t('solar.movement.forecastValue'),
	                        severity: smShadowSeverity(d.shadowPct || 0, true),
	                        statusLabel: smShadowStatusLabel(d.shadowPct || 0, true),
	                        excluded: false,
	                    })),
	                    validPanelsCount: shadowMovement.groupNames.length || 1,
	                    excludedPanelsCount: 0,
	                    throttledPanelsCount: 0,
	                };
	            }
	        }

        function smOnSlider(val) {
            smUpdateHour(val);
            smRenderTimeline();
        }

        function setShadowMode() {};

        function smToggleAutoPlay() {
            if (shadowMovement.playing) {
                clearInterval(smAutoPlayTimer);
                shadowMovement.playing = false;
            } else {
                shadowMovement.playing = true;
                shadowMovement.currentHour = 6;
                smUpdateHour(6);
                smAutoPlayTimer = setInterval(() => {
                    let next = shadowMovement.currentHour + 1;
                    if (next > 20) { next = 6; }
                    smUpdateHour(next);
                    smRenderTimeline();
                }, 1500);
            }
        }

        function smRenderTimeline() {
            const el = document.querySelector('.sm-timeline-target');
            if (!el) return;
            if (!smTimeline) smTimeline = echarts.init(el);

	            function smHourCleanShadowValue(hour) {
	                if (shadowMovement.selectedDate !== 'typical') {
	                    const dateData = smGetCurrentDateData();
	                    if (dateData) {
	                        const hd = dateData[String(hour)];
	                        const clean = hd?.clean_shadow;
	                        if (clean && smNumber(clean.pct) != null) {
	                            return (clean.valid_groups || 0) > 0 ? smRoundPct(clean.pct) : 0;
	                        }
	                        if (hd?.groups) {
	                            return smSummarizePanels(smBuildPanelsFromGroups(hd.groups), null, hd.shadow || {}).shadowPct;
	                        }
	                        return hd?.shadow?.pct || 0;
	                    }
	                    return 0;
	                }
	                return (shadowMovement.typicalData[hour] || {}).shadowPct || 0;
	            }

	            const data = smHourRange.map(h => smHourCleanShadowValue(h));

            smTimeline.setOption({
                backgroundColor: 'transparent',
                grid: { left: 30, right: 10, top: 5, bottom: 20 },
                tooltip: {
                    trigger: 'axis', confine: true,
                    backgroundColor: getThemeColor('--bg-app', 'rgba(10,14,20,0.95)'),
                    borderColor: getThemeColor('--border-default', window.sfmlThemeColor?.("--text-primary", 0.1) || "rgba(245, 238, 227, 0.1)"),
                    textStyle: { color: getThemeColor('--text-primary', '#f0f6fc'), fontSize: 12 },
                    formatter: function(p) {
                        return p[0].axisValue + '<br/>' + t('solar.movement.timelineShadow') + ': <b>' + p[0].value + '%</b>';
                    },
                },
                xAxis: {
                    type: 'category',
                    data: smHourRange.map(h => h + ':00'),
                    axisLabel: { color: getThemeColor('--text-secondary', '#6e7681'), fontSize: 12 },
                    axisLine: { lineStyle: { color: getThemeColor('--border-default', window.sfmlThemeColor?.("--text-primary", 0.1) || "rgba(245, 238, 227, 0.1)") } },
                },
                yAxis: { type: 'value', max: 100, show: false },
                series: [{
                    type: 'bar',
                    data: data.map((v, i) => ({
                        value: v,
                        itemStyle: {
                            color: v >= 60 ? (window.sfmlThemeColor?.("--danger") || "#ef4444") : v >= 30 ? (window.sfmlThemeColor?.("--warning") || "#f59e0b") : v > 5 ? (window.sfmlThemeColor?.("--solar") || "#eab308") : (window.sfmlThemeColor?.("--success", 0.3) || 'rgba(34,197,94,0.3)'),
                            borderRadius: [2, 2, 0, 0],
                            opacity: smHourRange[i] === shadowMovement.currentHour ? 1 : 0.4,
                        },
                    })),
                    barMaxWidth: 20,
                }],
            }, true);
        }

        const yearOverview = computed(() => {
            const a = annualData.value;
            if (!a?.annual) return null;
            const ann = a.annual;
            const rec = a.records || {};
            const sys = a.system || {};
            // Get peak from summary daily_stats (alltime_peak)
            const peakW = rec.peak_power_w || summaryData.value?.alltime_peak?.watts || summaryData.value?.daily_stats?.peak_solar_w || (blocks.summary === 'ready' ? 0 : null);
            return {
                optimistic: window.SFMLI18n.formatNumber(ann.optimistic_kwh || 0, 0),
                expected: window.SFMLI18n.formatNumber(ann.yield_kwh || 0, 0),
                pessimistic: window.SFMLI18n.formatNumber(ann.pessimistic_kwh || 0, 0),
                bestDay: window.SFMLI18n.formatNumber(rec.best_day_kwh || 0, 2),
                bestDayDate: rec.best_day_date || '--',
                peakPower: peakW == null ? '--' : window.SFMLI18n.formatNumber(peakW, 0),
                installedKwp: window.SFMLI18n.formatNumber(sys.installed_kwp || 0, 2),
                panelGroups: (sys.panel_groups || [])
                    .filter(pg => {
                        const name = String(pg.original_name || pg.group_name || '').trim();
                        return name && !/^_+pgm_temp_/i.test(name);
                    })
                    .sort((a, b) => {
                        const ak = panelGroupSortKey(a.original_name || a.group_name);
                        const bk = panelGroupSortKey(b.original_name || b.group_name);
                        if (ak[0] !== bk[0]) return ak[0] - bk[0];
                        if (ak[1] !== bk[1]) return ak[1] - bk[1];
                        return ak[2].localeCompare(bk[2]);
                    })
                    .map(pg => ({
                        name: pg.group_name,
                        factor: window.SFMLI18n.formatNumber(pg.global_factor || 0, 3),
                        samples: pg.sample_count || 0,
                    })),
            };
        });

        const summaryData = ref(null);

        const SHADOW_CAUSE_COLORS = {
            low_radiation: '#94a3b8', low_sun_angle: (window.sfmlThemeColor?.("--solar") || "#f59e0b"), panel_frost: (window.sfmlThemeColor?.("--accent") || "#38bdf8"),
            panel_frost_snow: (window.sfmlThemeColor?.("--accent") || "#38bdf8"), snow_frost: (window.sfmlThemeColor?.("--accent") || "#38bdf8"),
            building_tree_obstruction: (window.sfmlThemeColor?.("--danger") || "#ef4444"), possible_obstruction: (window.sfmlThemeColor?.("--house") || "#f97316"),
            weather_clouds: '#64748b', clouds: '#64748b', unknown: '#4b5563',
            weather_better_than_forecast: (window.sfmlThemeColor?.("--success") || "#10b981"),
        };
        // Look up via i18n so the label changes with the active locale.
        const shadowCauseLabel = (cause) => {
            const map = {
                low_radiation: 'solar.cause.lowRadiation',
                low_sun_angle: 'solar.cause.lowSunAngle',
                panel_frost: 'solar.cause.panelFrost',
                panel_frost_snow: 'solar.cause.panelFrost',
                snow_frost: 'solar.cause.panelFrost',
                building_tree_obstruction: 'solar.cause.confirmedObstruction',
                possible_obstruction: 'solar.cause.possibleObstruction',
                weather_clouds: 'solar.cause.clouds',
                clouds: 'solar.cause.clouds',
                unknown: 'common.unknown',
                weather_better_than_forecast: 'solar.cause.betterThanForecast',
            };
            return map[cause] ? t(map[cause]) : cause;
        };
        // Backwards-compat object form used elsewhere in this file
        const SHADOW_CAUSE_LABELS = new Proxy({}, { get: (_, k) => shadowCauseLabel(k) });

        function formatDay(dateStr) {
            return formatDateOnly(dateStr, { weekday: 'short', day: 'numeric', month: 'numeric' });
        }

        let disposed = false;
        const blocks = reactive({
            annual: 'loading', summary: 'loading', solar: 'loading', shadow: 'loading',
            comparison: 'loading', movement: null,
        });

        async function loadData() {
            const generation = SFMLApi.generation;
            const active = () => !disposed && generation === SFMLApi.generation;
            const stale = data => data && SFMLApi.isCurrent && !SFMLApi.isCurrent(data, generation);
            const targets = {
                annual: annualData, summary: summaryData, solar: solarDailyData,
                shadow: shadowData,
            };
            const endpoints = {
                annual: '/api/sfml_stats/annual_forecast', summary: '/api/sfml_stats/summary?scope=solar',
                solar: '/api/sfml_stats/solar?days=7', shadow: '/api/sfml_stats/shadow_analytics?days=30',
            };
            const retried = new Set();

            function draw(name, attempts = 10) {
                if (!active() || blocks[name] !== 'ready') return;
                try {
                    if (name === 'annual' || name === 'summary') {
                        // Never label a measured month as estimated while history is pending.
                        if (blocks.summary !== 'ready') return;
                        const el = document.querySelector('.monthly-chart-target');
                        if (!el || !el.offsetWidth) {
                            if (attempts > 1) setTimeout(() => draw(name, attempts - 1), 200);
                            return;
                        }
                        monthlyChartEl.value = el;
                        renderMonthlyChart();
                    } else if (name === 'solar') renderHeatmapChart();
                    else if (name === 'shadow') renderShadowCharts();
                } catch {
                    blocks[name] = 'error';
                }
            }

            function refresh(name) {
                targets[name].value = null;
                if (name === 'summary') monthlyByYear.value = [];
                if ((name === 'annual' || name === 'summary') && monthlyChart) {
                    monthlyChart.dispose(); monthlyChart = null;
                }
                if (retried.has(name)) {
                    blocks[name] = 'error';
                    return;
                }
                retried.add(name);
                return loadBlock(name);
            }

            async function loadBlock(name) {
                blocks[name] = 'loading';
                try {
                    const data = await SFMLApi.fetch(endpoints[name], { forceRefresh: true });
                    if (!active()) return;
                    if (stale(data)) return refresh(name);
                    if (!data || data.success === false || data.error) throw new Error('Unavailable section');
                    syncTimeContext(data);
                    targets[name].value = data;
                    if (name === 'summary') monthlyByYear.value = data.monthly_by_year || [];
                    if (name === 'annual' || name === 'summary') {
                        const other = name === 'annual' ? 'summary' : 'annual';
                        if (stale(targets[other].value)) refresh(other);
                    }
                    if (name === 'solar') processWeek();
                    if (name === 'shadow') processShadow();
                    blocks[name] = 'ready';
                    await nextTick();
                    draw(name);
                } catch (error) {
                    if (!active()) return;
                    if (error?.name === 'AbortError') return refresh(name);
                    blocks[name] = 'error';
                }
            }

            const jobs = Object.keys(endpoints).map(loadBlock);
            jobs.push(loadComparison());
            try {
                const dev = await SFMLApi.ensureDevMode();
                if (!active()) return;
                if (dev.active) {
                    jobs.push(loadShadowFingerprint(), loadShadowMovement());
                    if (blocks.shadow === 'ready') {
                        processShadow();
                        await nextTick();
                        draw('shadow');
                    }
                }
            } catch {
                // DEV state unavailable: DEV-only blocks stay hidden.
            }
            await Promise.allSettled(jobs);
        }

        function formatDiscardedLearning(o) {
            const discarded = o.discarded_learning_hours_count || 0;
            if (discarded <= 0) return '0 h';

            const reasonLabels = {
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
            const breakdown = o.discarded_learning_reason_breakdown || {};
            const parts = Object.entries(breakdown)
                .filter(([, hours]) => hours > 0)
                .map(([reason, hours]) => `${hours} h ${reasonLabels[reason] || reason}`);

            return parts.length > 0 ? parts.join(', ') : `${discarded} h`;
        }

        function processWeek() {
            // Weekly rows
            const daily = solarDailyData.value?.data?.daily || [];
            weeklyRows.value = daily.slice(-7).map(d => {
                const o = d.overall || {};
                const actual = o.actual_total_kwh || 0;
                const forecast = o.predicted_total_kwh || 0;
                const delta = forecast > 0 ? (((actual - forecast) / forecast) * 100) : 0;
                const forecastError = o.forecast_error_vs_sot_percent != null
                    ? parseFloat(o.forecast_error_vs_sot_percent.toFixed(1))
                    : o.yield_delta_vs_forecast_percent != null
                        ? parseFloat(o.yield_delta_vs_forecast_percent.toFixed(1))
                        : o.forecast_error_vs_actual_percent != null
                            ? parseFloat(o.forecast_error_vs_actual_percent.toFixed(1))
                            : (forecast > 0 ? (((actual - forecast) / forecast) * 100) : null);
                const forecastAccuracy = o.forecast_accuracy_vs_sot_percent != null
                    ? parseFloat(o.forecast_accuracy_vs_sot_percent.toFixed(1))
                    : o.forecast_accuracy_vs_actual_percent != null
                        ? parseFloat(o.forecast_accuracy_vs_actual_percent.toFixed(1))
                        : (forecastError != null ? Math.max(0, 100 - Math.abs(forecastError)) : null);
                const accuracyValue = forecastAccuracy != null
                    ? parseFloat(forecastAccuracy.toFixed(1))
                    : (o.accuracy_percent != null ? parseFloat(o.accuracy_percent.toFixed(1)) : null);
                const learningHours = o.learning_hours_count ?? o.evaluation_hours_count ?? null;
                const learningCandidates = o.learning_candidate_hours_count ?? o.production_candidate_hours_count ?? null;
                return {
                    day: formatDay(d.date),
                    actual: window.SFMLI18n.formatNumber(actual, 2),
                    forecast: window.SFMLI18n.formatNumber(forecast, 2),
                    delta: parseFloat(delta.toFixed(1)),
                    deltaColor: forecastBandColor(delta),
                    forecastError: forecastError != null ? parseFloat(forecastError.toFixed(1)) : null,
                    forecastErrorColor: forecastBandColor(forecastError),
                    forecastErrorText: forecastError != null
                        ? `${forecastError >= 0 ? '+' : ''}${window.SFMLI18n.formatNumber(forecastError, 1)}%`
                        : '--',
                    accuracyValue,
                    accuracyColor: forecastBandColorFromAccuracy(accuracyValue),
                    accuracyBg: forecastBandBackgroundFromAccuracy(accuracyValue),
                    accuracy: accuracyValue != null ? window.SFMLI18n.formatNumber(accuracyValue, 1) + '%' : '--',
                    learningBasis: learningHours != null && learningCandidates != null
                        ? `${learningHours}/${learningCandidates} h`
                        : '--',
                    discardedLearning: formatDiscardedLearning(o),
                    peak: o.actual_peak_kwh != null ? window.SFMLI18n.formatNumber(o.actual_peak_kwh, 2) + ' kWh' : '--',
                };
            });
        }

        function processShadow() {
            // Shadow stats
            const sh = shadowData.value?.data;
            publicShadowKwh.value = sh?.public_summary?.today_loss_kwh ?? null;
            if (devOn.value && sh?.stats) {
                shadowStats.value = {
                    totalLoss: window.SFMLI18n.formatNumber(sh.stats.total_loss_kwh || 0, 1),
                    hours: sh.stats.shadow_hours || 0,
                    efficiency: sh.stats.avg_efficiency != null
                        ? window.SFMLI18n.formatNumber(sh.stats.avg_efficiency * 100, 0)
                        : null,
                    daysAnalyzed: sh.stats.days_analyzed || 0,
                };
            }
        }

        function renderMonthlyChart() {
            // Use direct DOM query as fallback for ref binding in IIFE
            const el = monthlyChartEl.value || document.querySelector('.monthly-chart-target');
            if (!el || el.offsetWidth === 0) return;
            if (!monthlyChart) monthlyChart = echarts.init(el);

            // Use real monthly data from DB (monthly_by_year) + forecast estimates
            const realData = monthlyByYear.value || [];
            const forecastMonths = annualData.value?.months || [];

            // Build year→month→kwh map from REAL data (aggregate duplicates)
            const years = {};
            realData.forEach(m => {
                const y = String(m.year);
                if (!years[y]) years[y] = {};
                if (years[y][m.month]) {
                    years[y][m.month].kwh += m.total_kwh;
                    years[y][m.month].days += m.days;
                } else {
                    years[y][m.month] = { kwh: m.total_kwh, measured: true, days: m.days };
                }
            });

            // Add forecast estimates for months without real data (2026 only)
            forecastMonths.forEach(m => {
                const y = String(m.year);
                if (!years[y]) years[y] = {};
                if (!years[y][m.month]) {
                    // No real data — use estimate
                    years[y][m.month] = {
                        kwh: m.projected_yield_kwh || 0,
                        measured: false,
                        days: m.total_days,
                    };
                }
            });

            const yearKeys = Object.keys(years).sort();

            // Colors per year
            const yearColors = { '2025': (window.sfmlThemeColor?.("--grid") || "#6366f1"), '2026': (window.sfmlThemeColor?.("--solar") || "#fbbf24"), '2027': (window.sfmlThemeColor?.("--success") || "#22c55e") };
            // Older years (historical backfill) get their own muted tones instead of one shared grey.
            const olderYearPalette = ["#94a3b8", "#64748b", "#a78bfa", "#38bdf8", "#f472b6"];
            Object.keys(years).sort().reverse().filter((year) => !yearColors[year]).forEach((year, index) => {
                yearColors[year] = olderYearPalette[index % olderYearPalette.length];
            });

            const series = yearKeys.map(year => {
                const color = yearColors[year] || '#8b949e';
                const data = [];
                for (let m = 1; m <= 12; m++) {
                    const entry = years[year]?.[m];
                    if (entry && entry.kwh > 0) {
                        data.push({
                            value: entry.kwh,
                            itemStyle: {
                                color: color,
                                opacity: entry.measured ? 1.0 : 0.3,
                                borderRadius: [3, 3, 0, 0],
                            },
                        });
                    } else {
                        data.push({ value: 0 });
                    }
                }
                return {
                    name: year,
                    type: 'bar',
                    itemStyle: { color: color },
                    data: data,
                    barMaxWidth: 32,
                    barGap: '20%',
                };
            });

            monthlyChart.setOption({
                backgroundColor: 'transparent',
                tooltip: {
                    trigger: 'axis', confine: true,
                    backgroundColor: getThemeColor('--bg-app', 'rgba(10, 14, 20, 0.95)'),
                    borderColor: getThemeColor('--border-default', window.sfmlThemeColor?.("--text-primary", 0.1) || "rgba(245, 238, 227, 0.1)"),
                    textStyle: { color: getThemeColor('--text-primary', '#f0f6fc'), fontSize: 12, fontFamily: 'var(--font-mono)' },
                    formatter: function(params) {
                        let s = '<b>' + params[0].axisValue + '</b><br/>';
                        params.forEach(p => {
                            if (p.value > 0) {
                                s += '<span style="color:' + (yearColors[p.seriesName] || '#8b949e') + '">'
                                    + '● ' + p.seriesName + ':</span> '
                                    + window.SFMLI18n.formatNumber(p.value, 1) + ' kWh<br/>';
                            }
                        });
                        return s;
                    },
                },
                legend: {
                    bottom: 0,
                    textStyle: { color: getThemeColor('--text-secondary', '#8b949e'), fontSize: 12 },
                    data: yearKeys,
                },
                grid: { left: 55, right: 20, top: 15, bottom: 40 },
                xAxis: {
                    type: 'category',
                    data: MONTH_NAMES,
                    axisLine: { lineStyle: { color: getThemeColor('--border-default', window.sfmlThemeColor?.("--text-primary", 0.1) || "rgba(245, 238, 227, 0.1)") } },
                    axisLabel: { color: getThemeColor('--text-secondary', '#8b949e'), fontSize: 12 },
                },
                yAxis: {
                    type: 'value',
                    name: 'kWh',
                    nameTextStyle: { color: getThemeColor('--text-secondary', '#6e7681'), fontSize: 12 },
                    splitLine: { lineStyle: { color: getThemeColor('--border-default', window.sfmlThemeColor?.("--text-primary", 0.05) || "rgba(245, 238, 227, 0.05)") } },
                    axisLabel: { color: getThemeColor('--text-secondary', '#8b949e'), fontSize: 12 },
                },
                series: series,
                animationDuration: 1000,
                animationEasing: 'cubicOut',
            }, true);
        }

        let heatmapChart = null;
        let causesChart = null;
        let lossChart = null;

        function renderHeatmapChart() {
            const el = document.querySelector('.heatmap-chart-target');
            if (!el || !solarDailyData.value?.data?.hourly) return;
            if (!heatmapChart) heatmapChart = echarts.init(el);

            const hourly = solarDailyData.value.data.hourly;
            const hours = [];
            for (let h = 6; h <= 20; h++) hours.push(String(h).padStart(2, '0') + ':00');

            // Group by date → build heatmap data [dayIdx, hourIdx, value]
            const dayMap = {};
            hourly.forEach(h => {
                const dt = h.target_date;
                const hr = h.target_hour;
                if (hr < 6 || hr > 20) return;
                if (!dayMap[dt]) dayMap[dt] = {};
                dayMap[dt][hr] = (h.actual_kwh || 0) * 1000; // Convert to Wh for better readability
            });

            const dates = Object.keys(dayMap).sort();
            const dateLabels = dates.map(d => { const p = d.split('-'); return p[2] + '.' + p[1]; });
            let maxVal = 0;

            const heatData = [];
            dates.forEach((date, dayIdx) => {
                for (let h = 6; h <= 20; h++) {
                    const val = dayMap[date]?.[h] || 0;
                    if (val > maxVal) maxVal = val;
                    heatData.push([dayIdx, h - 6, val]);
                }
            });

            heatmapChart.setOption({
                backgroundColor: 'transparent',
                tooltip: {
                    backgroundColor: getThemeColor('--bg-app', 'rgba(10,14,20,0.95)'),
                    borderColor: getThemeColor('--border-default', window.sfmlThemeColor?.("--text-primary", 0.1) || "rgba(245, 238, 227, 0.1)"),
                    textStyle: { color: getThemeColor('--text-primary', '#f0f6fc'), fontSize: 12, fontFamily: 'var(--font-mono)' },
                    formatter: p => {
                        const date = dateLabels[p.data[0]] || '';
                        const hour = hours[p.data[1]] || '';
                        const val = p.data[2] || 0;
                        return date + ' · ' + hour + '<br/><b style="color:var(--solar, #fbbf24)">' + window.SFMLI18n.formatNumber(val, 0) + ' Wh</b>';
                    },
                },
                grid: { left: 60, right: 30, top: 10, bottom: 40 },
                xAxis: {
                    type: 'category',
                    data: dateLabels,
                    axisLine: { lineStyle: { color: getThemeColor('--border-default', window.sfmlThemeColor?.("--text-primary", 0.1) || "rgba(245, 238, 227, 0.1)") } },
                    axisLabel: { color: getThemeColor('--text-secondary', '#8b949e'), fontSize: 12 },
                    splitArea: { show: false },
                },
                yAxis: {
                    type: 'category',
                    data: hours,
                    axisLine: { lineStyle: { color: getThemeColor('--border-default', window.sfmlThemeColor?.("--text-primary", 0.1) || "rgba(245, 238, 227, 0.1)") } },
                    axisLabel: { color: getThemeColor('--text-secondary', '#8b949e'), fontSize: 12 },
                    splitArea: { show: false },
                },
                visualMap: {
                    min: 0,
                    max: Math.max(maxVal, 100),
                    calculable: false,
                    orient: 'horizontal',
                    right: 10,
                    bottom: 0,
                    inRange: {
                        color: [(window.sfmlThemeColor?.("--bg-card") || "#1a1a2e"), (window.sfmlThemeColor?.("--copper", 0.35) || "#4a2800"), (window.sfmlThemeColor?.("--copper", 0.7) || "#8b4513"), (window.sfmlThemeColor?.("--copper") || "#d2691e"), (window.sfmlThemeColor?.("--warning") || "#ff8c00"), (window.sfmlThemeColor?.("--amber") || "#fbbf24"), (window.sfmlThemeColor?.("--amber-hi") || "#fef08a")],
                    },
                    textStyle: { color: '#6e7681', fontSize: 12 },
                    formatter: v => window.SFMLI18n.formatNumber(v, 0) + ' Wh',
                },
                series: [{
                    type: 'heatmap',
                    data: heatData,
                    emphasis: {
                        itemStyle: { shadowBlur: 10, shadowColor: 'rgba(0,0,0,0.5)' },
                    },
                    itemStyle: { borderWidth: 1, borderColor: 'rgba(0,0,0,0.2)', borderRadius: 2 },
                }],
                animationDuration: 800,
            }, true);
        }

        function renderShadowCharts() {
            const sh = shadowData.value?.data;
            if (!sh) return;

            // Causes Donut
            const causesEl = document.querySelector('.shadow-causes-target');
            if (causesEl && sh.causes) {
                if (!causesChart) causesChart = echarts.init(causesEl);
                const pieData = Object.entries(sh.causes).map(([key, hours]) => ({
                    name: SHADOW_CAUSE_LABELS[key] || key,
                    value: hours,
                    itemStyle: { color: SHADOW_CAUSE_COLORS[key] || '#64748b' },
                }));
                causesChart.setOption({
                    backgroundColor: 'transparent',
                    tooltip: { trigger: 'item', backgroundColor: getThemeColor('--bg-app', 'rgba(10,14,20,0.95)'), textStyle: { color: getThemeColor('--text-primary', '#f0f6fc') }, formatter: p => p.name + ': ' + p.value + 'h (' + window.SFMLI18n.formatNumber(p.percent, 1) + '%)' },
                    series: [{
                        type: 'pie', radius: ['40%', '72%'],
                        data: pieData,
                        label: { show: true, color: getThemeColor('--text-secondary', '#8b949e'), fontSize: 12, formatter: '{b}\n{d}%' },
                        labelLine: { lineStyle: { color: getThemeColor('--border-default', window.sfmlThemeColor?.("--text-primary", 0.15) || "rgba(245, 238, 227, 0.15)") } },
                        emphasis: { itemStyle: { shadowBlur: 10, shadowColor: 'rgba(0,0,0,0.3)' } },
                    }],
                    animationDuration: 1000,
                }, true);
            }

            // Daily Loss Bars
            const lossEl = document.querySelector('.shadow-loss-target');
            if (lossEl && sh.daily_loss) {
                if (!lossChart) lossChart = echarts.init(lossEl);
                const dates = sh.daily_loss.map(d => { const p = d.date.split('-'); return p[2] + '.' + p[1]; });
                const losses = sh.daily_loss.map(d => d.loss_kwh || 0);
                lossChart.setOption({
                    backgroundColor: 'transparent',
                    tooltip: { trigger: 'axis', confine: true, backgroundColor: getThemeColor('--bg-app', 'rgba(10,14,20,0.95)'), textStyle: { color: getThemeColor('--text-primary', '#f0f6fc'), fontSize: 12 }, formatter: p => p[0].axisValue + '<br/>' + t('solar.shadow.referenceGap') + ': <b>' + window.SFMLI18n.formatNumber(p[0].value, 2) + ' kWh</b>' },
                    grid: { left: 45, right: 15, top: 10, bottom: 40 },
                    xAxis: { type: 'category', data: dates, axisLabel: { color: getThemeColor('--text-secondary', '#6e7681'), fontSize: 12, rotate: 45 }, axisLine: { lineStyle: { color: getThemeColor('--border-default', window.sfmlThemeColor?.("--text-primary", 0.1) || "rgba(245, 238, 227, 0.1)") } } },
                    yAxis: { type: 'value', name: 'kWh', nameTextStyle: { color: getThemeColor('--text-secondary', '#6e7681'), fontSize: 12 }, splitLine: { lineStyle: { color: getThemeColor('--border-default', window.sfmlThemeColor?.("--text-primary", 0.05) || "rgba(245, 238, 227, 0.05)") } }, axisLabel: { color: getThemeColor('--text-secondary', '#6e7681'), fontSize: 12 } },
                    series: [{ type: 'bar', data: losses, itemStyle: { color: { type: 'linear', x: 0, y: 0, x2: 0, y2: 1, colorStops: [{ offset: 0, color: (window.sfmlThemeColor?.("--danger") || "#ef4444") }, { offset: 1, color: (window.sfmlThemeColor?.("--danger") || "#991b1b") }] }, borderRadius: [3,3,0,0] }, barMaxWidth: 16 }],
                    animationDuration: 800,
                }, true);
            }
        }

        function renderComparisonChart() {
            const el = comparisonChartEl.value || document.querySelector('.comparison-chart-target');
            const data = forecastComparisonData.value;
            if (!el || !data || !el.offsetWidth) return;
            if (!comparisonChart) comparisonChart = echarts.init(el);

            const dates = data.dates || [];
            const labels = dates.map(day => formatDateOnly(day, { day: 'numeric', month: 'numeric' }));
            const actual = data.actual || [];
            const sources = data.sources || [];
            const byQuality = comparisonView.value === 'quality';
            const actualName = t('solar.movement.actual');
            const textColor = getThemeColor('--text-secondary', '#8b949e');
            const lineColor = getThemeColor('--border-default', window.sfmlThemeColor?.('--text-primary', 0.1) || 'rgba(245, 238, 227, 0.1)');
            const fmt = (value, digits) => window.SFMLI18n.formatNumber(value, digits);
            const lineStyles = { sfml: 'solid', external_1: 'dashed', external_2: 'dotted' };

            const series = [];
            if (byQuality) {
                sources.forEach(source => {
                    series.push({
                        name: comparisonSourceName(source),
                        type: 'bar',
                        barMaxWidth: 18,
                        data: source.quality || [],
                        itemStyle: { color: comparisonColor(source.key), borderRadius: [2, 2, 0, 0] },
                    });
                });
            } else {
                const actualColor = comparisonColor('actual');
                series.push({
                    name: actualName,
                    type: 'line',
                    data: actual,
                    smooth: true,
                    symbol: 'circle',
                    symbolSize: 6,
                    z: 3,
                    lineStyle: { color: actualColor, width: 3 },
                    itemStyle: { color: actualColor },
                    areaStyle: {
                        color: {
                            type: 'linear', x: 0, y: 0, x2: 0, y2: 1,
                            colorStops: [
                                { offset: 0, color: window.sfmlThemeColor?.('--success', 0.15) || 'rgba(34, 197, 94, 0.15)' },
                                { offset: 1, color: window.sfmlThemeColor?.('--success', 0.0) || 'rgba(34, 197, 94, 0.0)' },
                            ],
                        },
                    },
                });
                sources.forEach(source => {
                    const color = comparisonColor(source.key);
                    series.push({
                        name: comparisonSourceName(source),
                        type: 'line',
                        data: source.values || [],
                        smooth: true,
                        symbol: source.key === 'sfml' ? 'circle' : 'none',
                        symbolSize: 5,
                        lineStyle: { color, width: source.key === 'sfml' ? 2.5 : 1.5, type: lineStyles[source.key] || 'dotted' },
                        itemStyle: { color },
                    });
                });
            }

            comparisonChart.setOption({
                backgroundColor: 'transparent',
                aria: { enabled: true },
                tooltip: {
                    trigger: 'axis', confine: true,
                    axisPointer: { type: byQuality ? 'shadow' : 'line' },
                    backgroundColor: getThemeColor('--bg-app', 'rgba(10,14,20,0.95)'),
                    borderColor: lineColor,
                    textStyle: { color: getThemeColor('--text-primary', '#f0f6fc'), fontSize: 12, fontFamily: 'var(--font-mono)' },
                    formatter(params) {
                        const index = params[0]?.dataIndex ?? 0;
                        const ist = actual[index];
                        let html = '<b>' + formatDateOnly(dates[index], { weekday: 'short', day: 'numeric', month: 'numeric' }) + '</b><br/>';
                        if (byQuality && ist != null) {
                            html += actualName + ': ' + fmt(ist, 2) + ' kWh<br/>';
                        }
                        params.forEach(item => {
                            if (item.value == null) return;
                            html += '<span style="color:' + item.color + '">● ' + item.seriesName + ':</span> ';
                            html += byQuality ? fmt(item.value, 1) + ' %' : fmt(item.value, 2) + ' kWh';
                            html += '<br/>';
                        });
                        if (data.scored && data.scored[index] === false && ist != null) {
                            html += '<span style="opacity: 0.75;">' + t('solar.forecastComparison.notScored') + '</span>';
                        }
                        return html;
                    },
                },
                legend: { bottom: 0, textStyle: { color: textColor, fontSize: 12 } },
                grid: { left: 48, right: 16, top: 36, bottom: el.offsetWidth < 560 ? 72 : 48, containLabel: false },
                xAxis: {
                    type: 'category',
                    data: labels,
                    axisLine: { lineStyle: { color: lineColor } },
                    axisLabel: { color: textColor, fontSize: 12, hideOverlap: true },
                },
                yAxis: {
                    type: 'value',
                    name: byQuality ? '%' : 'kWh',
                    min: byQuality ? 0 : undefined,
                    max: byQuality ? 100 : undefined,
                    nameTextStyle: { color: textColor, fontSize: 12, align: 'left' },
                    splitLine: { lineStyle: { color: lineColor } },
                    axisLabel: { color: textColor, fontSize: 12, formatter: value => fmt(value, 0) },
                },
                series,
                animationDuration: 600,
                animationEasing: 'cubicOut',
            }, true);
        }

        function handleResize() {
            monthlyChart?.resize();
            heatmapChart?.resize();
            causesChart?.resize();
            lossChart?.resize();
            shadowFingerprintChart?.resize();
            smTimeline?.resize();
            comparisonChart?.resize();
        }

        watch(() => props.config?.theme, () => {
            nextTick(() => {
                if (monthlyChart) { monthlyChart.dispose(); monthlyChart = null; }
                if (blocks.summary === 'ready') renderMonthlyChart();
                if (heatmapChart) { heatmapChart.dispose(); heatmapChart = null; }
                renderHeatmapChart();
                if (causesChart) { causesChart.dispose(); causesChart = null; }
                if (lossChart) { lossChart.dispose(); lossChart = null; }
                renderShadowCharts();
                if (shadowFingerprintChart) { shadowFingerprintChart.dispose(); shadowFingerprintChart = null; }
                renderShadowFingerprint();
                if (smTimeline) { smTimeline.dispose(); smTimeline = null; }
                smRenderTimeline();
                if (comparisonChart) { comparisonChart.dispose(); comparisonChart = null; }
                renderComparisonChart();
            });
        });

        onMounted(async () => {
            window.addEventListener('resize', handleResize);
            await loadData();
        });

        onUnmounted(() => {
            disposed = true;
            shadowFingerprintRequestId++;
            window.removeEventListener('resize', handleResize);
            monthlyChart?.dispose(); monthlyChart = null;
            heatmapChart?.dispose(); heatmapChart = null;
            causesChart?.dispose(); causesChart = null;
            lossChart?.dispose(); lossChart = null;
            shadowFingerprintChart?.dispose(); shadowFingerprintChart = null;
            smTimeline?.dispose(); smTimeline = null;
            comparisonChart?.dispose(); comparisonChart = null;
            if (smAutoPlayTimer) clearInterval(smAutoPlayTimer);
        });

        function originChips(provenance) {
            if (!provenance) return [];
            const chips = [];
            const costKeys = {
                hourly: 'energy.provenance.hourly',
                daily_avg: 'energy.provenance.dailyAvg',
                kwh_only: 'energy.provenance.kwhOnly',
            };
            const costKey = costKeys[provenance.cost_source];
            if (costKey) chips.push({ key: 'cost', label: t(costKey), title: t(costKey + 'Hint') });
            if (provenance.corrected) {
                chips.push({
                    key: 'corrected',
                    label: t('energy.provenance.corrected'),
                    title: t('energy.provenance.correctedHint'),
                });
            }
            const hourKeys = {
                watt_recorder: 'energy.provenance.measured',
                aggregator: 'energy.provenance.calculated',
            };
            const hourKey = hourKeys[provenance.hour_source];
            if (hourKey) chips.push({ key: 'hour', label: t(hourKey), title: t(hourKey + 'Hint') });
            return chips;
        }

        const solarOriginChips = computed(() => originChips(summaryData.value?.provenance));

        return {
            blocks, solarOriginChips,
            monthlyChartEl,
            comparisonChartEl,
            forecastComparisonData, comparisonPeriods, comparisonDays, comparisonView,
            comparisonTiles, comparisonVerdict, comparisonMethod,
            setComparisonDays, setComparisonView,
            dataCoverage, annualKpis, yearOverview,
            shadowStats, weeklyRows, devOn, publicShadowKwh, publicShadowSentence,
            shadowFingerprint, shadowFingerprintEl,
            shadowFingerprintGroupLabel, shadowFingerprintEmptyText,
            selectShadowFingerprintGroup, retryShadowFingerprint,
            shadowMovement, smHourRange, smCurrentMonthName,
            smHasTypicalPattern,
            smSunPosition, smLossColor, smSceneModeLabel, smCauseBadgeClass,
            smEffColor, smPanelStyle, smPanelMeterStyle,
            smOnSlider, setShadowMode, smSelectDate, smToggleAutoPlay,
        };
    },
};

// Style injection
(function injectSolarStyles() {
    if (document.getElementById('solar-page-styles')) return;
    const style = document.createElement('style');
    style.id = 'solar-page-styles';
    style.textContent = `
        .comparison-head {
            display: flex;
            flex-wrap: wrap;
            align-items: flex-start;
            justify-content: space-between;
            gap: var(--space-md);
            margin-bottom: var(--space-md);
        }
        .comparison-heading { min-width: 0; }
        .comparison-controls {
            display: flex;
            flex-wrap: wrap;
            gap: var(--space-sm);
        }
        .comparison-toggle {
            display: flex;
            gap: var(--space-xs);
        }
        .comparison-kpis {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(min(100%, 180px), 1fr));
            margin-bottom: var(--space-sm);
        }
        .comparison-kpi {
            display: flex;
            flex-direction: column;
            gap: var(--space-xs);
        }
        .comparison-kpi .kpi-label {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            gap: var(--space-xs);
        }
        .comparison-swatch {
            flex: none;
            width: 10px;
            height: 10px;
            border-radius: 50%;
        }
        .comparison-verdict { margin: var(--space-sm) 0 var(--space-md); }
        .comparison-method { margin-top: var(--space-sm); }
        @media (max-width: 760px) {
            .comparison-controls { width: 100%; justify-content: space-between; }
        }

        .data-coverage-bar {
            font-size: 0.75rem;
            color: var(--text-muted);
            text-align: center;
            padding: var(--space-xs) var(--space-md);
            margin-bottom: var(--space-md);
            border-bottom: 1px solid var(--border-default);
        }

        .annual-kpi-grid {
            display: grid;
            grid-template-columns: repeat(4, 1fr);
            gap: var(--space-md);
        }

        .annual-kpi {
            background: var(--bg-card);
            border: 1px solid var(--border-default);
            border-radius: var(--radius-md);
            padding: var(--space-md) var(--space-lg);
            text-align: center;
            transition: all var(--transition-normal);
        }

        .annual-kpi:hover {
            background: var(--bg-card-hover);
            transform: translateY(-2px);
        }

        .annual-kpi-value {
            font-size: 1.8rem;
            font-weight: 700;
            font-family: var(--font-mono);
            line-height: 1.2;
        }

        .annual-kpi-coverage {
            font-size: 0.75rem;
            color: var(--text-muted);
            margin-top: var(--space-xs);
        }

        .annual-kpi-label {
            font-size: 0.75rem;
            color: var(--text-muted);
            text-transform: uppercase;
            letter-spacing: 0.06em;
            margin-top: var(--space-xs);
        }

        .forecast-accuracy-footer {
            padding: var(--space-md) 0 0;
            border-top: 1px solid var(--border-default);
            margin-top: var(--space-md);
            display: flex;
            flex-wrap: wrap;
            align-items: center;
        }

        .accuracy-badge {
            display: inline-block;
            padding: 2px 8px;
            border-radius: 4px;
            font-family: var(--font-mono);
            font-size: 0.8rem;
            font-weight: 600;
        }

        .zebra-odd td {
            background: color-mix(in srgb, var(--text-primary) 2%, transparent);
        }

        .shadow-insights {
            margin-top: var(--space-md);
            padding-top: var(--space-md);
            border-top: 1px solid color-mix(in srgb, var(--text-primary) 6%, transparent);
        }
        .shadow-insights-title {
            font-size: 0.85rem;
            color: var(--text-muted);
            margin-bottom: var(--space-sm);
            text-transform: uppercase;
            letter-spacing: 0.05em;
        }
        .shadow-insights-list {
            display: grid;
            gap: 6px;
        }
        .shadow-insight-item {
            display: grid;
            grid-template-columns: 64px 1fr auto;
            gap: var(--space-sm);
            align-items: center;
            padding: 6px 10px;
            border-radius: 6px;
            background: color-mix(in srgb, var(--text-primary) 3%, transparent);
            font-size: 0.85rem;
        }
        .shadow-insight-item.insight-high {
            background: color-mix(in srgb, var(--danger, rgb(239, 68, 68)) 8%, transparent);
            border-left: 3px solid var(--danger, #ef4444);
        }
        .shadow-insight-item.insight-mid {
            background: color-mix(in srgb, var(--solar, rgb(245, 158, 11)) 8%, transparent);
            border-left: 3px solid var(--solar, #f59e0b);
        }
        .insight-time {
            font-family: var(--font-mono);
            font-weight: 600;
            color: var(--text-primary);
        }
        .insight-text { color: var(--text-secondary); }
        .insight-pct {
            font-family: var(--font-mono);
            font-weight: 700;
            color: var(--text-primary);
        }

        .fingerprint-header {
            display: flex;
            align-items: flex-start;
            justify-content: space-between;
            gap: var(--space-md);
        }
        .fingerprint-header-copy {
            min-width: 0;
        }
        .fingerprint-title-row {
            display: flex;
            align-items: center;
            flex-wrap: wrap;
            gap: var(--space-sm);
        }
        .fingerprint-subtitle {
            display: block;
            margin-top: 4px;
            color: var(--text-muted);
            font-size: 0.8rem;
        }
        .fingerprint-scope-badge {
            display: inline-flex;
            align-items: center;
            min-height: 24px;
            padding: 3px 9px;
            border: 1px solid color-mix(in srgb, var(--accent) 35%, var(--border-default));
            border-radius: 999px;
            background: color-mix(in srgb, var(--accent) 10%, transparent);
            color: var(--accent);
            font-size: 0.75rem;
            font-weight: 700;
        }
        .fingerprint-group-control {
            display: grid;
            gap: 4px;
            flex: 0 0 min(220px, 35%);
            color: var(--text-muted);
            font-size: 0.75rem;
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: 0.04em;
        }
        .fingerprint-group-control select {
            width: 100%;
            min-height: 44px;
            text-transform: none;
            letter-spacing: normal;
        }
        .fingerprint-status {
            display: flex;
            min-height: 220px;
            align-items: center;
            justify-content: center;
            gap: var(--space-sm);
            color: var(--text-secondary);
            text-align: center;
        }
        .fingerprint-status-error {
            flex-direction: column;
        }
        .fingerprint-status-error button {
            min-height: 40px;
            padding: 8px 14px;
            border: 1px solid var(--border-default);
            border-radius: var(--radius-md);
            background: var(--surface-inset);
            color: var(--text-primary);
            cursor: pointer;
        }

        .sm-panel-container {
            padding: var(--space-md);
            border: 1px solid var(--border-default);
            border-radius: var(--radius-md);
            background:
                radial-gradient(circle at top, color-mix(in srgb, var(--accent, rgb(56, 189, 248)) 8%, transparent), transparent 40%),
                linear-gradient(180deg, rgba(4, 8, 18, 0.92), rgba(10, 14, 24, 0.86));
            margin-bottom: var(--space-md);
        }
        .sm-scene-header {
            display: flex;
            justify-content: space-between;
            align-items: flex-start;
            gap: var(--space-md);
            margin-bottom: var(--space-md);
        }
        .sm-scene-title {
            font-size: 0.95rem;
            font-weight: 700;
            color: var(--text-primary);
        }
        .sm-scene-subtitle {
            font-size: 0.78rem;
            color: var(--text-secondary);
            margin-top: 4px;
        }
        .sm-scene-badges {
            display: flex;
            flex-wrap: wrap;
            justify-content: flex-end;
            gap: 8px;
        }
        .sm-badge {
            display: inline-flex;
            align-items: center;
            gap: 6px;
            padding: 6px 10px;
            border-radius: 999px;
            border: 1px solid color-mix(in srgb, var(--text-primary) 8%, transparent);
            background: color-mix(in srgb, var(--text-primary) 5%, transparent);
            color: var(--text-secondary);
            font-size: 0.75rem;
            font-weight: 700;
            letter-spacing: 0.01em;
        }
        .sm-sun-track {
            position: relative;
            height: 40px;
            margin-bottom: var(--space-md);
        }
        .sm-sun-line {
            position: absolute;
            left: 0;
            right: 0;
            top: 20px;
            border-bottom: 1px dashed color-mix(in srgb, var(--text-primary) 12%, transparent);
        }
        .sm-sun-glow {
            position: absolute;
            top: 5px;
            width: 54px;
            height: 24px;
            transform: translateX(-50%);
            background: radial-gradient(circle, color-mix(in srgb, var(--solar, rgb(251, 191, 36)) 28%, transparent), color-mix(in srgb, var(--solar, rgb(251, 191, 36)) 0%, transparent));
            filter: blur(2px);
        }
        .sm-sun {
            position: absolute;
            top: 2px;
            font-size: 1.5rem;
            transform: translateX(-50%);
            transition: left 0.8s cubic-bezier(0.22, 1, 0.36, 1);
            filter: drop-shadow(0 0 8px color-mix(in srgb, var(--solar, rgb(251, 191, 36)) 60%, transparent));
        }
        .sm-panels {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
            gap: var(--space-lg);
            margin-bottom: var(--space-md);
        }
        .sm-panel {
            position: relative;
            border: 1px solid var(--border-default);
            border-radius: var(--radius-md);
            padding: var(--space-lg);
            text-align: center;
            overflow: hidden;
            transition: all 0.6s ease;
            min-height: 156px;
            display: flex;
            flex-direction: column;
            justify-content: flex-start;
            gap: var(--space-sm);
            background: color-mix(in srgb, var(--text-primary) 2%, transparent);
        }
        .sm-panel-top {
            display: flex;
            justify-content: space-between;
            align-items: center;
            gap: 8px;
            z-index: 1;
        }
        .sm-panel-label {
            font-size: 0.85rem;
            font-weight: 700;
            color: var(--text-primary);
            z-index: 1;
            text-align: left;
        }
        .sm-panel-status {
            z-index: 1;
            font-size: 0.75rem;
            font-weight: 800;
            padding: 5px 8px;
            border-radius: 999px;
            letter-spacing: 0.01em;
            border: 1px solid transparent;
            white-space: nowrap;
        }
        .sm-panel-status.severity-heavy,
        .sm-badge.severity-heavy {
            color: var(--danger, #fecaca);
            background: color-mix(in srgb, var(--danger, rgb(239, 68, 68)) 14%, transparent);
            border-color: color-mix(in srgb, var(--danger, rgb(239, 68, 68)) 28%, transparent);
        }
	        .sm-panel-status.severity-forecast {
	            color: var(--grid, #bfdbfe);
	            background: color-mix(in srgb, var(--grid, rgb(59, 130, 246)) 14%, transparent);
	            border-color: color-mix(in srgb, var(--grid, rgb(59, 130, 246)) 28%, transparent);
	        }
	        .sm-panel-status.severity-throttled,
	        .sm-badge.severity-throttled {
	            color: var(--grid, #bfdbfe);
	            background: color-mix(in srgb, var(--grid, rgb(59, 130, 246)) 16%, transparent);
	            border-color: color-mix(in srgb, var(--grid, rgb(59, 130, 246)) 32%, transparent);
	        }
        .sm-panel-status.severity-medium,
        .sm-badge.severity-medium {
            color: var(--solar, #fde68a);
            background: color-mix(in srgb, var(--solar, rgb(245, 158, 11)) 14%, transparent);
            border-color: color-mix(in srgb, var(--solar, rgb(245, 158, 11)) 28%, transparent);
        }
        .sm-panel-status.severity-light,
        .sm-badge.severity-light {
            color: var(--solar, #fef08a);
            background: color-mix(in srgb, var(--solar, rgb(234, 179, 8)) 14%, transparent);
            border-color: color-mix(in srgb, var(--solar, rgb(234, 179, 8)) 28%, transparent);
        }
        .sm-panel-status.severity-clear,
        .sm-badge.severity-clear {
            color: var(--success, #bbf7d0);
            background: color-mix(in srgb, var(--success, rgb(34, 197, 94)) 14%, transparent);
            border-color: color-mix(in srgb, var(--success, rgb(34, 197, 94)) 28%, transparent);
        }
	        .sm-panel-status.severity-nodata {
	            color: var(--grid, #cbd5e1);
	            background: rgba(148,163,184,0.14);
	            border-color: rgba(148,163,184,0.24);
	        }
	        .sm-badge.severity-nodata {
	            color: var(--grid, #cbd5e1);
	            background: rgba(148,163,184,0.10);
	            border-color: rgba(148,163,184,0.20);
	        }
        .sm-panel-eff {
            font-size: 2rem;
            font-weight: 800;
            font-family: var(--font-mono);
            z-index: 1;
            transition: color 0.4s ease;
            text-align: left;
        }
        .sm-panel-kwh {
            font-size: 0.8rem;
            color: var(--text-secondary);
            font-family: var(--font-mono);
            z-index: 1;
        }
        .sm-panel-meter {
            position: relative;
            height: 8px;
            width: 100%;
            background: color-mix(in srgb, var(--text-primary) 8%, transparent);
            border-radius: 999px;
            overflow: hidden;
            z-index: 1;
        }
        .sm-panel-meter-fill {
            height: 100%;
            border-radius: 999px;
            transition: width 0.5s ease;
            box-shadow: 0 0 12px color-mix(in srgb, var(--solar, rgb(251, 191, 36)) 22%, transparent);
        }
        .sm-panel-meta {
            display: flex;
            justify-content: space-between;
            align-items: center;
            gap: 10px;
            width: 100%;
            font-size: 0.75rem;
            color: var(--text-muted);
            z-index: 1;
        }
	        .sm-panel-shadow-overlay {
	            position: absolute;
	            inset: 0;
	            background: linear-gradient(135deg, rgba(0,0,0,0.92), rgba(15,23,42,0.72));
	            transition: opacity 0.6s ease;
	            pointer-events: none;
	            z-index: 0;
	        }
	        .sm-panel-shadow-overlay.is-excluded {
	            background: linear-gradient(135deg, color-mix(in srgb, var(--grid, rgb(59, 130, 246)) 32%, transparent), rgba(15,23,42,0.20));
	        }
        .sm-loss-bar {
            text-align: center;
            font-size: 0.85rem;
            font-family: var(--font-mono);
            padding: var(--space-xs) 0;
        }
        .sm-slider-container {
            padding: 0 var(--space-sm);
        }
        .sm-controls {
            display: flex;
            align-items: center;
            gap: var(--space-md);
        }
        .sm-play-btn {
            background: color-mix(in srgb, var(--text-primary) 8%, transparent);
            border: 1px solid var(--border-default);
            border-radius: 50%;
            width: 36px;
            height: 36px;
            font-size: 1rem;
            cursor: pointer;
            color: var(--text-primary);
            transition: all var(--transition-normal);
            flex-shrink: 0;
        }
        .sm-play-btn:hover {
            background: color-mix(in srgb, var(--text-primary) 15%, transparent);
            transform: scale(1.1);
        }
        .sm-slider {
            flex: 1;
            -webkit-appearance: none;
            appearance: none;
            height: 6px;
            border-radius: 3px;
            background: color-mix(in srgb, var(--text-primary) 10%, transparent);
            outline: none;
        }
        .sm-slider::-webkit-slider-thumb {
            -webkit-appearance: none;
            width: 18px;
            height: 18px;
            border-radius: 50%;
            background: var(--solar, #fbbf24);
            cursor: pointer;
            box-shadow: 0 0 8px color-mix(in srgb, var(--solar, rgb(251, 191, 36)) 50%, transparent);
        }
        .sm-hour-labels {
            display: flex;
            justify-content: space-between;
            padding: var(--space-xs) 0 0 44px;
            font-size: 0.75rem;
            color: var(--text-muted);
            font-family: var(--font-mono);
        }
        .sm-hour-labels span {
            cursor: pointer;
            padding: 2px 4px;
            border-radius: 3px;
            transition: all var(--transition-normal);
        }
        .sm-hour-labels .sm-hour-active {
            color: var(--solar, #fbbf24);
            background: color-mix(in srgb, var(--solar, rgb(251, 191, 36)) 15%, transparent);
            font-weight: 700;
        }
        .sm-date-bar {
            display: flex;
            gap: var(--space-xs);
            align-items: center;
            flex-wrap: wrap;
        }
        .sm-mode-btn {
            background: color-mix(in srgb, var(--text-primary) 5%, transparent);
            border: 1px solid var(--border-default);
            border-radius: 6px;
            padding: 4px 12px;
            font-size: 0.75rem;
            color: var(--text-secondary);
            cursor: pointer;
            transition: all var(--transition-normal);
        }
        .sm-mode-btn.active {
            background: color-mix(in srgb, var(--solar, rgb(251, 191, 36)) 15%, transparent);
            border-color: color-mix(in srgb, var(--solar, rgb(251, 191, 36)) 40%, transparent);
            color: var(--solar, #fbbf24);
        }

        /* Light Theme overrides */
        [data-theme="light"] .zebra-odd td {
            background: rgba(15, 23, 42, 0.015);
        }
        [data-theme="light"] .shadow-insights {
            border-top: 1px solid rgba(15, 23, 42, 0.06);
        }
        [data-theme="light"] .shadow-insight-item {
            background: rgba(15, 23, 42, 0.02);
        }
        [data-theme="light"] .shadow-insight-item.insight-high {
            background: color-mix(in srgb, var(--danger, rgb(239, 68, 68)) 5%, transparent);
        }
        [data-theme="light"] .shadow-insight-item.insight-mid {
            background: color-mix(in srgb, var(--solar, rgb(245, 158, 11)) 5%, transparent);
        }
        [data-theme="light"] .sm-panel-container {
            background:
                radial-gradient(circle at top, color-mix(in srgb, var(--grid, rgb(2, 132, 199)) 5%, transparent), transparent 40%),
                linear-gradient(180deg, color-mix(in srgb, var(--bg-card) 65%, transparent), rgba(241, 245, 249, 0.5));
            border-color: rgba(15, 23, 42, 0.08);
        }
        [data-theme="light"] .sm-badge {
            border-color: rgba(15, 23, 42, 0.08);
            background: rgba(15, 23, 42, 0.03);
        }
        [data-theme="light"] .sm-sun-line {
            border-bottom-color: rgba(15, 23, 42, 0.08);
        }
        [data-theme="light"] .sm-panel {
            background: rgba(15, 23, 42, 0.02);
        }
        [data-theme="light"] .sm-panel-meter {
            background: rgba(15, 23, 42, 0.06);
        }
        [data-theme="light"] .sm-play-btn {
            background: rgba(15, 23, 42, 0.03);
            border-color: rgba(15, 23, 42, 0.08);
        }
        [data-theme="light"] .sm-play-btn:hover {
            background: rgba(15, 23, 42, 0.06);
        }
        [data-theme="light"] .sm-slider {
            background: rgba(15, 23, 42, 0.06);
        }
        [data-theme="light"] .sm-panel-shadow-overlay {
            background: linear-gradient(135deg, color-mix(in srgb, var(--bg-card) 92%, transparent), rgba(241,245,249,0.72));
        }
        [data-theme="light"] .sm-panel-status.severity-heavy,
        [data-theme="light"] .sm-badge.severity-heavy {
            color: var(--danger, #b91c1c);
            background: color-mix(in srgb, var(--danger, rgb(239, 68, 68)) 8%, transparent);
            border-color: color-mix(in srgb, var(--danger, rgb(239, 68, 68)) 18%, transparent);
        }
	        [data-theme="light"] .sm-panel-status.severity-forecast {
	            color: var(--grid, #1d4ed8);
	            background: color-mix(in srgb, var(--grid, rgb(59, 130, 246)) 8%, transparent);
	            border-color: color-mix(in srgb, var(--grid, rgb(59, 130, 246)) 18%, transparent);
	        }
	        [data-theme="light"] .sm-panel-status.severity-throttled,
	        [data-theme="light"] .sm-badge.severity-throttled {
	            color: var(--grid, #1d4ed8);
	            background: color-mix(in srgb, var(--grid, rgb(59, 130, 246)) 9%, transparent);
	            border-color: color-mix(in srgb, var(--grid, rgb(59, 130, 246)) 20%, transparent);
	        }
        [data-theme="light"] .sm-panel-status.severity-medium,
        [data-theme="light"] .sm-badge.severity-medium {
            color: var(--house, #b45309);
            background: color-mix(in srgb, var(--solar, rgb(245, 158, 11)) 8%, transparent);
            border-color: color-mix(in srgb, var(--solar, rgb(245, 158, 11)) 18%, transparent);
        }
        [data-theme="light"] .sm-panel-status.severity-light,
        [data-theme="light"] .sm-badge.severity-light {
            color: var(--solar, #a16207);
            background: color-mix(in srgb, var(--solar, rgb(234, 179, 8)) 8%, transparent);
            border-color: color-mix(in srgb, var(--solar, rgb(234, 179, 8)) 18%, transparent);
        }
        [data-theme="light"] .sm-panel-status.severity-clear,
        [data-theme="light"] .sm-badge.severity-clear {
            color: var(--success, #15803d);
            background: color-mix(in srgb, var(--success, rgb(34, 197, 94)) 8%, transparent);
            border-color: color-mix(in srgb, var(--success, rgb(34, 197, 94)) 18%, transparent);
        }
	        [data-theme="light"] .sm-panel-status.severity-nodata {
	            color: #475569;
	            background: rgba(148,163,184,0.08);
	            border-color: rgba(148,163,184,0.15);
	        }
	        [data-theme="light"] .sm-badge.severity-nodata {
	            color: #475569;
	            background: rgba(148,163,184,0.06);
	            border-color: rgba(148,163,184,0.14);
	        }

        @media (max-width: 768px) {
            .annual-kpi-grid {
                grid-template-columns: repeat(2, 1fr);
            }
            .annual-kpi-value {
                font-size: 1.4rem;
            }
            .shadow-charts-row {
                grid-template-columns: 1fr !important;
            }
            .fingerprint-header {
                flex-direction: column;
                align-items: stretch;
            }
            .fingerprint-group-control {
                flex-basis: auto;
                width: 100%;
            }
            .sm-panels {
                grid-template-columns: 1fr;
            }
            .sm-scene-header {
                flex-direction: column;
                align-items: stretch;
            }
            .sm-scene-badges {
                justify-content: flex-start;
            }
            .sm-panel-top,
            .sm-panel-meta {
                flex-direction: column;
                align-items: flex-start;
            }
        }
        .origin-chip-row {
            display: flex;
            flex-wrap: wrap;
            gap: 6px;
            margin-bottom: var(--space-sm);
        }
        .origin-chip {
            display: inline-flex;
            align-items: center;
            min-height: 22px;
            padding: 2px 8px;
            border: 1px solid color-mix(in srgb, var(--text-primary) 8%, transparent);
            border-radius: var(--radius-sm);
            background: color-mix(in srgb, var(--text-primary) 3%, transparent);
            color: var(--text-muted);
            font-size: 0.75rem;
        }
    `;
    document.head.appendChild(style);
})();

return _SolarPage;
})(Vue);

window.SolarPage = SolarPage;
