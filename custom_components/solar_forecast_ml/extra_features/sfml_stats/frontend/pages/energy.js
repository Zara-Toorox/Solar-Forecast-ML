// Solar Command Center — Energy Page V17
// (C) 2026 Zara-Toorox

const EnergyPage = ((Vue) => {
const { ref, reactive, computed, onMounted, onUnmounted, watch, nextTick } = Vue;

function getThemeColor(varName, fallback) {
    try {
        const val = getComputedStyle(document.documentElement).getPropertyValue(varName).trim();
        return val || fallback;
    } catch (e) {
        return fallback;
    }
}

function finiteOrNull(value) {
    return value == null || value === "" ? null : (Number.isFinite(+value) ? +value : null);
}

function priceBounds(rows) {
    const values = [];
    const list = Array.isArray(rows) ? rows : [];
    for (let index = 0; index < list.length; index += 1) {
        const row = list[index];
        const price = finiteOrNull(row && row.total_price);
        if (price != null) values.push(price);
    }
    return values;
}

function shownMoney(record, field) {
    const source = record && typeof record === "object" ? record : null;
    if (!source) return { amount: null, incomplete: false };
    const main = finiteOrNull(source[field]);
    if (main != null) return { amount: main, incomplete: false };
    const part = finiteOrNull(source[field + "_priced_part"]);
    if (part != null && source.complete === false) return { amount: part, incomplete: true };
    return { amount: null, incomplete: false };
}

const AMORTIZATION_INCOMPLETE_DECAL = {
    symbol: "rect",
    dashArrayX: [1, 0],
    dashArrayY: [2, 5],
    rotation: Math.PI / 4,
};

function amortizationLinePoint(row, palette) {
    const total = finiteOrNull(row?.cumulative_eur);
    if (total != null) return total;
    const part = finiteOrNull(row?.cumulative_eur_priced_part);
    if (part == null) return null;
    return {
        value: part,
        itemStyle: {
            color: palette.faded,
            borderColor: palette.solid,
            borderWidth: 2,
            decal: AMORTIZATION_INCOMPLETE_DECAL,
        },
        symbolSize: 6,
    };
}

function energyChartLocale() {
    const lang = window.SFMLI18n ? window.SFMLI18n.current : "de";
    return ({ de: "de-DE", en: "en-US", pl: "pl-PL" })[lang] || "de-DE";
}

function chartMoneyGapLines(record) {
    const translate = window.SFMLI18n ? window.SFMLI18n.t.bind(window.SFMLI18n) : (key) => key;
    const lines = [];
    const unpriced = finiteOrNull(record && record.unpriced_import_kwh);
    if (unpriced != null && unpriced > 0) {
        const kwh = new Intl.NumberFormat(energyChartLocale(), {
            minimumFractionDigits: 1,
            maximumFractionDigits: 1,
            useGrouping: true,
        }).format(unpriced);
        lines.push(translate("gpm.chartUnpricedImport", { kwh }));
    }
    const days = finiteOrNull(record && record.days_without_fee);
    if (days != null && days > 0) {
        lines.push(translate("gpm.chartDaysWithoutFee", { days: window.SFMLI18n.formatNumber(days, 0) }));
    }
    const dayMean = finiteOrNull(record && record.days_day_mean);
    if (dayMean != null && dayMean > 0) {
        lines.push(translate("gpm.chartDayMeanDays", { days: window.SFMLI18n.formatNumber(dayMean, 0) }));
    }
    return lines;
}

function missingPriceHintHtml(record) {
    const translate = window.SFMLI18n ? window.SFMLI18n.t.bind(window.SFMLI18n) : (key) => key;
    const missingDays = record && Array.isArray(record.days_without_price) ? record.days_without_price : [];
    if (!missingDays.length) return "";
    const ranges = formatDayRangesForHint(missingDays);
    const lead = translate("gpm.missingGpmPricesLead", {
        count: String(missingDays.length),
        ranges,
    });
    const label = translate("gpm.missingGpmPricesCsv");
    return `${lead}<a href="#gpm/gpm-csv-import" class="energy-price-hint-link">${label}</a>${translate("gpm.missingGpmPricesEnd")}`;
}

function chartMoneyGapTooltipLines(record) {
    const lines = chartMoneyGapLines(record);
    const html = missingPriceHintHtml(record);
    if (html) lines.push(html);
    return lines;
}

function hintChartLocale() {
    const lang = window.SFMLI18n ? window.SFMLI18n.current : "de";
    return ({ de: "de-DE", en: "en-GB", pl: "pl-PL" })[lang] || "de-DE";
}

function compressHintDayRanges(days) {
    if (!Array.isArray(days) || !days.length) return [];
    const sorted = days.slice().sort();
    const ranges = [];
    let start = sorted[0];
    let end = sorted[0];
    const nextDay = (iso) => {
        const parts = iso.split("-").map(Number);
        const nextUtc = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2], 12));
        nextUtc.setUTCDate(nextUtc.getUTCDate() + 1);
        return nextUtc.toISOString().slice(0, 10);
    };
    for (let index = 1; index < sorted.length; index += 1) {
        const day = sorted[index];
        if (day === nextDay(end)) {
            end = day;
        } else {
            ranges.push([start, end]);
            start = day;
            end = day;
        }
    }
    ranges.push([start, end]);
    return ranges;
}

function formatHintLocalDay(iso, locale, compact = false, dayMonth = null) {
    const parts = String(iso).split("-").map(Number);
    if (parts.length !== 3) return String(iso);
    const date = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2], 12));
    return new Intl.DateTimeFormat(locale, {
        ...(dayMonth || { day: "2-digit", month: "2-digit" }),
        year: compact ? undefined : "numeric",
        timeZone: "UTC",
    }).format(date);
}

function formatDayRangesForHint(days, shortDates = false) {
    const locale = hintChartLocale();
    const ranges = compressHintDayRanges(days);
    const compact = shortDates && ranges.length > 0
        && ranges[0][0].slice(0, 4) === ranges[ranges.length - 1][1].slice(0, 4);
    const labels = ranges.map(([start, end]) => {
        if (start === end) return formatHintLocalDay(start, locale, compact);
        const left = compact && start.slice(0, 7) === end.slice(0, 7)
            ? start.slice(-2) + (locale === "de-DE" ? "." : "")
            : formatHintLocalDay(start, locale, compact);
        return `${left}–${formatHintLocalDay(end, locale, compact)}`;
    });
    return labels.join(", ");
}

const _EnergyPage = {
    props: ['liveData', 'config'],
    template: `
        <div class="page page-energy">
            <div class="section-header">
                <h2 class="section-title">{{ $t('nav.energyAndFinances') }}</h2>
            </div>

            <p v-if="blocks.bill === 'loading'" role="status">{{ $t('energy.balance') }} · {{ $t('common.loading') }}</p>
            <div class="chart-card error-state" role="status" style="margin-bottom: var(--space-lg);" v-if="billingError">
                {{ billingError }}
            </div>

            <!-- ========== KARTE 1: ABRECHNUNGSZEITRAUM + FORTSCHRITT ========== -->
            <div class="chart-card" style="margin-bottom: var(--space-lg);" v-if="billing">
                <div class="chart-header" style="margin-bottom: var(--space-sm);">
                    <span class="chart-title">💰 {{ $t('energy.balance') }}</span>
                    <span style="font-size: 0.8rem; color: var(--text-muted); font-family: var(--font-mono);">
                        📅 {{ $t('energy.currentBillingPeriod') }} {{ billingDates.range }}
                    </span>
                </div>
                <div class="origin-chip-row" v-if="billingOriginChips.length">
                    <span v-for="chip in billingOriginChips" :key="chip.key" class="origin-chip" :title="chip.title">{{ chip.label }}</span>
                </div>
                <!-- Period Progress Bar -->
                <div style="margin-bottom: var(--space-lg);">
                    <div style="display: flex; justify-content: space-between; font-size: 0.75rem; color: var(--text-muted); margin-bottom: 4px;">
                        <span>{{ $t('energy.dayOf', { current: billing.period.days_elapsed, total: billing.period.days_total }) }}</span>
                        <span>{{ $t('energy.periodProgress', { pct: billing.period.progress_percent != null ? $n(billing.period.progress_percent, 0) : 0 }) }}</span>
                    </div>
                    <div style="height: 6px; background: color-mix(in srgb, var(--text-primary) 8%, transparent); border-radius: 3px; overflow: hidden;">
                        <div :style="{width: billing.period.progress_percent + '%', height: '100%', background: 'linear-gradient(90deg, var(--success, #22c55e), var(--accent, #06b6d4))', borderRadius: '3px', transition: 'width 0.6s'}"></div>
                    </div>
                </div>

                <!-- BLOCK 1: Haushalt -->
                <div class="eb-block-title"><span>🏠</span> {{ $t('energy.homeTotal') }}</div>
                <div class="eb-grid household-cards">
                    <div class="eb-item">
                        <div class="eb-icon">🏠</div>
                        <div class="eb-value" style="color: var(--solar);">{{ storageKwh(billing.household.total_kwh) }} kWh</div>
                        <div class="eb-sub" v-if="incomplete(billing.household, 'total_kwh')">{{ $t('energy.partialSum') }}</div>
                        <div class="eb-label">{{ $t('energy.consumptionPeriod') }}</div>
                        <div class="eb-sub">{{ $t('energy.cardCost') }}: {{ cardMoney(billing.household.cost_eur) }}</div>
                    </div>
                    <div class="eb-item">
                        <div class="eb-icon">☀️🏠</div>
                        <div class="eb-value" style="color: var(--solar);">{{ storageKwh(billing.solar.to_house_kwh) }} kWh</div>
                        <div class="eb-sub" v-if="incomplete(billing.solar, 'to_house_kwh')">{{ $t('energy.partialSum') }}</div>
                        <div class="eb-label">{{ $t('energy.directSolar') }}</div>
                        <div class="eb-sub">{{ $t('energy.cardSaving') }}: {{ cardMoney(billing.solar.direct_savings_eur) }}</div>
                    </div>
                    <div class="eb-item" v-if="billing.battery && billing.battery.present !== false">
                        <div class="eb-icon">🔋🏠</div>
                        <div class="eb-value" style="color: var(--success, #22c55e);">{{ storageKwh(billing.household.from_battery_kwh) }} kWh</div>
                        <div class="eb-sub" v-if="incomplete(billing.household, 'from_battery_kwh')">{{ $t('energy.partialSum') }}</div>
                        <div class="eb-label">{{ $t('energy.fromBattery') }}</div>
                        <template v-if="storage && (!storage.storage_status || storage.storage_status === 'ready')">
                            <div class="eb-sub">{{ $t('energy.solarCharge') }} {{ storageKwh(storage.pv_discharge_kwh ?? storage.pv_discharge_known_part_kwh) }} kWh · {{ $t('energy.cardSaving') }} {{ cardMoney(storage.pv_discharge_savings_eur) }}</div>
                            <div class="eb-sub">{{ $t('energy.gridCharge') }} {{ storageKwh(storage.grid_discharge_kwh ?? storage.grid_discharge_known_part_kwh) }} kWh · {{ $t('energy.cardCost') }} {{ cardMoney(billing.battery.discharged_grid_cost_eur ?? storage.grid_cost_eur ?? storage.grid_cost_known_part_eur) }}</div>
                            <div class="eb-sub household-detail" v-if="storage.storage_efficiency != null" :title="$t('energy.storageModel') + ' · ' + $t(storage.storage_efficiency_source === 'measured' ? 'energy.storageEfficiencyMeasured' : 'energy.storageEfficiencyConfigured')">{{ $t('energy.efficiency') }} {{ $n(storage.storage_efficiency * 100, 1) }} %</div>
                            <div class="eb-sub household-detail" v-if="storage.unresolved_discharge_kwh > 0">{{ storageKwh(storage.unresolved_discharge_kwh) }} kWh {{ $t('energy.originOpen') }}</div>
                        </template>
                    </div>
                    <div class="eb-item">
                        <div class="eb-icon">⚡🏠</div>
                        <div class="eb-value" style="color: var(--chart-series-ai, #a855f7);">{{ flowKwh(billing.household.from_grid_kwh, 'grid_to_house') }} kWh</div>
                        <div class="eb-sub" v-if="incomplete(billing.household, 'from_grid_kwh')">{{ $t('energy.partialSum') }}</div>
                        <div class="eb-label">{{ $t('energy.householdFromGrid') }}</div>
                        <div class="eb-sub">{{ $t('energy.cardCost') }}: {{ cardMoney(billing.grid.to_house_cost_eur) }}</div>
                    </div>
                </div>

                <!-- BLOCK 2: Akku -->
                <div class="eb-block-title" style="margin-top: var(--space-lg);"><span>🔋</span> {{ $t('energy.batteryTotal') }}</div>
                <div class="eb-grid">
                    <div class="eb-item">
                        <div class="eb-icon">🔋</div>
                        <div class="eb-value" style="color: var(--success, #22c55e);">{{ flowKwh(billing.battery.total_charge_kwh, 'grid_to_battery') }}</div>
                        <div class="eb-sub" v-if="incomplete(billing.battery, 'total_charge_kwh')">{{ $t('energy.partialSum') }}</div>
                        <div class="eb-label">{{ $t('energy.kwhTotal') }}</div>
                        <div class="eb-sub">{{ $t('energy.chargedInPeriod') }}</div>
                    </div>
                    <div class="eb-item">
                        <div class="eb-icon">☀️🔋</div>
                        <div class="eb-value" style="color: var(--solar);">{{ fmt(billing.battery.from_solar_kwh) }}</div>
                        <div class="eb-sub" v-if="incomplete(billing.battery, 'from_solar_kwh')">{{ $t('energy.partialSum') }}</div>
                        <div class="eb-label">{{ $t('energy.ofWhichSolar') }}</div>
                        <div class="eb-sub">{{ $t('energy.free') }}</div>
                    </div>
                    <div class="eb-item">
                        <div class="eb-icon">⚡🔋</div>
                        <div class="eb-value" style="color: var(--chart-series-ai, #a855f7);">{{ flowKwh(billing.battery.from_grid_kwh, 'grid_to_battery') }}</div>
                        <div class="eb-sub" v-if="incomplete(billing.battery, 'from_grid_kwh')">{{ $t('energy.partialSum') }}</div>
                        <div class="eb-label">{{ $t('energy.ofWhichGrid') }}</div>
                        <div class="eb-sub">{{ $t('energy.paid') }}</div>
                    </div>
                </div>

                <!-- BLOCK 3: Übersicht & Finanzen -->
                <div class="eb-block-title" style="margin-top: var(--space-lg);"><span>📊</span> {{ $t('energy.overviewFinances') }}</div>
                <div class="eb-grid">
                    <div class="eb-item">
                        <div class="eb-icon">☀️</div>
                        <div class="eb-value" style="color: var(--solar);">{{ fmt(billing.solar.total_kwh) }}</div>
                        <div class="eb-sub" v-if="incomplete(billing.solar, 'total_kwh')">{{ $t('energy.partialSum') }}</div>
                        <div class="eb-label">{{ $t('energy.kwhSolarTotal') }}</div>
                        <div class="eb-sub">Ø {{ avgDaily }} {{ $t('energy.kwhPerDay') }}</div>
                    </div>
                    <div class="eb-item">
                        <div class="eb-icon">⚡</div>
                        <div class="eb-value" style="color: var(--chart-series-ai, #a855f7);">{{ flowKwh(billing.grid.total_import_kwh, 'grid_import') }}</div>
                        <div class="eb-sub" v-if="incomplete(billing.grid, 'total_import_kwh')">{{ $t('energy.partialSum') }}</div>
                        <div class="eb-label">{{ $t('energy.kwhGridImport') }}</div>
                        <div class="eb-sub">{{ $t('energy.houseAndBattery') }}</div>
                    </div>
                    <div class="eb-item" v-if="billing.grid.export_kwh > 0 || flowUnknown('grid_export') || incomplete(billing.grid, 'export_kwh')">
                        <div class="eb-icon">⚡↗️</div>
                        <div class="eb-value" style="color: var(--accent, #06b6d4);">{{ flowKwh(billing.grid.export_kwh, 'grid_export') }}</div>
                        <div class="eb-sub" v-if="incomplete(billing.grid, 'export_kwh')">{{ $t('energy.partialSum') }}</div>
                        <div class="eb-label">{{ $t('energy.kwhFeedIn') }}</div>
                        <div class="eb-sub">{{ $t('energy.toGrid') }}</div>
                    </div>

                    <div class="eb-item energy-autarky">
                        <div class="energy-autarky-ring">
                            <svg v-if="billAutarky.mode !== 'unavailable'" viewBox="0 0 120 120" aria-hidden="true">
                                <circle cx="60" cy="60" r="52" stroke="var(--border-default)" />
                                <circle v-if="rangeShare" cx="60" cy="60" r="52"
                                    pathLength="100" :stroke-dasharray="billAutarky.max + ' 100'"
                                    stroke="var(--solar)" opacity="0.4" />
                                <circle cx="60" cy="60" r="52" pathLength="100" stroke="var(--solar)"
                                    :stroke-dasharray="ringValue + ' 100'" />
                            </svg>
                            <strong class="energy-autarky-value">{{ autarkyText(billAutarky) }}</strong>
                        </div>
                        <div v-if="rangeShare" class="energy-range-note" role="note">
                            <span>{{ $t('energy.rangeEffect', { share: rangeShare }) }}</span>
                            <a href="#energy-data-notes" @click.prevent="showDataNotes">{{ $t('energy.moreAboutAutarky') }}</a>
                        </div>
                        <div class="eb-label">{{ $t('energy.autarky') }}
                            <span tabindex="0" role="img" :aria-label="autarkyInfo" :title="autarkyInfo">ⓘ</span>
                        </div>
                        <div class="eb-sub">
                            {{ $t('energy.currentBillingPeriod') }}
                        </div>
                        <div class="eb-sub" v-if="billAutarky.mode !== 'unavailable'">{{ $t('energy.autarkySubtitle') }}</div>
                    </div>

                    <div class="eb-item">
                        <div class="eb-icon">💰</div>
                        <div class="eb-value" style="color: var(--danger, #ef4444);">{{ formatEuro(moneyAmount(billing.finance, 'grid_cost_eur')) }}</div>
                        <div class="eb-label">{{ $t('energy.electricityCosts') }}</div>
                        <div class="eb-sub">
                            Ø {{ billing.finance.avg_price_ct != null ? $n(billing.finance.avg_price_ct, 1) : '—' }} ct/kWh
                            <template v-if="moneyAmount(billing.finance, 'base_fee_eur') != null"> · +{{ formatEuro(moneyAmount(billing.finance, 'base_fee_eur')) }} €</template>
                            <template v-if="moneyIncomplete(billing.finance, 'grid_cost_eur') || moneyIncomplete(billing.finance, 'base_fee_eur')"> · {{ $t('energy.partialSum') }}</template>
                            <template v-if="billing.finance.days_day_mean > 0"> · {{ $t('gpm.chartDayMeanDays', { days: String(billing.finance.days_day_mean) }) }}</template>
                        </div>
                    </div>
                    <div class="eb-item">
                        <div class="eb-icon">💚</div>
                        <div class="eb-value" style="color: var(--success, #22c55e);">{{ formatEuro(moneyAmount(billing.finance, 'total_savings_eur')) }}</div>
                        <div class="eb-label">{{ $t('energy.saved') }}</div>
                        <div class="eb-sub">{{ $t('energy.savedSubtitle', { kwh: savedKwh }) }}<template v-if="incomplete(billing.household, 'self_supplied_kwh') || moneyIncomplete(billing.finance, 'total_savings_eur')"> · {{ $t('energy.partialSum') }}</template></div>
                    </div>
                </div>
                <div v-if="billing.grid && billing.grid.import_split" style="margin-top: var(--space-md); font-size: 0.8rem;">
                    <div class="eb-sub" style="margin-bottom: 4px;">{{ $t('energy.importSplitTitle') }}</div>
                    <div>{{ $t('energy.importOfHouse') }}<template v-if="billing.grid.import_split.house_derived"> ({{ $t('energy.derived') }})</template>: {{ fmt(billing.grid.import_split.house.kwh) }} kWh · {{ formatEuro(moneyAmount(billing.grid.import_split.house, 'cost_eur')) }} €<template v-if="moneyIncomplete(billing.grid.import_split.house, 'cost_eur')"> {{ $t('energy.partialSum') }}</template></div>
                    <div>{{ $t('energy.importOfBattery') }}: {{ fmt(billing.grid.import_split.battery.kwh) }} kWh · {{ formatEuro(moneyAmount(billing.grid.import_split.battery, 'cost_eur')) }} €<template v-if="moneyIncomplete(billing.grid.import_split.battery, 'cost_eur')"> {{ $t('energy.partialSum') }}</template></div>
                    <div v-if="billing.grid.import_split.show_unassigned">{{ $t('energy.importUnassigned') }}: {{ fmt(billing.grid.import_split.unassigned_kwh) }} kWh · {{ formatEuro(moneyAmount(billing.grid.import_split, 'unassigned_eur')) }} €<template v-if="moneyIncomplete(billing.grid.import_split, 'unassigned_eur')"> {{ $t('energy.partialSum') }}</template></div>
                    <div v-if="billing.grid.import_split.house.unpriced_kwh > 0">{{ $t('energy.importOfHouse') }} — {{ $t('energy.noPriceKwh', { kwh: fmt(billing.grid.import_split.house.unpriced_kwh) }) }}</div>
                    <div v-if="billing.grid.import_split.battery.unpriced_kwh > 0">{{ $t('energy.importOfBattery') }} — {{ $t('energy.noPriceKwh', { kwh: fmt(billing.grid.import_split.battery.unpriced_kwh) }) }}</div>
                </div>

                <!-- Household supply by delivery path -->
                <div class="breakdown-section" v-if="billing.household.total_kwh > 0" style="margin-top: var(--space-lg);">
                    <div class="chart-title">{{ $t('energy.electricitySource') }}</div>
                    <div v-if="billing.battery?.present" class="eb-sub">{{ $t('energy.batteryMayIncludeGrid') }}</div>
                    <div class="breakdown-bar">
                        <div class="breakdown-seg solar" :style="{width: breakdownPct.solar + '%'}" v-if="breakdownPct.solar > 0">
                            <span v-if="breakdownPct.solar >= 3">{{ breakdownPct.solar }}%</span>
                        </div>
                        <div class="breakdown-seg battery" :style="{width: breakdownPct.battery + '%'}" v-if="breakdownPct.battery > 0">
                            <span v-if="breakdownPct.battery >= 3">{{ breakdownPct.battery }}%</span>
                        </div>
                        <div class="breakdown-seg grid" :style="{width: breakdownPct.grid + '%'}" v-if="breakdownPct.grid > 0">
                            <span v-if="breakdownPct.grid >= 3">{{ breakdownPct.grid }}%</span>
                        </div>
                        <div class="breakdown-seg unknown" :style="{width: breakdownPct.unknown + '%'}" v-if="breakdownPct.unknown > 0">
                            <span v-if="breakdownPct.unknown >= 3">{{ breakdownPct.unknown }}%</span>
                        </div>
                    </div>
                    <div class="breakdown-legend">
                        <span><span class="breakdown-dot solar"></span> {{ $t('energy.solarDirect') }}</span>
                        <span v-if="billing.battery?.present"><span class="breakdown-dot battery"></span> {{ $t('energy.viaBattery') }}</span>
                        <span><span class="breakdown-dot grid"></span> {{ $t('energy.fromGrid') }}</span>
                        <span v-if="balanceUnknownKwh > 0.05"><span class="breakdown-dot unknown"></span> {{ $t('energy.fromUnknown') }} · {{ fmt(balanceUnknownKwh) }} kWh</span>
                    </div>
                </div>

                <div class="eb-sub" v-if="dayCoverage">{{ dayCoverage }}</div>
                <!-- Recorder Info -->
                <div v-if="billing.data_source" style="font-size: 0.75rem; color: var(--text-muted); text-align: center; margin-top: var(--space-md);">
                    📊 {{ $t('energy.source') }}: {{ billing.data_source }} · {{ $t('energy.daysWithData', { days: billing.period.days_with_data }) }}
                </div>
            </div>

            <aside v-if="dataNotes.length" id="energy-data-notes" tabindex="-1" class="data-coverage-bar energy-data-notes" role="note">
                <strong>{{ $t('energy.dataNote') }}</strong>
                <ul>
                    <li v-for="note in dataNotes" :key="note.reason">
                        <div>
                            <span>{{ $t(note.text) }}</span>
                            <span v-if="note.noAction"> {{ $t('energy.noAction') }}</span>
                            <details v-if="note.ranges">
                                <summary>{{ $t(note.days === 1 ? 'energy.affectedDay' : 'energy.affectedDays') }}</summary>
                                {{ note.ranges }}
                            </details>
                        </div>
                        <a v-if="note.action" class="button secondary" :href="note.href"
                            @click="openDataNote($event, note.href)">{{ $t(note.action) }}</a>
                    </li>
                </ul>
            </aside>

            <!-- ========== KARTE 1b: VERBRAUCHSATLAS ========== -->
            <p v-if="blocks.atlas && blocks.atlas !== 'ready'" role="status" :class="{ 'error-state': blocks.atlas === 'error' }">
                {{ $t('energy.consumerAtlas.title') }} · {{ blocks.atlas === 'loading' ? $t('common.loading') : $t('common.blockLoadFailed') }}
            </p>
            <div v-if="blocks.atlas === 'ready'" class="chart-card consumer-atlas-card" style="margin-bottom: var(--space-lg);">
                <div class="chart-header consumer-atlas-header">
                    <div>
                        <span class="chart-title">{{ $t('energy.consumerAtlas.title') }}</span>
                        <div class="consumer-atlas-subtitle">{{ $t('energy.consumerAtlas.subtitle') }}</div>
                    </div>
                    <div class="consumer-atlas-actions">
                        <span class="consumer-atlas-period" v-if="consumerAtlas?.period">
                            {{ consumerAtlas.period.start }} — {{ consumerAtlas.period.today }}
                        </span>
                    </div>
                </div>

                <div v-if="consumerAtlasError" class="price-error" style="margin-bottom: var(--space-md);">{{ consumerAtlasError }}</div>
                <div v-if="consumerAtlasNotice" class="consumer-atlas-notice" aria-live="polite">{{ consumerAtlasNotice }}</div>

                <div class="consumer-atlas-kpis">
                    <div class="consumer-atlas-kpi">
                        <span>{{ $t('energy.consumerAtlas.known') }}</span>
                        <strong>{{ fmt(consumerAtlas?.summary?.known_kwh) }} kWh</strong>
                    </div>
                    <div class="consumer-atlas-kpi">
                        <span>{{ $t('energy.consumerAtlas.unknown') }}</span>
                        <strong>{{ fmt(consumerAtlas?.summary?.unknown_kwh) }} kWh</strong>
                    </div>
                    <div class="consumer-atlas-kpi">
                        <span>{{ $t('energy.consumerAtlas.activePower') }}</span>
                        <strong>{{ formatPower(consumerAtlas?.summary?.active_power_w) }}</strong>
                    </div>
                    <div class="consumer-atlas-kpi accent">
                        <span>{{ $t('energy.consumerAtlas.topConsumer') }}</span>
                        <strong>{{ consumerAtlasTopName }}</strong>
                    </div>
                </div>

                <div class="consumer-atlas-layout">
                    <div class="consumer-atlas-chart-target"></div>
                    <div class="consumer-atlas-side">
                        <div class="consumer-atlas-list" v-if="consumerAtlasConsumers.length">
                            <div class="consumer-atlas-row" v-for="consumer in consumerAtlasConsumers" :key="consumer.consumer_id">
                                <span class="consumer-atlas-color" :style="{ background: consumer.color }"></span>
                                <span class="consumer-atlas-name">{{ consumer.name }}</span>
                                <span class="consumer-atlas-value">{{ fmt(consumer.period_kwh) }} kWh</span>
                                <span class="consumer-atlas-live">{{ formatPower(consumer.last_power_w) }}</span>
                                <button class="consumer-atlas-delete" @click="deleteConsumerAtlasEntry(consumer.consumer_id)">×</button>
                            </div>
                        </div>
                        <div class="consumer-atlas-empty" v-else>{{ $t('energy.consumerAtlas.noData') }}</div>

                        <div class="consumer-atlas-form">
                            <input type="text" :placeholder="$t('energy.consumerAtlas.name')" v-model="consumerAtlasForm.name">
                            <input type="text" :placeholder="$t('energy.consumerAtlas.entityId')" v-model="consumerAtlasForm.entity_id">
                            <input type="number" min="0" step="0.1" :placeholder="$t('energy.consumerAtlas.startKwh')" v-model="consumerAtlasForm.start_kwh">
                            <select v-model="consumerAtlasForm.category">
                                <option value="entertainment">{{ $t('energy.consumerAtlas.categoryEntertainment') }}</option>
                                <option value="kitchen">{{ $t('energy.consumerAtlas.categoryKitchen') }}</option>
                                <option value="heating">{{ $t('energy.consumerAtlas.categoryHeating') }}</option>
                                <option value="mobility">{{ $t('energy.consumerAtlas.categoryMobility') }}</option>
                                <option value="office">{{ $t('energy.consumerAtlas.categoryOffice') }}</option>
                                <option value="utility">{{ $t('energy.consumerAtlas.categoryUtility') }}</option>
                                <option value="other">{{ $t('energy.consumerAtlas.categoryOther') }}</option>
                            </select>
                            <input type="color" v-model="consumerAtlasForm.color" :title="$t('energy.consumerAtlas.color')">
                            <button class="price-primary-btn consumer-atlas-save" @click="saveConsumerAtlasEntry" :disabled="consumerAtlasSaving">
                                {{ consumerAtlasSaving ? $t('common.saving') : $t('energy.consumerAtlas.add') }}
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            <!-- ========== KARTE 1b: AMORTISATION ========== -->
            <p v-if="blocks.amort && blocks.amort !== 'ready'" role="status" :class="{ 'error-state': blocks.amort === 'error' }">
                {{ $t('energy.amortization.title') }} · {{ blocks.amort === 'loading' ? $t('common.loading') : $t('common.blockLoadFailed') }}
            </p>
            <div class="chart-card amortization-card" style="margin-bottom: var(--space-lg);" v-if="amortization">
                <div class="chart-header" style="margin-bottom: var(--space-md);">
                    <div>
                        <span class="chart-title">{{ $t('energy.amortization.title') }}</span>
                        <div class="amortization-subtitle">{{ $t('energy.amortization.subtitle') }}</div>
                        <div class="amortization-subtitle" v-if="amortization.settings?.feed_in_policy">
                            {{ $t('energy.amortization.feedInLabel') }} · {{ $t('energy.amortization.feedInPolicy.' + amortization.settings.feed_in_policy) }}
                        </div>
                    </div>
                    <button class="price-edit-btn" @click="toggleAmortizationEdit">
                        {{ amortizationEdit ? $t('common.close') : $t('energy.amortization.edit') }}
                    </button>
                </div>

                <div v-if="amortizationError" class="price-error" style="margin-bottom: var(--space-md);">{{ amortizationError }}</div>

                <div class="amortization-form" v-if="amortizationEdit">
                    <label>
                        <span>{{ $t('energy.amortization.investmentInput') }}</span>
                        <input type="number" min="0" step="100" v-model="amortizationForm.investment_eur">
                    </label>
                    <label>
                        <span>{{ $t('energy.amortization.subsidyInput') }}</span>
                        <input type="number" min="0" step="100" v-model="amortizationForm.subsidy_eur">
                    </label>
                    <label>
                        <span>{{ $t('energy.amortization.startDate') }}</span>
                        <input type="date" v-model="amortizationForm.commissioning_date">
                    </label>
                    <label>
                        <span>{{ $t('energy.amortization.runningCosts') }}</span>
                        <input type="number" min="0" step="10" v-model="amortizationForm.annual_running_costs_eur">
                    </label>
                    <label>
                        <span>{{ $t('energy.amortization.priceIncrease') }}</span>
                        <input type="number" min="-10" max="20" step="0.1" v-model="amortizationForm.electricity_price_increase_percent">
                    </label>
                    <label>
                        <span>{{ $t('energy.amortization.degradation') }}</span>
                        <input type="number" min="0" max="10" step="0.1" v-model="amortizationForm.degradation_percent">
                    </label>
                    <label class="amortization-feed-in">
                        <span>{{ $t('energy.amortization.feedInLabel') }}</span>
                        <select v-model="amortizationForm.feed_in_policy" aria-describedby="amortization-feed-in-hint">
                            <option v-for="policy in ['documented', 'unpaid', 'historical']" :key="policy" :value="policy">
                                {{ $t('energy.amortization.feedInPolicy.' + policy) }}
                            </option>
                        </select>
                        <small id="amortization-feed-in-hint">{{ $t('energy.amortization.feedInHint.' + amortizationForm.feed_in_policy) }}</small>
                    </label>
                    <button class="price-primary-btn amortization-save" @click="saveAmortizationSettings" :disabled="amortizationSaving">
                        {{ amortizationSaving ? $t('common.saving') : $t('energy.amortization.save') }}
                    </button>
                </div>

                <div class="amortization-layout">
                    <div class="amortization-summary">
                        <div class="amortization-ring" :style="amortizationRingStyle">
                            <div class="amortization-ring-inner">
                                <strong>{{ amortizationProgressText }}</strong>
                                <span>{{ $t('energy.amortization.progress') }}</span>
                            </div>
                        </div>
                        <div class="amortization-details">
                            <div class="origin-chip-row" v-if="amortization.summary">
                                <span class="origin-chip" :title="$t('energy.amortization.reachedHint')">{{ $t('energy.amortization.reachedLine', { benefit: formatEuro(moneyAmount(amortization.summary, 'accumulated_benefit_eur')), investment: formatEuro(moneyAmount(amortization.summary, 'net_investment_eur')), pct: amortizationChipPct }) }}<template v-if="moneyIncomplete(amortization.summary, 'accumulated_benefit_eur') || moneyIncomplete(amortization.summary, 'net_investment_eur')">&nbsp;{{ amortizationHistoryNote }}</template></span>
                                <span class="origin-chip" :title="$t('energy.amortization.degradationHint')">{{ $t('energy.amortization.degradationAssumption', { pct: amortizationDegradation }) }}</span>
                            </div>
                            <div class="amortization-kpis">
                                <div class="amortization-kpi">
                                    <span>{{ $t('energy.amortization.investment') }}</span>
                                    <strong>{{ formatEuro(moneyAmount(amortization.summary, 'net_investment_eur')) }}&nbsp;€</strong>
                                    <small v-if="moneyIncomplete(amortization.summary, 'net_investment_eur')">{{ $t('gpm.billIncomplete') }}</small>
                                </div>
                                <div class="amortization-kpi">
                                    <span>{{ $t('energy.amortization.paidBack') }}</span>
                                    <strong>{{ formatEuro(moneyAmount(amortization.summary, 'accumulated_benefit_eur')) }}&nbsp;€</strong>
                                    <small v-if="moneyIncomplete(amortization.summary, 'accumulated_benefit_eur')">{{ amortizationHistoryNote }}</small>
                                </div>
                                <div class="amortization-kpi">
                                    <span>{{ $t('energy.amortization.remaining') }}</span>
                                    <strong>{{ formatEuro(moneyAmount(amortization.summary, 'remaining_eur')) }}&nbsp;€</strong>
                                    <small v-if="moneyIncomplete(amortization.summary, 'remaining_eur')">{{ amortizationHistoryNote }}</small>
                                </div>
                                <div class="amortization-kpi accent">
                                    <span>{{ $t('energy.amortization.breakEven') }}</span>
                                    <strong>{{ amortizationBreakEven }}</strong>
                                    <small v-if="amortizationProjectionNote">{{ amortizationProjectionNote }}</small>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div class="amortization-chart-wrap">
                        <div class="amortization-chart-target"></div>
                    </div>
                </div>

                <div class="amortization-scenarios" v-if="amortization.configured && amortization.scenarios?.length">
                    <div class="amortization-scenario" v-for="scenario in amortization.scenarios" :key="scenario.id">
                        <span>{{ $t('energy.amortization.scenarios.' + scenario.id) }}</span>
                        <strong>{{ formatScenarioBreakEven(scenario) }}</strong>
                    </div>
                </div>

                <details class="amortization-months" v-if="amortizationMonths.length" open>
                    <summary>{{ $t('energy.amortization.monthlySavings') }}</summary>
                    <div class="table-wrapper">
                        <table>
                            <thead><tr>
                                <th scope="col">{{ $t('energy.month') }}</th>
                                <th scope="col" class="amortization-month-amount">{{ $t('energy.savedShort') }}</th>
                                <th scope="col">{{ $t('energy.amortization.valuation') }}</th>
                            </tr></thead>
                            <tbody>
                                <tr v-for="row in amortizationMonths" :key="row.month">
                                    <th scope="row">
                                        {{ formatBreakEvenPoint(row.month) }}
                                        <small v-if="row.full_calendar_month === false && row.period_start && row.period_end">
                                            {{ formatAmortizationPeriod(row) }}
                                        </small>
                                    </th>
                                    <td class="amortization-month-amount">
                                        <template v-if="row.benefit_eur != null">{{ formatEuro(row.benefit_eur) }} €</template>
                                        <template v-else>–</template>
                                        <small v-if="row.month_quality === 'open' && row.priced_days > 0 && row.benefit_eur_priced_part != null">
                                            {{ $t('energy.amortization.partialBenefit', { amount: formatEuro(row.benefit_eur_priced_part) }) }}
                                        </small>
                                    </td>
                                    <td>
                                        {{ $t('energy.amortization.quality.' + row.month_quality) }}
                                        <small v-if="row.quality_reasons?.length">
                                            {{ row.quality_reasons.map(reason => $t('energy.amortization.reason.' + reason)).join(' · ') }}
                                        </small>
                                    </td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                </details>

                <div class="amortization-empty" v-if="!amortization.configured && !amortizationEdit">
                    {{ $t('energy.amortization.notConfigured') }}
                </div>


            </div>

            <!-- ========== KARTE 1b: MONATLICHE STROMKOSTEN ========== -->
            <p v-if="blocks.months && blocks.months !== 'ready'" role="status" :class="{ 'error-state': blocks.months === 'error' }">
                {{ $t('energy.monthlyCosts') }} · {{ blocks.months === 'loading' ? $t('common.loading') : $t('common.blockLoadFailed') }}
            </p>
            <div class="chart-card" style="margin-bottom: var(--space-lg);" v-if="monthlyData.length > 0">
                <div class="chart-header" style="margin-bottom: var(--space-md);">
                    <span class="chart-title">📅 {{ $t('energy.monthlyCosts') }}</span>
                </div>
                <div class="data-table-scroll">
                <table class="data-table">
                    <thead>
                        <tr>
                            <th>{{ $t('energy.month') }}</th>
                            <th style="text-align:right">{{ $t('energy.consumption') }}</th>
                            <th style="text-align:right">{{ $t('energy.solar') }}</th>
                            <th style="text-align:right">{{ $t('energy.autarky') }}</th>
                            <th style="text-align:right">{{ $t('energy.import') }}</th>
                            <th style="text-align:right">Ø ct/kWh</th>
                            <th style="text-align:right">{{ $t('energy.costs') }}</th>
                            <th style="text-align:right">{{ $t('energy.savedShort') }}</th>
                            <th style="text-align:right"></th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr v-for="(m, idx) in monthlyData" :key="idx"
                            :class="{ 'zebra-odd': idx % 2 === 1 }"
                            :style="{ background: m.isCurrent ? 'color-mix(in srgb, var(--accent, rgb(0, 212, 255)) 6%, transparent)' : '' }">
                            <td class="month-cell" style="font-weight: 600;">
                                <div class="month-cell-content">
                                    <span>
                                        {{ m.label }}
                                        <span v-if="m.isCurrent" style="color:var(--accent); font-size:0.75rem;"> ({{ $t('energy.current') }})</span>
                                    </span>
                                    <button v-if="m.canEditPrice" class="price-edit-btn price-edit-btn-mobile" @click="openPriceModal(m)">Preis ändern</button>
                                </div>
                            </td>
                            <td style="text-align:right; font-family:var(--font-mono);">{{ monthKwh(m.consumption) }} kWh<small v-if="m.consumptionIncomplete"> {{ $t('energy.partialSum') }}</small></td>
                            <td style="text-align:right; font-family:var(--font-mono); color:var(--solar);">{{ monthKwh(m.solar) }} kWh<small v-if="m.solarIncomplete"> {{ $t('energy.partialSum') }}</small></td>
                            <td style="text-align:right;">
                                <span class="badge">{{ autarkyText(m.autarky) }}</span>
                            </td>
                            <td style="text-align:right; font-family:var(--font-mono); color:var(--chart-series-ai, #a855f7);">{{ monthKwh(m.gridImport) }} kWh<small v-if="m.gridImportIncomplete"> {{ $t('energy.partialSum') }}</small></td>
                            <td style="text-align:right; font-family:var(--font-mono); color:var(--text-secondary); font-size:0.8rem;">
                                <template v-if="m.avgPrice != null">{{ $n(m.avgPrice, 1) }} ct</template>
                                <span v-if="m.unpricedImport > 0" style="display:block; color:var(--text-secondary); font-size:0.75rem;">{{ $t('energy.unpriced') }}</span>
                                <span v-else>—</span>
                                <span v-if="m.isDynamic" style="color:var(--success, #22c55e); font-size:0.75rem;" :title="$t('energy.dynamicTariff')">●</span>
                                <span v-else-if="m.avgPrice != null" style="color:var(--grid, #60a5fa); font-size:0.75rem;" :title="$t('energy.configuredTariff')">●</span>
                            </td>
                            <td style="text-align:right; font-family:var(--font-mono); color:var(--danger, #ef4444);">
                                {{ formatEuro(m.cost) }} €
                                <span v-if="m.costIncomplete"> {{ $t('energy.partialSum') }}</span>
                                <div v-if="m.daysDayMean > 0" class="energy-price-hint" style="font-size: 0.75rem; font-weight: 400; color: var(--text-secondary);">{{ $t('gpm.chartDayMeanDays', { days: String(m.daysDayMean) }) }}</div>
                                <div v-if="m.costIncomplete && m.daysWithoutPrice.length" class="energy-price-hint" style="font-size: 0.75rem; font-weight: 400; color: var(--text-secondary);">{{ $t('gpm.missingGpmPricesLead', { count: String(m.daysWithoutPrice.length), ranges: formatDayRangesForHint(m.daysWithoutPrice) }) }}<a href="#gpm/gpm-csv-import">{{ $t('gpm.missingGpmPricesCsv') }}</a>{{ $t('gpm.missingGpmPricesEnd') }}</div>
                                <div v-if="m.importSplit" style="font-weight: 500; font-size: 0.75rem; color: var(--text-secondary);">
                                    <div>{{ $t('energy.importOfHouse') }}<template v-if="m.importSplit.house_derived"> ({{ $t('energy.derived') }})</template> {{ fmt(m.importSplit.house.kwh) }} kWh · {{ formatEuro(moneyAmount(m.importSplit.house, 'cost_eur')) }} €<template v-if="moneyIncomplete(m.importSplit.house, 'cost_eur')"> {{ $t('energy.partialSum') }}</template></div>
                                    <div>{{ $t('energy.importOfBattery') }} {{ fmt(m.importSplit.battery.kwh) }} kWh · {{ formatEuro(moneyAmount(m.importSplit.battery, 'cost_eur')) }} €<template v-if="moneyIncomplete(m.importSplit.battery, 'cost_eur')"> {{ $t('energy.partialSum') }}</template></div>
                                    <div v-if="m.importSplit.show_unassigned">{{ $t('energy.importUnassigned') }} {{ fmt(m.importSplit.unassigned_kwh) }} kWh · {{ formatEuro(moneyAmount(m.importSplit, 'unassigned_eur')) }} €<template v-if="moneyIncomplete(m.importSplit, 'unassigned_eur')"> {{ $t('energy.partialSum') }}</template></div>
                                </div>
                            </td>
                            <td style="text-align:right; font-family:var(--font-mono); color:var(--success, #22c55e);">{{ formatEuro(m.saved) }} €<template v-if="m.savedIncomplete"> {{ $t('energy.partialSum') }}</template></td>
                            <td style="text-align:right;">
                                <button v-if="m.canEditPrice" class="price-edit-btn price-edit-btn-desktop" @click="openPriceModal(m)">Preis ändern</button>
                            </td>
                        </tr>
                    </tbody>
                    <tfoot>
                        <tr style="border-top: 2px solid var(--border-default); font-weight: 700;">
                            <td>{{ $t('energy.totalRow') }}</td>
                            <td style="text-align:right; font-family:var(--font-mono);">{{ monthKwh(monthlyTotals.consumption) }} kWh<small v-if="monthlyTotals.consumptionIncomplete"> {{ $t('energy.partialSum') }}</small></td>
                            <td style="text-align:right; font-family:var(--font-mono); color:var(--solar);">{{ monthKwh(monthlyTotals.solar) }} kWh<small v-if="monthlyTotals.solarIncomplete"> {{ $t('energy.partialSum') }}</small></td>
                            <td style="text-align:right;">
                                <span class="badge">{{ autarkyText(monthlyTotals.autarky) }}</span>
                            </td>
                            <td style="text-align:right; font-family:var(--font-mono); color:var(--chart-series-ai, #a855f7);">{{ monthKwh(monthlyTotals.gridImport) }} kWh<small v-if="monthlyTotals.gridImportIncomplete"> {{ $t('energy.partialSum') }}</small></td>
                            <td></td>
                            <td style="text-align:right; font-family:var(--font-mono); color:var(--danger, #ef4444);">{{ formatEuro(monthlyTotals.cost) }} €<template v-if="monthlyTotals.costIncomplete"> {{ $t('energy.partialSum') }}</template></td>
                            <td style="text-align:right; font-family:var(--font-mono); color:var(--success, #22c55e);">{{ formatEuro(monthlyTotals.saved) }} €<template v-if="monthlyTotals.savedIncomplete"> {{ $t('energy.partialSum') }}</template></td>
                            <td></td>
                        </tr>
                    </tfoot>
                </table>
                </div>
            </div>

            <!-- ========== KARTE 2: STROMPREISE HEUTE vs MORGEN ========== -->
            <p v-if="blocks.prices && blocks.prices !== 'ready'" role="status" :class="{ 'error-state': blocks.prices === 'error' }">
                {{ $t('energy.priceTitle') }} · {{ blocks.prices === 'loading' ? $t('common.loading') : $t('common.blockLoadFailed') }}
            </p>
            <div v-if="blocks.prices === 'ready'" class="chart-card" style="margin-bottom: var(--space-lg);">
                <div class="chart-header">
                    <span class="chart-title">{{ $t('energy.priceTitle') }}</span>
                    <div v-if="priceRanges" style="display:flex; gap:var(--space-lg); align-items:center;">
                        <span style="font-family:var(--font-mono); font-size:0.8rem; color:var(--chart-series-conservative, #f472b6);">{{ $t('common.today') }}: {{ priceRanges.todayMin }}-{{ priceRanges.todayMax }} ct</span>
                        <span style="font-family:var(--font-mono); font-size:0.8rem; color:var(--accent, #22d3ee);">{{ $t('common.tomorrow') }}: {{ priceRanges.tomorrowMin }}-{{ priceRanges.tomorrowMax }} ct</span>
                    </div>
                </div>
                <div class="price-chart-target" style="height: 320px; width: 100%;"></div>
            </div>

            <!-- ========== KARTE 3: ENERGIEQUELLEN LIVE (Power Sources) ========== -->
            <p v-if="blocks.sources && blocks.sources !== 'ready'" role="status" :class="{ 'error-state': blocks.sources === 'error' }">
                {{ $t('energy.sourcesToday') }} · {{ blocks.sources === 'loading' ? $t('common.loading') : $t('common.blockLoadFailed') }}
            </p>
            <div v-if="blocks.sources === 'ready'" class="chart-card" style="margin-bottom: var(--space-lg);">
                <div class="chart-header">
                    <span class="chart-title">🔌 {{ $t('energy.sourcesToday') }}</span>
                </div>
                <div class="sources-chart-target" style="height: 300px; width: 100%;"></div>
            </div>

            <!-- ========== KARTE 4: VERBRAUCHER ========== -->
            <div class="chart-card" v-if="visibleConsumers.length" style="margin-bottom: var(--space-lg);">
                <div class="chart-header">
                    <span class="chart-title">🔌 {{ $t('energy.consumers') }}</span>
                </div>
                <div class="consumer-grid">
                    <div v-for="item in visibleConsumers" :key="item.id" class="consumer-row clickable" @click="openConsumerModal(item.id)">
                        <span class="consumer-icon">{{ item.icon }}</span>
                        <span class="consumer-name">{{ $t(item.label) }}</span>
                        <span class="consumer-kwh">{{ storageKwh(item.data.total_kwh) }} kWh<small v-if="item.data.unknown_days?.total_kwh > 0"> {{ $t('gpm.billIncomplete') }}</small></span>
                        <span class="consumer-cost">{{ formatEuro(moneyAmount(item.data, 'cost_eur')) }} €<template v-if="item.data.complete === false"> {{ $t('gpm.billIncomplete') }}</template></span>
                        <span class="consumer-arrow">›</span>
                    </div>
                </div>
            </div>

            <!-- ========== CONSUMER DETAIL MODAL ========== -->
            <div class="modal-overlay" v-if="consumerModal" @click.self="consumerModal = null">
                <div class="modal-content">
                    <button class="modal-close" @click="consumerModal = null">✕</button>

                    <!-- HEATPUMP MODAL -->
                    <template v-if="consumerModal === 'heatpump' && consumerDetail?.heatpump">
                        <h3 style="margin:0 0 var(--space-md);">♨️ {{ $t('flow.consumer.heatpump') }} — {{ $t('common.details') }}</h3>
                        <div class="cd-grid" v-if="consumerDetail.heatpump.live">
                            <div class="cd-badge" v-if="consumerDetail.heatpump.live.heating_mode">
                                <span class="cd-label">{{ $t('energy.heatpump.heatingMode') }}</span>
                                <span class="cd-value">{{ consumerDetail.heatpump.live.heating_mode }}</span>
                            </div>
                            <div class="cd-badge" v-if="consumerDetail.heatpump.live.dhw_mode">
                                <span class="cd-label">{{ $t('energy.heatpump.dhwMode') }}</span>
                                <span class="cd-value">{{ consumerDetail.heatpump.live.dhw_mode }}</span>
                            </div>
                            <div class="cd-badge" v-if="consumerDetail.heatpump.live.dhw_charging != null">
                                <span class="cd-label">{{ $t('energy.heatpump.dhwCharging') }}</span>
                                <span class="cd-value" :style="{color: consumerDetail.heatpump.live.dhw_charging ? 'var(--success, #22c55e)' : '#6e7681'}">{{ consumerDetail.heatpump.live.dhw_charging ? $t('energy.activeUpper') : $t('energy.off') }}</span>
                            </div>
                            <div class="cd-badge" v-if="consumerDetail.heatpump.live.pv_active != null">
                                <span class="cd-label">{{ $t('energy.heatpump.pvMode') }}</span>
                                <span class="cd-value" :style="{color: consumerDetail.heatpump.live.pv_active ? 'var(--solar, #fbbf24)' : '#6e7681'}">{{ consumerDetail.heatpump.live.pv_active ? '☀ ' + $t('energy.activeUpper') : $t('energy.off') }}</span>
                            </div>
                        </div>
                        <div class="cd-stats" v-if="consumerDetail.heatpump.live">
                            <div class="cd-stat" v-if="consumerDetail.heatpump.live.storage_temp != null">
                                <span class="cd-stat-icon">🌡️</span>
                                <span class="cd-stat-value" :style="{color: consumerDetail.heatpump.live.storage_temp > 55 ? 'var(--danger, #ef4444)' : consumerDetail.heatpump.live.storage_temp > 40 ? 'var(--solar, #fbbf24)' : 'var(--accent, #22d3ee)'}">{{ consumerDetail.heatpump.live.storage_temp }}°C</span>
                                <span class="cd-stat-label">{{ $t('energy.heatpump.storage') }}</span>
                            </div>
                            <div class="cd-stat" v-if="consumerDetail.heatpump.live.electric_power != null">
                                <span class="cd-stat-icon">⚡</span>
                                <span class="cd-stat-value">{{ consumerDetail.heatpump.live.electric_power }} kW</span>
                                <span class="cd-stat-label">{{ $t('energy.heatpump.electricInput') }}</span>
                            </div>
                            <div class="cd-stat" v-if="consumerDetail.heatpump.live.thermal_power != null">
                                <span class="cd-stat-icon">🔥</span>
                                <span class="cd-stat-value">{{ consumerDetail.heatpump.live.thermal_power }} kW</span>
                                <span class="cd-stat-label">{{ $t('energy.heatpump.thermalPower') }}</span>
                            </div>
                            <div class="cd-stat" v-if="consumerDetail.heatpump.live.jaz != null">
                                <span class="cd-stat-icon">📊</span>
                                <span class="cd-stat-value" :style="{color: consumerDetail.heatpump.live.jaz >= 3.5 ? 'var(--success, #22c55e)' : consumerDetail.heatpump.live.jaz >= 2.5 ? 'var(--solar, #fbbf24)' : 'var(--danger, #ef4444)'}">{{ consumerDetail.heatpump.live.jaz }}</span>
                                <span class="cd-stat-label">JAZ</span>
                            </div>
                            <div class="cd-stat" v-if="consumerDetail.heatpump.live.daily_kwh != null">
                                <span class="cd-stat-icon">🔋</span>
                                <span class="cd-stat-value">{{ consumerDetail.heatpump.live.daily_kwh }} kWh</span>
                                <span class="cd-stat-label">{{ $t('energy.heatpump.energyToday') }}</span>
                            </div>
                            <div class="cd-stat" v-if="consumerDetail.heatpump.live.pv_energy_today != null">
                                <span class="cd-stat-icon">☀️</span>
                                <span class="cd-stat-value" style="color:var(--solar, #fbbf24);">{{ consumerDetail.heatpump.live.pv_energy_today }} kWh</span>
                                <span class="cd-stat-label">{{ $t('energy.heatpump.pvToHpToday') }}</span>
                            </div>
                            <div class="cd-stat" v-if="consumerDetail.heatpump.live.grid_energy_today != null">
                                <span class="cd-stat-icon">⚡</span>
                                <span class="cd-stat-value" style="color:var(--chart-series-ai, #a855f7);">{{ consumerDetail.heatpump.live.grid_energy_today }} kWh</span>
                                <span class="cd-stat-label">{{ $t('energy.heatpump.gridToHpToday') }}</span>
                            </div>
                            <div class="cd-stat" v-if="consumerDetail.heatpump.live.unassigned_energy_today != null">
                                <span class="cd-stat-icon">🔌</span>
                                <span class="cd-stat-value" style="color:var(--accent, #38bdf8);">{{ consumerDetail.heatpump.live.unassigned_energy_today }} kWh</span>
                                <span class="cd-stat-label">{{ $t('energy.heatpump.unassignedToday') }}</span>
                            </div>
                            <div class="cd-stat" v-if="consumerDetail.heatpump.live.rounding_difference_today != null">
                                <span class="cd-stat-icon">≈</span>
                                <span class="cd-stat-value">{{ consumerDetail.heatpump.live.rounding_difference_today > 0 ? '+' : '' }}{{ consumerDetail.heatpump.live.rounding_difference_today }} kWh</span>
                                <span class="cd-stat-label">{{ $t('energy.heatpump.roundingDifference') }}</span>
                            </div>
                            <div class="cd-stat" v-if="consumerDetail.heatpump.live.excess_energy_today != null">
                                <span class="cd-stat-icon">⚠️</span>
                                <span class="cd-stat-value" style="color:var(--danger, #ef4444);">+{{ consumerDetail.heatpump.live.excess_energy_today }} kWh</span>
                                <span class="cd-stat-label">{{ $t('energy.heatpump.excessToday') }}</span>
                            </div>
                            <div class="cd-stat" v-if="consumerDetail.heatpump.live.pv_share_percent != null">
                                <span class="cd-stat-icon">🌿</span>
                                <span class="cd-stat-value" style="color:var(--success, #22c55e);">{{ consumerDetail.heatpump.live.pv_share_percent }}%</span>
                                <span class="cd-stat-label">{{ $t('energy.heatpump.pvShare') }}</span>
                            </div>
                            <div class="cd-stat" v-if="consumerDetail.heatpump.live.grid_share_percent != null">
                                <span class="cd-stat-icon">⚡</span>
                                <span class="cd-stat-value" style="color:var(--chart-series-ai, #a855f7);">{{ consumerDetail.heatpump.live.grid_share_percent }}%</span>
                                <span class="cd-stat-label">{{ $t('energy.heatpump.gridShare') }}</span>
                            </div>
                            <div class="cd-stat" v-if="consumerDetail.heatpump.live.compressor_starts != null">
                                <span class="cd-stat-icon">🔄</span>
                                <span class="cd-stat-value">{{ consumerDetail.heatpump.live.compressor_starts }}</span>
                                <span class="cd-stat-label">{{ $t('energy.heatpump.compressorStarts') }}</span>
                            </div>
                        </div>
                    </template>

                    <!-- HEATINGROD MODAL -->
                    <template v-if="consumerModal === 'heatingrod' && consumerDetail?.heatingrod">
                        <h3 style="margin:0 0 var(--space-md);">🔥 {{ $t('flow.consumer.heatingrod') }} — {{ $t('common.details') }}</h3>
                        <div class="cd-stats">
                            <div class="cd-stat" v-if="consumerDetail.heatingrod.live.power != null">
                                <span class="cd-stat-icon">⚡</span>
                                <span class="cd-stat-value">{{ consumerDetail.heatingrod.live.power }} W</span>
                                <span class="cd-stat-label">{{ $t('energy.currentPower') }}</span>
                            </div>
                            <div class="cd-stat" v-if="consumerDetail.heatingrod.live.daily_kwh != null">
                                <span class="cd-stat-icon">📊</span>
                                <span class="cd-stat-value">{{ consumerDetail.heatingrod.live.daily_kwh }} kWh</span>
                                <span class="cd-stat-label">{{ $t('common.today') }}</span>
                            </div>
                        </div>
                    </template>

                    <!-- WALLBOX MODAL -->
                    <template v-if="consumerModal === 'wallbox' && consumerDetail?.wallbox">
                        <h3 style="margin:0 0 var(--space-md);">🚗 {{ $t('energy.wallbox') }} — {{ $t('common.details') }}</h3>
                        <div class="cd-stats">
                            <div class="cd-stat" v-if="consumerDetail.wallbox.live.state">
                                <span class="cd-stat-icon">🔌</span>
                                <span class="cd-stat-value">{{ consumerDetail.wallbox.live.state }}</span>
                                <span class="cd-stat-label">{{ $t('settings.statusLabel') }}</span>
                            </div>
                            <div class="cd-stat" v-if="consumerDetail.wallbox.live.charge_mode">
                                <span class="cd-stat-icon">⚡</span>
                                <span class="cd-stat-value">{{ consumerDetail.wallbox.live.charge_mode }}</span>
                                <span class="cd-stat-label">{{ $t('energy.chargeMode') }}</span>
                            </div>
                            <div class="cd-stat" v-if="consumerDetail.wallbox.live.power != null">
                                <span class="cd-stat-icon">💪</span>
                                <span class="cd-stat-value">{{ consumerDetail.wallbox.live.power }} W</span>
                                <span class="cd-stat-label">{{ $t('energy.chargePower') }}</span>
                            </div>
                            <div class="cd-stat" v-if="consumerDetail.wallbox.live.session_kwh != null">
                                <span class="cd-stat-icon">🔋</span>
                                <span class="cd-stat-value">{{ consumerDetail.wallbox.live.session_kwh }} kWh</span>
                                <span class="cd-stat-label">{{ $t('energy.session') }}</span>
                            </div>
                            <div class="cd-stat" v-if="consumerDetail.wallbox.live.daily_kwh != null">
                                <span class="cd-stat-icon">📊</span>
                                <span class="cd-stat-value">{{ consumerDetail.wallbox.live.daily_kwh }} kWh</span>
                                <span class="cd-stat-label">{{ $t('common.today') }}</span>
                            </div>
                        </div>
                    </template>
                </div>
            </div>

            <modern-page-guide page="energy"></modern-page-guide>
        </div>
    `,

    setup(props) {
        const t = window.SFMLI18n ? window.SFMLI18n.t : (key) => key;
        const locale = { value: window.SFMLI18n ? window.SFMLI18n.current : 'en' };
        const bcp = (l) => ({ de: 'de-DE', en: 'en-US', pl: 'pl-PL' }[l] || 'en-US');

        const defaultConsumerAtlas = {
            success: true,
            period: null,
            summary: {
                configured_count: 0,
                enabled_count: 0,
                known_kwh: 0,
                home_consumption_kwh: 0,
                unknown_kwh: 0,
                active_power_w: 0,
                top_consumer: null,
            },
            consumers: [],
            daily: [],
        };

        const billing = ref(null);
        const billingError = ref(null);
        const priceData = ref(null);
        const sourcesData = ref(null);
        const monthlyData = ref([]);
        const amortization = ref(null);
        const amortizationError = ref(null);
        const amortizationEdit = ref(false);
        const amortizationSaving = ref(false);
        const amortizationForm = reactive({
            investment_eur: '',
            subsidy_eur: '',
            commissioning_date: '',
            annual_running_costs_eur: '',
            electricity_price_increase_percent: '2.0',
            degradation_percent: '0.5',
            feed_in_policy: 'documented',
        });
        const consumerAtlas = ref(defaultConsumerAtlas);
        const consumerAtlasError = ref(null);
        const consumerAtlasNotice = ref(null);
        const consumerAtlasSaving = ref(false);
        const consumerAtlasForm = reactive({
            name: '',
            entity_id: '',
            start_kwh: '',
            category: 'entertainment',
            color: (window.sfmlThemeColor?.("--accent") || "#06b6d4"),
        });
        const consumerModal = ref(null);
        const consumerDetail = ref(null);
        const timeContext = reactive({
            timezone: null,
            today: null,
            current_hour: null,
            current_month: null,
            current_year: null,
        });
        let priceChart = null;
        let sourcesChart = null;
        let amortizationChart = null;
        let consumerAtlasChart = null;
        // Localized via months.shortJan/shortFeb/... at use-site.
        const MONTH_SHORT_KEYS = [
            'months.shortJan', 'months.shortFeb', 'months.shortMar', 'months.shortApr',
            'months.shortMay', 'months.shortJun', 'months.shortJul', 'months.shortAug',
            'months.shortSep', 'months.shortOct', 'months.shortNov', 'months.shortDec',
        ];
        const MONTH_NAMES = MONTH_SHORT_KEYS.map(k => t(k));

        function num(v, fallback = 0) { return v ?? fallback; }
        function fmt(v) { return v == null ? '–' : window.SFMLI18n.formatNumber(v, 1); }
        function monthKwh(v) { return v == null ? '–' : window.SFMLI18n.formatNumber(v, 0); }
        function incomplete(record, field) {
            return record?.unknown_days?.[field] > 0 || record?.complete === false;
        }
        const billingDates = computed(() => {
            const { start, end } = billing.value?.period || {};
            const lang = energyChartLocale();
            const dayMonth = lang === 'de-DE' ? undefined : { day: 'numeric', month: 'short' };
            const format = (iso) => formatHintLocalDay(iso, lang, false, dayMonth);
            return {
                range: start && end ? format(start) + ' – ' + format(end) : '',
            };
        });
        const dayCoverage = computed(() => {
            const coverage = billing.value?.period?.coverage;
            if (!(coverage?.backfilled_days > 0 || coverage?.without_data_days > 0)) return '';
            return t('energy.dayCoverage', {
                measured: coverage.measured_days,
                backfilled: coverage.backfilled_days,
                missing: coverage.without_data_days,
            });
        });
        const storage = computed(() => billing.value?.battery?.storage);
        function autarkyFor(record) {
            if (record?.autarky_display) return record.autarky_display;
            // Older responses can provide a partial ratio without period-wide bounds.
            const bounds = record?.battery?.storage ?? record;
            const partial = record?.unknown_days?.autarkie_percent > 0 || record?.autarky_complete === false
                || (record?.autarky_consumption_kwh != null && record?.consumption_kwh != null
                    && record.autarky_consumption_kwh < record.consumption_kwh)
                || record?.autarky_excluded_days > 0 || bounds?.storage_missing_soc_days?.length > 0;
            const consumption = record?.autarky_consumption_kwh ?? record?.consumption_kwh;
            const value = finiteOrNull(record?.autarkie_percent);
            if (!partial && value != null && consumption !== 0) {
                const own = record.autarky_self_kwh ?? record.self_consumption_kwh;
                return {mode: 'exact', value, consumption_kwh: consumption, min_kwh: own, max_kwh: own};
            }
            if (consumption !== 0 && bounds?.autarkie_min_percent != null && bounds?.autarkie_max_percent != null
                    && bounds.autarky_bounds_complete !== false && !bounds.storage_missing_soc_days?.length) {
                return {mode: 'range', min: bounds.autarkie_min_percent, max: bounds.autarkie_max_percent,
                    consumption_kwh: record.consumption_kwh};
            }
            return {mode: 'unavailable'};
        }
        const billAutarky = computed(() => autarkyFor(billing.value));

        function autarkySpan(display) {
            return display.mode === 'range' ? display.max - display.min : 0;
        }
        function autarkyText(display) {
            if (display.mode === 'exact' && display.value != null) return monthKwh(display.value) + ' %';
            if (display.mode !== 'range' || display.min == null || display.max == null) return '–';
            const span = autarkySpan(display);
            if (!span) return monthKwh(display.min) + ' %';
            if (span < 1) return t('energy.approxAutarky', { value: monthKwh((display.min + display.max) / 2) });
            return monthKwh(display.min) + '–' + monthKwh(display.max) + ' %';
        }
        const ringValue = computed(() => {
            const display = billAutarky.value;
            return display.value ?? (autarkySpan(display) < 1 ? (display.min + display.max) / 2 : display.min);
        });
        const autarkyInfo = computed(() => {
            const span = autarkySpan(billAutarky.value);
            return t('energy.autarkyInfo') + (span > 0 && span < 1 ? ' ' + t('energy.approxInfo') : '');
        });
        const rangeShare = computed(() => {
            const display = billAutarky.value;
            const span = autarkySpan(display);
            if (!(span >= 1)) return null;
            const share = display.consumption_kwh > 0 && display.min_kwh != null && display.max_kwh != null
                ? (display.max_kwh - display.min_kwh) / display.consumption_kwh * 100 : span;
            return Math.round(share) < 1 ? '<1' : monthKwh(share);
        });

        function totalAutarky(months) {
            let home = 0, low = 0, high = 0, range = false;
            for (const month of months) {
                const a = month.autarky;
                const kwh = a.consumption_kwh ?? month.consumption;
                if (a.mode === 'unavailable' || a.basis_days === 0 || !(kwh > 0)) continue;
                home += kwh;
                low += a.min_kwh ?? kwh * (a.min ?? a.value) / 100;
                high += a.max_kwh ?? kwh * (a.max ?? a.value) / 100;
                range ||= a.mode === 'range';
            }
            if (!home) return {mode: 'unavailable'};
            const min = Math.min(100, 100 * low / home);
            return range ? {mode: 'range', min, max: Math.min(100, 100 * high / home)} : {mode: 'exact', value: min};
        }

        const noteTypes = [
            {reason: 'missing_soc', text: 'energy.pastSocGap', noAction: true},
            {reason: 'missing_daily_values', text: 'energy.dailyGap', single: 'energy.dailyGapOne', action: 'energy.addReadings', href: '#corrections'},
            {reason: 'uncertified_discharge', text: 'energy.dischargeGap', single: 'energy.dischargeGapOne', action: 'energy.addReadings', href: '#corrections'},
            {reason: 'prices_missing', text: 'energy.priceGap', action: 'energy.checkPrices', href: '#gpm'},
        ];
        const dataNotes = computed(() => {
            const display = billAutarky.value;
            const notes = [];
            for (let note of noteTypes) {
                const impact = display.affected?.[note.reason];
                if (note.reason === 'missing_soc' && display.sensor_offline === true) {
                    note = {reason: note.reason, text: 'energy.sensorOffline', action: 'energy.checkSensor',
                        href: '/config/integrations/integration/sfml_stats'};
                } else if (!impact?.days) {
                    continue;
                } else if (note.reason === 'missing_soc') {
                    // A historical gap cannot affect more than the final capped span.
                    if (!rangeShare.value || impact.kwh * 100 < display.consumption_kwh) continue;
                } else if (note.reason === 'prices_missing') {
                    const days = display.data_days ?? billing.value?.period?.days_with_data;
                    const home = display.total_consumption_kwh ?? display.consumption_kwh ?? billing.value?.household?.total_kwh;
                    if (!(days > 0 && impact.days * 20 > days) && !(home > 0 && impact.kwh * 20 > home)) continue;
                }
                notes.push({
                    ...note, days: impact?.days,
                    text: impact?.days === 1 && note.single ? note.single : note.text,
                    ranges: note.reason === 'prices_missing' ? '' : formatDayRangesForHint(impact?.dates, true),
                });
            }
            // Older responses supplied bounds without a cause or dates.
            if (rangeShare.value && !notes.some(note => ['missing_soc', 'uncertified_discharge'].includes(note.reason))) {
                notes.push({reason: 'unknown_origin', text: 'energy.rangeDetailsMissing', action: 'energy.checkReadings', href: '#corrections'});
            }
            return notes;
        });

        function showDataNotes() {
            // Keep the app's hash route while navigating within this page.
            const target = document.getElementById('energy-data-notes');
            target?.focus({ preventScroll: true });
            target?.scrollIntoView({ block: 'start' });
        }

        function openDataNote(event, href) {
            if (!event || href.startsWith('#') || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
            if (window.SFMLApi?.navigateHa?.(href)) event.preventDefault();
        }

        function storageKwh(value) {
            const amount = finiteOrNull(value);
            if (amount > 0 && amount < 0.01) return '< ' + window.SFMLI18n.formatNumber(0.01, 2);
            if (amount > 0 && amount < 0.1) return window.SFMLI18n.formatNumber(amount, 2);
            return amount == null ? '–' : fmt(amount);
        }
        function cardMoney(value) {
            return finiteOrNull(value) == null ? '–' : formatEuro(value) + ' €';
        }
        function finiteMoney(value) {
            return finiteOrNull(value);
        }
        function monthCost(row) {
            return finiteMoney(row && row.cost_eur);
        }
        function monthSaved(row) {
            return finiteMoney(row && row.total_savings_eur);
        }
        function sumMoney(values) {
            let total = 0;
            for (let index = 0; index < values.length; index += 1) {
                const number = finiteMoney(values[index]);
                if (number == null) return null;
                total += number;
            }
            return total;
        }
        function formatEuro(v) {
            if (v == null || v === "") return "\u2013";
            const n = Number(v);
            if (!Number.isFinite(n)) return "\u2013";
            const lang = window.SFMLI18n ? window.SFMLI18n.current : 'de';
            const locale = lang === 'en' || lang === 'pl' ? lang : 'de';
            return new Intl.NumberFormat(locale, {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
                useGrouping: true,
            }).format(n);
        }
        function moneyAmount(record, field) {
            return shownMoney(record, field).amount;
        }
        function moneyIncomplete(record, field) {
            return shownMoney(record, field).incomplete;
        }
        function formatPower(v) {
            const n = Number(v ?? 0);
            if (!Number.isFinite(n) || n <= 0) return '0 W';
            if (n >= 1000) return window.SFMLI18n.formatNumber(n / 1000, 1) + ' kW';
            return window.SFMLI18n.formatNumber(n, 0) + ' W';
        }
        function syncTimeContext(payload) {
            const ctx = payload?.time_context;
            if (!ctx || typeof ctx !== 'object') return;
            Object.assign(timeContext, ctx);
        }
        function haCurrentHour() {
            const hour = Number(timeContext.current_hour);
            return Number.isFinite(hour) ? hour : new Date().getHours();
        }
        function currentYearMonthKey() {
            const year = Number(timeContext.current_year) || new Date().getFullYear();
            const month = Number(timeContext.current_month) || (new Date().getMonth() + 1);
            return `${year}-${String(month).padStart(2, '0')}`;
        }
        function formatHaTime(value) {
            if (!value) return '';
            const date = value instanceof Date ? value : new Date(value);
            if (Number.isNaN(date.getTime())) return '';
            return new Intl.DateTimeFormat(bcp(locale.value), {
                hour: '2-digit',
                minute: '2-digit',
                timeZone: timeContext.timezone || undefined,
            }).format(date);
        }
        async function postJson(url, body) {
            const response = await fetch(url, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(body),
            });
            const payload = await response.json().catch(() => null);
            if (!response.ok || payload?.success === false) {
                throw new Error(payload?.error?.message || payload?.error || 'Der Vorgang konnte nicht ausgeführt werden.');
            }
            return payload;
        }
        async function deleteJson(url) {
            const response = await fetch(url, { method: 'DELETE' });
            const payload = await response.json().catch(() => null);
            if (!response.ok || payload?.success === false) {
                throw new Error(payload?.error?.message || payload?.error || 'Der Vorgang konnte nicht ausgeführt werden.');
            }
            return payload;
        }

        const monthlyTotals = computed(() => {
            const d = monthlyData.value;
            const finance = billing.value && billing.value.finance ? billing.value.finance : null;
            const costShown = shownMoney(finance, "grid_cost_eur");
            const savedShown = shownMoney(finance, "total_savings_eur");
            const money = {
                cost: costShown.amount,
                saved: savedShown.amount,
                costIncomplete: costShown.incomplete,
                savedIncomplete: savedShown.incomplete,
            };
            const sumKnown = field => {
                const known = d.filter(m => m[field] != null);
                return known.length ? known.reduce((sum, m) => sum + m[field], 0) : null;
            };
            const partial = field => d.some(m => m[field + 'Incomplete'])
                || (d.some(m => m[field] == null) && d.some(m => m[field] != null));
            return {
                consumption: sumKnown('consumption'),
                consumptionIncomplete: partial('consumption'),
                solar: sumKnown('solar'),
                solarIncomplete: partial('solar'),
                autarky: totalAutarky(d),
                gridImport: sumKnown('gridImport'),
                gridImportIncomplete: partial('gridImport'),
                ...money,
            };
        });

        const avgDaily = computed(() => {
            const b = billing.value;
            if (b?.solar?.total_kwh == null || incomplete(b.solar, 'total_kwh')) return '–';
            const days = b.period?.days_elapsed;
            return days > 0 ? window.SFMLI18n.formatNumber(b.solar.total_kwh / days, 1) : '–';
        });

        const savedKwh = computed(() => {
            const b = billing.value;
            if (!b) return '0';
            if (b.household?.self_supplied_kwh == null) return '–';
            return window.SFMLI18n.formatNumber(b.household.self_supplied_kwh, 0);
        });

        function flowUnknown(flow) {
            return billing.value?.flows_unknown_days?.[flow] > 0;
        }

        // A period with unknown days shows the sum of its known days as a lower bound.
        function flowKwh(value, flow) {
            if (value === null) return '–';
            if (!flowUnknown(flow)) return fmt(value);
            return value > 0 ? `≥ ${fmt(value)}` : '–';
        }

        const balanceUnknownKwh = computed(() => {
            const value = Number(billing.value?.household?.from_unknown_kwh ?? 0);
            return Number.isFinite(value) ? Math.max(0, value) : 0;
        });

        function wholePercentages(values) {
            const cleaned = values.map(value => {
                const number = Number(value ?? 0);
                return Number.isFinite(number) ? Math.max(0, number) : 0;
            });
            const total = cleaned.reduce((sum, value) => sum + value, 0);
            if (total <= 0) return cleaned.map(() => 0);
            const raw = cleaned.map(value => value / total * 100);
            const rounded = raw.map(value => Math.round(value));
            let diff = 100 - rounded.reduce((sum, value) => sum + value, 0);
            while (diff !== 0) {
                const direction = diff > 0 ? 1 : -1;
                let bestIndex = -1;
                let bestScore = -Infinity;
                raw.forEach((value, index) => {
                    if (cleaned[index] <= 0) return;
                    if (direction < 0 && rounded[index] <= 0) return;
                    const score = direction > 0
                        ? value - rounded[index]
                        : rounded[index] - value;
                    if (score > bestScore) {
                        bestScore = score;
                        bestIndex = index;
                    }
                });
                if (bestIndex < 0) break;
                rounded[bestIndex] += direction;
                diff -= direction;
            }
            return rounded;
        }

        const breakdownPct = computed(() => {
            const b = billing.value;
            if (!b) return { solar: 0, battery: 0, grid: 0, unknown: 0 };
            const solarRaw = Math.max(0, num(b.solar?.to_house_kwh));
            const batteryRaw = Math.max(0, b.household?.from_battery_kwh ?? 0);
            const gridRaw = Math.max(0, num(b.household?.from_grid_kwh));
            const unknownRaw = balanceUnknownKwh.value;
            const [solar, battery, grid, unknown] = wholePercentages([
                solarRaw,
                batteryRaw,
                gridRaw,
                unknownRaw,
            ]);
            return {
                solar,
                battery,
                grid,
                unknown,
            };
        });

        const priceRanges = computed(() => {
            const ph = priceData.value?.price_hours;
            if (!ph || !ph.length) return null;
            const finitePrices = (rows) => priceBounds(rows);
            const todayHours = ph.filter(h => !h.is_tomorrow);
            if (!todayHours.length) return null;
            const today = finitePrices(todayHours);
            const tomorrow = finitePrices(ph.filter(h => h.is_tomorrow));
            const lowest = (values) => values.length ? window.SFMLI18n.formatNumber(Math.min(...values), 2) : '--';
            const highest = (values) => values.length ? window.SFMLI18n.formatNumber(Math.max(...values), 2) : '--';
            return {
                todayMin: lowest(today),
                todayMax: highest(today),
                tomorrowMin: lowest(tomorrow),
                tomorrowMax: highest(tomorrow),
            };
        });

        const visibleConsumers = computed(() => [
            { id: 'heatpump', icon: '♨️', label: 'flow.consumer.heatpump' },
            { id: 'heatingrod', icon: '🔥', label: 'flow.consumer.heatingrod' },
            { id: 'wallbox', icon: '🚗', label: 'energy.wallbox' },
        ].map(item => ({ ...item, data: billing.value?.consumers?.[item.id] }))
            .filter(({ data }) => data?.total_kwh > 0 || data?.unknown_days?.total_kwh > 0));

        const consumerAtlasConsumers = computed(() => consumerAtlas.value?.consumers || []);

        const consumerAtlasTopName = computed(() => (
            consumerAtlas.value?.summary?.top_consumer?.name || t('energy.consumerAtlas.none')
        ));

        const amortizationIsEstimate = computed(() => (
            amortization.value?.summary?.estimate_basis === 'known_values'
        ));

        // Numeric ring value (0-100) or null; the estimate is floored so it never overstates.
        const amortizationProgressValue = computed(() => {
            const summary = amortization.value?.summary;
            const estimate = amortizationIsEstimate.value;
            const raw = estimate ? summary?.progress_percent_priced_part : summary?.progress_percent;
            if (raw === null || raw === undefined || raw === '') return null;
            const value = Number(raw);
            if (!Number.isFinite(value)) return null;
            const clamped = Math.max(0, Math.min(100, value));
            return estimate ? Math.floor(clamped) : Number(clamped.toFixed(0));
        });

        const amortizationProgress = computed(() => (
            amortizationProgressValue.value === null ? '\u2013' : String(amortizationProgressValue.value)
        ));

        const amortizationProgressText = computed(() => {
            if (amortizationProgressValue.value === null) return '\u2013';
            return (amortizationIsEstimate.value ? '\u2248 ' : '') + amortizationProgressValue.value + ' %';
        });

        const amortizationChipPct = computed(() => (
            amortizationIsEstimate.value && amortizationProgressValue.value !== null
                ? '\u2248 ' + amortizationProgressValue.value
                : amortizationProgress.value
        ));

        const amortizationMonths = computed(() => (
            (amortization.value?.series || []).filter(row => row.month_quality).reverse()
        ));

        const amortizationHistoryNote = computed(() => amortization.value?.summary?.history_quality === 'estimated'
            ? t('energy.amortization.quality.estimated')
            : t('gpm.billIncomplete'));

        const amortizationProjectionNote = computed(() => {
            const summary = amortization.value?.summary;
            if (!summary || !amortization.value.configured) return '';
            if (summary.status === 'unavailable') {
                return Number.isInteger(summary.basis_months) && summary.basis_months < 3
                    ? t('energy.amortization.insufficientMonths', { n: summary.basis_months })
                    : '';
            }
            const notes = [];
            if (summary.basis_estimated_months > 0) {
                notes.push(t('energy.amortization.estimatedMonths', { n: summary.basis_estimated_months }));
            }
            if (summary?.estimate_basis === 'known_values' && !summary.basis_estimated_months) notes.push(t('energy.amortization.estimate'));
            if (summary?.basis_quality === 'partial') {
                notes.push(t('energy.amortization.basisPartial', { n: summary.basis_months }));
            }
            return notes.join(' \u00b7 ');
        });

        const amortizationDegradation = computed(() => {
            const value = Number(amortization.value?.settings?.degradation_percent ?? 0.5);
            return window.SFMLI18n.formatNumber(Number.isFinite(value) ? value : 0.5, 1);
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

        const billingOriginChips = computed(() => originChips(billing.value?.provenance));

        const amortizationRingStyle = computed(() => ({
            background: `conic-gradient(var(--success, #22c55e) ${amortizationProgressValue.value ?? 0}%, color-mix(in srgb, var(--text-primary) 8%, transparent) 0)`,
        }));

        function formatBreakEvenPoint(monthKey, yearOnly) {
            const lang = window.SFMLI18n ? window.SFMLI18n.current : 'de';
            const locale = lang === 'en' || lang === 'pl' ? lang : 'de';
            const match = typeof monthKey === 'string' ? /^(\d{4})-(\d{2})$/.exec(monthKey) : null;
            if (match) {
                const year = Number(match[1]);
                const month = Number(match[2]);
                if (month >= 1 && month <= 12) {
                    return new Intl.DateTimeFormat(locale, {
                        month: 'short',
                        year: 'numeric',
                        timeZone: 'UTC',
                    }).format(new Date(Date.UTC(year, month - 1, 1)));
                }
            }
            return yearOnly ? String(yearOnly) : '';
        }

        function formatAmortizationPeriod(row) {
            const start = formatHintLocalDay(row.period_start, energyChartLocale());
            return row.period_start === row.period_end ? start
                : start + ' – ' + formatHintLocalDay(row.period_end, energyChartLocale());
        }

        const amortizationBreakEven = computed(() => {
            const summary = amortization.value?.summary;
            if (!amortization.value?.configured) return t('energy.amortization.open');
            if (summary?.status === 'reached') return t('energy.amortization.reached');
            if (summary?.status === 'estimated_reached') return t('energy.amortization.estimatedReached');
            return formatBreakEvenPoint(summary?.break_even_month, summary?.break_even_year)
                || t('energy.amortization.unavailable');
        });

        function parseMoneyInput(value) {
            const number = Number(String(value ?? '').replace(',', '.'));
            return Number.isFinite(number) ? Math.max(0, number) : 0;
        }

        function parsePercentInput(value, fallback) {
            const number = Number(String(value ?? '').replace(',', '.'));
            return Number.isFinite(number) ? number : fallback;
        }

        function syncAmortizationForm(settings) {
            const s = settings || {};
            amortizationForm.investment_eur = String(s.investment_eur ?? '');
            amortizationForm.subsidy_eur = String(s.subsidy_eur ?? '');
            amortizationForm.commissioning_date = s.commissioning_date || '';
            amortizationForm.feed_in_policy = s.feed_in_policy || 'documented';
            amortizationForm.annual_running_costs_eur = String(s.annual_running_costs_eur ?? '');
            amortizationForm.electricity_price_increase_percent = String(s.electricity_price_increase_percent ?? '2.0');
            amortizationForm.degradation_percent = String(s.degradation_percent ?? '0.5');
        }

        function formatScenarioBreakEven(scenario) {
            if (scenario.months_to_break_even === 0) {
                return scenario.estimate
                    ? t('energy.amortization.estimatedReached')
                    : t('energy.amortization.reached');
            }
            return formatBreakEvenPoint(scenario.break_even_month, scenario.break_even_year)
                || t('energy.amortization.unavailable');
        }

        function toggleAmortizationEdit() {
            amortizationEdit.value = !amortizationEdit.value;
        }

        async function saveAmortizationSettings() {
            amortizationSaving.value = true;
            amortizationError.value = null;
            try {
                const payload = {
                    investment_eur: parseMoneyInput(amortizationForm.investment_eur),
                    subsidy_eur: parseMoneyInput(amortizationForm.subsidy_eur),
                    commissioning_date: amortizationForm.commissioning_date || null,
                    feed_in_policy: amortizationForm.feed_in_policy,
                    annual_running_costs_eur: parseMoneyInput(amortizationForm.annual_running_costs_eur),
                    electricity_price_increase_percent: parsePercentInput(amortizationForm.electricity_price_increase_percent, 2.0),
                    degradation_percent: parsePercentInput(amortizationForm.degradation_percent, 0.5),
                };
                const result = await postJson('/api/sfml_stats/amortization', payload);
                amortization.value = result;
                syncAmortizationForm(result.settings);
                amortizationEdit.value = false;
                await nextTick();
                renderAmortizationChart(result);
            } catch (err) {
                amortizationError.value = err?.message || t('energy.amortization.saveFailed');
            } finally {
                amortizationSaving.value = false;
            }
        }

        function resetConsumerAtlasForm() {
            consumerAtlasForm.name = '';
            consumerAtlasForm.entity_id = '';
            consumerAtlasForm.start_kwh = '';
            consumerAtlasForm.category = 'entertainment';
            consumerAtlasForm.color = (window.sfmlThemeColor?.("--accent") || "#06b6d4");
        }

        async function reloadConsumerAtlas() {
            const atlas = await SFMLApi.fetch('/api/sfml_stats/consumer_atlas', { forceRefresh: true });
            consumerAtlas.value = atlas || defaultConsumerAtlas;
            syncTimeContext(atlas);
            await nextTick();
            renderConsumerAtlasChart(consumerAtlas.value);
        }

        async function saveConsumerAtlasEntry() {
            consumerAtlasSaving.value = true;
            consumerAtlasError.value = null;
            consumerAtlasNotice.value = null;
            try {
                await postJson('/api/sfml_stats/consumer_atlas', {
                    name: consumerAtlasForm.name,
                    entity_id: consumerAtlasForm.entity_id,
                    start_kwh: consumerAtlasForm.start_kwh,
                    category: consumerAtlasForm.category,
                    color: consumerAtlasForm.color,
                    enabled: true,
                });
                resetConsumerAtlasForm();
                await reloadConsumerAtlas();
            } catch (err) {
                consumerAtlasError.value = err?.message || t('energy.consumerAtlas.saveFailed');
            } finally {
                consumerAtlasSaving.value = false;
            }
        }

        async function deleteConsumerAtlasEntry(consumerId) {
            if (!consumerId) return;
            consumerAtlasError.value = null;
            consumerAtlasNotice.value = null;
            try {
                await deleteJson(`/api/sfml_stats/consumer_atlas/${encodeURIComponent(consumerId)}`);
                await reloadConsumerAtlas();
            } catch (err) {
                consumerAtlasError.value = err?.message || t('energy.consumerAtlas.deleteFailed');
            }
        }

        const blocks = reactive({
            bill: 'loading', months: 'loading', prices: 'loading', sources: 'loading',
            amort: 'loading', atlas: 'loading',
        });
        let disposed = false;

        function updateMonths(monthlyRaw) {
            const nowKey = currentYearMonthKey();

            const rows = monthlyRaw.map(m => {
                const parts = m.month.split('-');
                const year = parseInt(parts[0]);
                const month = parseInt(parts[1]);

                const avgNumber = finiteMoney(m.avg_price_ct);
                const isDynamic = m.price_mode
                    ? m.price_mode === 'gpm_dynamic'
                    : m.cost_source === 'dynamic' || m.cost_source === 'hybrid';
                const priceMode = m.price_mode || (isDynamic ? 'dynamic' : null);
                const costShown = shownMoney(m, "cost_eur");
                const savedShown = shownMoney(m, "total_savings_eur");

                return {
                    monthKey: m.month,
                    year,
                    monthNumber: month,
                    autarky: autarkyFor(m),
                    label: MONTH_NAMES[month - 1] + ' ' + year,
                    consumption: finiteOrNull(m.consumption_kwh),
                    consumptionIncomplete: m.unknown_days?.consumption_kwh > 0,
                    solar: finiteOrNull(m.solar_kwh),
                    solarIncomplete: m.unknown_days?.solar_kwh > 0,
                    gridImport: finiteOrNull(m.grid_import_kwh),
                    gridImportIncomplete: m.unknown_days?.grid_import_kwh > 0,
                    cost: costShown.amount,
                    costIncomplete: costShown.incomplete,
                    daysWithoutPrice: Array.isArray(m.days_without_price) ? m.days_without_price : [],
                    daysDayMean: Number(m.days_day_mean) > 0 ? Number(m.days_day_mean) : 0,
                    avgPrice: avgNumber == null ? null : avgNumber.toFixed(1),
                    unpricedImport: finiteMoney(m.unpriced_import_kwh),
                    saved: savedShown.amount,
                    savedIncomplete: savedShown.incomplete,
                    priceMode,
                    canEditPrice: m.price_mode === 'legacy_fixed',
                    isDynamic,
                    isCurrent: m.month === nowKey,
                    importSplit: m.import_split || null,
                };
            });

            monthlyData.value = rows;
        }

        async function loadData() {
            const generation = SFMLApi.generation;
            const active = () => !disposed && generation === SFMLApi.generation;
            const stale = data => data && SFMLApi.isCurrent && !SFMLApi.isCurrent(data, generation);
            const failed = data => !data || data.success === false || data.error;

            async function publishBill(bill) {
                let months = bill;
                // Older servers sent the monthly table separately. An explicit
                // empty list or unavailable section is authoritative.
                if (!failed(bill) && !Object.prototype.hasOwnProperty.call(bill, 'monthly_energy')) {
                    try {
                        months = await SFMLApi.fetch('/api/sfml_stats/summary', { forceRefresh: true });
                    } catch (error) {
                        if (error?.name === 'AbortError') throw error;
                        months = null;
                    }
                }
                if (!active()) return;
                if (stale(bill) || stale(months)) {
                    throw Object.assign(new Error('Superseded billing'), { name: 'AbortError' });
                }
                syncTimeContext(bill);
                if (months !== bill) syncTimeContext(months);
                if (failed(bill) || bill.data_available === false) {
                    billingError.value = t('energy.billingUnavailable');
                    blocks.bill = 'error';
                } else {
                    billing.value = bill;
                    blocks.bill = 'ready';
                }
                blocks.months = 'error';
                if (Array.isArray(months?.monthly_energy)) {
                    try {
                        updateMonths(months.monthly_energy);
                        blocks.months = 'ready';
                    } catch {
                        monthlyData.value = [];
                    }
                }
            }

            async function loadBlock(name, endpoint, target, render, retry = true) {
                try {
                    const data = await SFMLApi.fetch(endpoint, { forceRefresh: true });
                    if (!active()) return;
                    if (name === 'bill') return await publishBill(data);
                    if (failed(data)) throw new Error('Unavailable section');
                    syncTimeContext(data);
                    target.value = data;
                    if (name === 'amort') syncAmortizationForm(data.settings);
                    blocks[name] = 'ready';
                    await nextTick();
                    function draw(attempts) {
                        if (!active() || attempts <= 0) return;
                        try {
                            if (!render(target.value)) setTimeout(() => draw(attempts - 1), 200);
                        } catch {
                            blocks[name] = 'error';
                        }
                    }
                    draw(10);
                } catch (error) {
                    if (!active()) return;
                    if (error?.name === 'AbortError' && retry) {
                        return loadBlock(name, endpoint, target, render, false);
                    }
                    blocks[name] = 'error';
                    if (name === 'bill') {
                        billingError.value = t('energy.billingUnavailable');
                        blocks.months = 'error';
                    }
                }
            }

            await Promise.allSettled([
                loadBlock('bill', '/api/sfml_stats/billing'),
                loadBlock('prices', '/api/sfml_stats/gpm_prices', priceData, renderPriceChart),
                loadBlock('sources', '/api/sfml_stats/power_sources_history?hours=24', sourcesData, renderSourcesChart),
                loadBlock('amort', '/api/sfml_stats/amortization', amortization, renderAmortizationChart),
                loadBlock('atlas', '/api/sfml_stats/consumer_atlas', consumerAtlas, renderConsumerAtlasChart),
            ]);
        }

        function renderPriceChart(prices) {
            const el = document.querySelector('.price-chart-target');
            if (!el || el.offsetWidth === 0 || !prices) return false;
            if (!priceChart) priceChart = echarts.init(el);

            const allHours = prices.price_hours || [];
            if (allHours.length === 0) {
                priceChart.setOption({ backgroundColor: 'transparent', graphic: { type: 'text', left: 'center', top: 'middle', style: { text: t('energy.noPriceData'), fill: '#6e7681', fontSize: 14 } } }, true);
                return true;
            }

            // 24h x-axis (0:00 - 23:00), both lines overlaid
            const labels = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0') + ':00');
            const todayMap = {};
            const tomorrowMap = {};
            allHours.forEach(h => {
                const price = finiteOrNull(h.total_price);
                if (h.is_tomorrow) tomorrowMap[h.hour] = price;
                else todayMap[h.hour] = price;
            });

            const todayData = labels.map((_, i) => todayMap[i] != null ? todayMap[i] : null);
            const tomorrowData = labels.map((_, i) => tomorrowMap[i] != null ? tomorrowMap[i] : null);

            const nowHour = haCurrentHour();

            priceChart.setOption({
                backgroundColor: 'transparent',
                tooltip: {
                    trigger: 'axis', confine: true,
                    backgroundColor: getThemeColor('--bg-card', 'rgba(10,14,20,0.95)'),
                    borderColor: getThemeColor('--border-default', window.sfmlThemeColor?.("--text-primary", 0.1) || "rgba(245, 238, 227, 0.1)"),
                    textStyle: { color: getThemeColor('--text-primary', '#f0f6fc'), fontFamily: 'var(--font-mono)', fontSize: 12 },
                    formatter: function(params) {
                        let html = '<b>' + params[0].axisValue + '</b>';
                        params.forEach(function(p) {
                            if (p.value != null) {
                                html += '<br/><span style="color:' + p.color + '">● ' + p.seriesName + ': <b>' + window.SFMLI18n.formatNumber(p.value, 2) + ' ct</b></span>';
                            }
                        });
                        return html;
                    },
                },
                legend: {
                    data: [
                        { name: t('common.today'), icon: 'circle', itemStyle: { color: (window.sfmlThemeColor?.("--chart-series-conservative") || "#f472b6") } },
                        { name: t('common.tomorrow'), icon: 'circle', itemStyle: { color: (window.sfmlThemeColor?.("--accent") || "#22d3ee") } },
                    ],
                    bottom: 0,
                    textStyle: { color: getThemeColor('--text-secondary', '#8b949e'), fontSize: 12 },
                },
                grid: { left: 55, right: 20, top: 15, bottom: 40 },
                xAxis: {
                    type: 'category',
                    data: labels,
                    boundaryGap: false,
                    axisLine: { lineStyle: { color: getThemeColor('--border-default', window.sfmlThemeColor?.("--text-primary", 0.15) || "rgba(245, 238, 227, 0.15)") } },
                    axisLabel: { color: getThemeColor('--text-muted', '#6e7681'), fontSize: 12, interval: 3 },
                    axisTick: { show: false },
                },
                yAxis: {
                    type: 'value',
                    splitLine: { lineStyle: { color: getThemeColor('--border-default', window.sfmlThemeColor?.("--text-primary", 0.06) || "rgba(245, 238, 227, 0.06)") } },
                    axisLabel: { color: getThemeColor('--text-muted', '#6e7681'), fontSize: 12, formatter: '{value} ct' },
                },
                series: [
                    {
                        name: t('common.today'),
                        type: 'line',
                        smooth: 0.3,
                        symbol: 'circle',
                        symbolSize: function(value, params) { return params.dataIndex === nowHour ? 10 : 5; },
                        lineStyle: { color: (window.sfmlThemeColor?.("--chart-series-conservative") || "#f472b6"), width: 2.5 },
                        itemStyle: { color: (window.sfmlThemeColor?.("--chart-series-conservative") || "#f472b6"), borderColor: getThemeColor('--bg-app', '#0a0e14'), borderWidth: 1 },
                        data: todayData,
                    },
                    {
                        name: t('common.tomorrow'),
                        type: 'line',
                        smooth: 0.3,
                        symbol: 'circle',
                        symbolSize: 5,
                        lineStyle: { color: (window.sfmlThemeColor?.("--accent") || "#22d3ee"), width: 2.5 },
                        itemStyle: { color: (window.sfmlThemeColor?.("--accent") || "#22d3ee"), borderColor: getThemeColor('--bg-app', '#0a0e14'), borderWidth: 1 },
                        data: tomorrowData,
                    },
                ],
                animationDuration: 800,
            }, true);
            return true;
        }

        function renderSourcesChart(sources) {
            const el = document.querySelector('.sources-chart-target');
            if (!el || el.offsetWidth === 0 || !sources?.data) return false;
            if (!sourcesChart) sourcesChart = echarts.init(el);

            const data = sources.data;
            if (!data.length) return true;
            const times = data.map(d => {
                if (typeof d.hour_key === 'string' && d.hour_key.length >= 16) {
                    return d.hour_key.slice(11, 16);
                }
                return formatHaTime(d.local_timestamp || d.timestamp || d.time);
            });

            sourcesChart.setOption({
                backgroundColor: 'transparent',
                tooltip: { trigger: 'axis', confine: true, backgroundColor: getThemeColor('--bg-card', 'rgba(10,14,20,0.95)'), borderColor: getThemeColor('--border-default', window.sfmlThemeColor?.("--text-primary", 0.1) || "rgba(245, 238, 227, 0.1)"), textStyle: { color: getThemeColor('--text-primary', '#f0f6fc'), fontSize: 12 } },
                legend: { bottom: 0, textStyle: { color: getThemeColor('--text-secondary', '#8b949e'), fontSize: 12 } },
                grid: { left: 50, right: 20, top: 10, bottom: 45 },
                xAxis: { type: 'category', data: times, axisLabel: { color: getThemeColor('--text-muted', '#6e7681'), fontSize: 12, hideOverlap: true }, axisLine: { lineStyle: { color: getThemeColor('--border-default', window.sfmlThemeColor?.("--text-primary", 0.1) || "rgba(245, 238, 227, 0.1)") } } },
                yAxis: { type: 'value', name: 'W', nameTextStyle: { color: getThemeColor('--text-secondary', '#6e7681') }, splitLine: { lineStyle: { color: getThemeColor('--border-default', window.sfmlThemeColor?.("--text-primary", 0.05) || "rgba(245, 238, 227, 0.05)") } }, axisLabel: { color: getThemeColor('--text-muted', '#6e7681') } },
                series: [
                    { name: t('flow.stat.solarToHouse'), type: 'line', stack: 'pos', areaStyle: { color: (window.sfmlThemeColor?.("--solar", 0.3) || 'rgba(251,191,36,0.3)') }, lineStyle: { color: (window.sfmlThemeColor?.("--solar") || "#fbbf24"), width: 1.5 }, itemStyle: { color: (window.sfmlThemeColor?.("--solar") || "#fbbf24") }, symbol: 'none', smooth: true, data: data.map(d => d.solar_to_house ?? 0) },
                    { name: t('flow.stat.batteryToHouse'), type: 'line', stack: 'pos', areaStyle: { color: (window.sfmlThemeColor?.("--success", 0.2) || 'rgba(34,197,94,0.2)') }, lineStyle: { color: (window.sfmlThemeColor?.("--success") || "#22c55e"), width: 1.5 }, itemStyle: { color: (window.sfmlThemeColor?.("--success") || "#22c55e") }, symbol: 'none', smooth: true, data: data.map(d => d.battery_to_house ?? 0) },
                    { name: t('flow.stat.gridToHouse'), type: 'line', stack: 'pos', areaStyle: { color: (window.sfmlThemeColor?.("--chart-series-ai", 0.2) || 'rgba(139,92,246,0.2)') }, lineStyle: { color: (window.sfmlThemeColor?.("--chart-series-ai") || "#a855f7"), width: 1.5 }, itemStyle: { color: (window.sfmlThemeColor?.("--chart-series-ai") || "#a855f7") }, symbol: 'none', smooth: true, data: data.map(d => d.grid_to_house === null ? null : d.grid_to_house ?? 0) },
                    { name: t('flow.node.houseConsumption'), type: 'line', lineStyle: { color: getThemeColor('--text-primary', '#f0f6fc'), width: 2, type: 'dashed' }, itemStyle: { color: getThemeColor('--text-primary', '#f0f6fc') }, symbol: 'none', smooth: true, data: data.map(d => d.home_consumption ?? 0) },
                ],
                animationDuration: 1000,
            }, true);
            return true;
        }

        function renderConsumerAtlasChart(data) {
            const el = document.querySelector('.consumer-atlas-chart-target');
            if (!el || el.offsetWidth === 0 || !data) return false;
            if (!consumerAtlasChart) consumerAtlasChart = echarts.init(el);

            const consumers = data.consumers || [];
            const children = consumers
                .filter(consumer => (consumer.period_kwh || 0) > 0 || (consumer.last_power_w || 0) > 0)
                .map(consumer => ({
                    name: consumer.name,
                    value: Math.max(consumer.period_kwh || 0, 0.01),
                    itemStyle: { color: consumer.color || (window.sfmlThemeColor?.("--accent") || "#06b6d4") },
                    consumer,
                }));
            const unknown = Number(data.summary?.unknown_kwh || 0);
            if (unknown > 0.05) {
                children.push({
                    name: t('energy.consumerAtlas.unknown'),
                    value: unknown,
                    itemStyle: { color: '#64748b' },
                    consumer: { period_kwh: unknown, last_power_w: 0, share_percent: 0 },
                });
            }

            if (!children.length) {
                consumerAtlasChart.setOption({
                    backgroundColor: 'transparent',
                    graphic: {
                        type: 'text',
                        left: 'center',
                        top: 'middle',
                        style: { text: t('energy.consumerAtlas.noData'), fill: '#6e7681', fontSize: 14 },
                    },
                }, true);
                return true;
            }

            consumerAtlasChart.setOption({
                backgroundColor: 'transparent',
                tooltip: {
                    backgroundColor: 'rgba(10,14,20,0.98)',
                    borderColor: (window.sfmlThemeColor?.("--accent", 0.45) || 'rgba(6,182,212,0.45)'),
                    borderWidth: 1,
                    textStyle: { color: '#f0f6fc', fontSize: 12 },
                    extraCssText: 'box-shadow: 0 12px 32px rgba(0,0,0,0.45); border-radius: 8px; backdrop-filter: blur(8px);',
                    formatter: function(info) {
                        const consumer = info.data.consumer || {};
                        return `<strong>${info.name}</strong><br>${fmt(consumer.period_kwh)} kWh<br>${formatPower(consumer.last_power_w)}`;
                    },
                },
                series: [{
                    type: 'treemap',
                    roam: false,
                    nodeClick: false,
                    breadcrumb: { show: false },
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    visibleMin: 0,
                    label: {
                        show: true,
                        color: '#ffffff',
                        fontWeight: 700,
                        formatter: function(info) {
                            const kwh = Number(info.data.consumer?.period_kwh || info.value || 0);
                            return `${info.name}\n${window.SFMLI18n.formatNumber(kwh, 1)} kWh`;
                        },
                    },
                    upperLabel: { show: false },
                    itemStyle: {
                        borderColor: getThemeColor('--bg-app', '#0a0e14'),
                        borderWidth: 3,
                        gapWidth: 3,
                    },
                    levels: [{
                        itemStyle: {
                            borderRadius: 8,
                            borderColor: getThemeColor('--bg-app', '#0a0e14'),
                            gapWidth: 3,
                        },
                    }],
                    data: children,
                }],
                animationDuration: 900,
            }, true);
            return true;
        }

        function renderAmortizationChart(data) {
            const el = document.querySelector('.amortization-chart-target');
            if (!el || el.offsetWidth === 0 || !data) return false;
            if (!amortizationChart) amortizationChart = echarts.init(el);

            const history = data.series || [];
            const projection = data.projection || [];
            const points = history.concat(projection);
            if (!points.length) {
                amortizationChart.setOption({
                    backgroundColor: 'transparent',
                    graphic: {
                        type: 'text',
                        left: 'center',
                        top: 'middle',
                        style: { text: t('energy.amortization.noHistory'), fill: '#6e7681', fontSize: 14 },
                    },
                }, true);
                return true;
            }

            const historyLabels = history.map(row => row.month);
            const projectionLabels = projection.map(row => row.month === historyLabels[historyLabels.length - 1]
                && row.period_start && row.period_end ? formatAmortizationPeriod(row) : row.month);
            const labels = historyLabels.concat(projectionLabels);
            const historyPalette = { solid: (window.sfmlThemeColor?.("--success") || "#22c55e"), faded: (window.sfmlThemeColor?.("--success", 0.55) || "#86efac") };
            const forecastPalette = { solid: (window.sfmlThemeColor?.("--accent") || "#06b6d4"), faded: (window.sfmlThemeColor?.("--accent", 0.55) || "#67e8f9") };
            const historyValues = history.map((row) => amortizationLinePoint(row, historyPalette));
            const lastHistory = historyValues[historyValues.length - 1];
            const projectionValues = history.length
                ? Array(history.length - 1).fill(null).concat([lastHistory], projection.map((row) => amortizationLinePoint(row, forecastPalette)))
                : projection.map((row) => amortizationLinePoint(row, forecastPalette));

            amortizationChart.setOption({
                backgroundColor: 'transparent',
                tooltip: {
                    trigger: 'axis', confine: true,
                    enterable: true,
                    confine: true,
                    backgroundColor: getThemeColor('--bg-card', 'rgba(10,14,20,0.95)'),
                    borderColor: getThemeColor('--border-default', window.sfmlThemeColor?.("--text-primary", 0.1) || "rgba(245, 238, 227, 0.1)"),
                    textStyle: { color: getThemeColor('--text-primary', '#f0f6fc'), fontSize: 12 },
                    formatter: function(params) {
                        let html = '<b>' + params[0].axisValue + '</b>';
                        const index = params[0].dataIndex;
                        const row = points[index];
                        params.forEach(function(p) {
                            const amount = typeof p.data === "object" && p.data != null && p.data.value != null
                                ? p.data.value
                                : p.value;
                            if (amount != null) {
                                html += '<br/><span style="color:' + p.color + '">● ' + p.seriesName + ': <b>' + formatEuro(amount) + ' €</b></span>';
                            }
                        });
                        if (row?.cumulative_quality === 'estimated' || (index >= history.length && row?.complete === false)) {
                            html += '<br/>' + t('energy.amortization.quality.estimated');
                        }
                        if (row && finiteOrNull(row.cumulative_eur) == null) {
                            html += '<br/>' + t("gpm.billIncomplete");
                            chartMoneyGapTooltipLines(row).forEach(function(line) {
                                html += "<br/>" + line;
                            });
                        } else if (row && finiteOrNull(row.days_day_mean) > 0) {
                            html += "<br/>" + t("gpm.chartDayMeanDays", { days: window.SFMLI18n.formatNumber(row.days_day_mean, 0) });
                        }
                        return html;
                    },
                },
                legend: {
                    bottom: 0,
                    textStyle: { color: getThemeColor('--text-secondary', '#8b949e'), fontSize: 12 },
                },
                grid: { left: 4, right: 16, top: 16, bottom: 32, containLabel: true },
                xAxis: {
                    type: 'category',
                    data: labels,
                    boundaryGap: false,
                    axisLabel: {
                        color: getThemeColor('--text-muted', '#6e7681'),
                        fontSize: 12,
                        interval: Math.max(0, Math.floor(labels.length / 8)),
                        formatter: (label, index) => index === history.length && history.length > 0
                            && points[index].month === history[index - 1].month ? '' : label,
                    },
                    axisLine: { lineStyle: { color: getThemeColor('--border-default', window.sfmlThemeColor?.("--text-primary", 0.15) || "rgba(245, 238, 227, 0.15)") } },
                    axisTick: { show: false },
                },
                yAxis: {
                    type: 'value',
                    splitLine: { lineStyle: { color: getThemeColor('--border-default', window.sfmlThemeColor?.("--text-primary", 0.06) || "rgba(245, 238, 227, 0.06)") } },
                    axisLabel: { color: getThemeColor('--text-muted', '#6e7681'), fontSize: 12, formatter: value => formatEuro(value) + ' €' },
                },
                series: [
                    {
                        name: t('energy.amortization.history'),
                        type: 'line',
                        smooth: 0.25,
                        symbol: 'circle',
                        symbolSize: 5,
                        lineStyle: { color: (window.sfmlThemeColor?.("--success") || "#22c55e"), width: 2.5 },
                        itemStyle: { color: (window.sfmlThemeColor?.("--success") || "#22c55e") },
                        areaStyle: { color: (window.sfmlThemeColor?.("--success", 0.12) || 'rgba(34,197,94,0.12)') },
                        markLine: { silent: true, symbol: 'none', lineStyle: { color: window.sfmlThemeColor?.("--text-primary", 0.25) || "rgba(245, 238, 227, 0.25)", type: 'dashed' }, data: [{ yAxis: 0 }] },
                        data: historyValues,
                    },
                    {
                        name: t('energy.amortization.forecast'),
                        type: 'line',
                        smooth: 0.25,
                        symbol: 'none',
                        lineStyle: { color: (window.sfmlThemeColor?.("--accent") || "#06b6d4"), width: 2, type: 'dashed' },
                        itemStyle: { color: (window.sfmlThemeColor?.("--accent") || "#06b6d4") },
                        data: projectionValues,
                    },
                ].slice(0, projection.length ? 2 : 1),
                animationDuration: 900,
            }, true);
            return true;
        }

        async function openPriceModal() {
            if (typeof window !== "undefined") {
                window.location.hash = "gpm";
            }
        }

        async function openConsumerModal(type) {
            consumerModal.value = type;
            try {
                const detail = await SFMLApi.fetch('/api/sfml_stats/consumers/detail', { forceRefresh: true });
                if (detail) consumerDetail.value = detail;
            } catch (e) {
                console.error('[Energy] Consumer detail error:', e);
            }
        }

        function handleResize() { priceChart?.resize(); sourcesChart?.resize(); amortizationChart?.resize(); consumerAtlasChart?.resize(); }

        watch(() => props.config?.theme, () => {
            if (priceChart) { priceChart.dispose(); priceChart = null; }
            if (sourcesChart) { sourcesChart.dispose(); sourcesChart = null; }
            if (amortizationChart) { amortizationChart.dispose(); amortizationChart = null; }
            if (consumerAtlasChart) { consumerAtlasChart.dispose(); consumerAtlasChart = null; }
            nextTick(() => {
                if (priceData.value) renderPriceChart(priceData.value);
                if (sourcesData.value) renderSourcesChart(sourcesData.value);
                if (amortization.value) renderAmortizationChart(amortization.value);
                if (consumerAtlas.value) renderConsumerAtlasChart(consumerAtlas.value);
            });
        });

        onMounted(async () => {
            window.addEventListener('resize', handleResize);
            await loadData();
        });

        onUnmounted(() => {
            disposed = true;
            window.removeEventListener('resize', handleResize);
            priceChart?.dispose(); priceChart = null;
            sourcesChart?.dispose(); sourcesChart = null;
            amortizationChart?.dispose(); amortizationChart = null;
            consumerAtlasChart?.dispose(); consumerAtlasChart = null;
        });

        return {
            blocks, billingDates, dayCoverage, incomplete, monthKwh, dataNotes, rangeShare, ringValue, autarkyInfo, showDataNotes, openDataNote,
            billing, billingError, priceData, priceRanges, monthlyData, monthlyTotals, fmt, flowKwh, flowUnknown, storageKwh, storage, cardMoney, autarkyText, billAutarky,
            amortization, amortizationError, amortizationEdit, amortizationSaving, amortizationForm,
            amortizationProgress, amortizationProgressText, amortizationChipPct, amortizationHistoryNote, amortizationProjectionNote, amortizationMonths, formatBreakEvenPoint, formatAmortizationPeriod, amortizationDegradation, amortizationRingStyle, amortizationBreakEven,
            billingOriginChips,
            toggleAmortizationEdit, saveAmortizationSettings, formatScenarioBreakEven,
            consumerAtlas, consumerAtlasError, consumerAtlasNotice, consumerAtlasSaving,
            consumerAtlasForm,
            consumerAtlasConsumers, consumerAtlasTopName, saveConsumerAtlasEntry,
            deleteConsumerAtlasEntry, formatPower,
            formatEuro, formatDayRangesForHint, moneyAmount, moneyIncomplete, openPriceModal,
            avgDaily, savedKwh,
            breakdownPct, balanceUnknownKwh, visibleConsumers,
            consumerModal, consumerDetail, openConsumerModal,
        };
    },
};

// Style injection
(function injectEnergyStyles() {
    if (document.getElementById('energy-page-styles')) return;
    const style = document.createElement('style');
    style.id = 'energy-page-styles';
    style.textContent = `
        /* Energy Balance Grid */
        .eb-block-title {
            font-size: 0.9rem;
            font-weight: 600;
            color: var(--accent);
            margin-bottom: var(--space-sm);
            display: flex;
            align-items: center;
            gap: 8px;
        }

        .eb-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
            gap: var(--space-sm);
        }

        .eb-item {
            background: var(--bg-card);
            border: 1px solid var(--border-default);
            border-radius: var(--radius-md);
            padding: var(--space-md);
            text-align: center;
            transition: all var(--transition-normal);
        }

        .eb-item:hover {
            background: var(--bg-card-hover);
            border-color: var(--border-hover);
            transform: translateY(-1px);
        }

        .eb-icon { font-size: 1.2rem; margin-bottom: 4px; }
        .eb-value { font-size: 1.4rem; font-weight: 700; font-family: var(--font-mono); }
        .eb-label { font-size: 0.75rem; color: var(--text-secondary); margin-top: 2px; }
        .eb-sub { font-size: 0.75rem; color: var(--text-muted); margin-top: 2px; }

        .household-detail { font-size: 0.7rem; }

        .energy-autarky { display: grid; justify-items: center; align-content: center; gap: 4px; }
        .energy-autarky-ring { display: grid; place-items: center; width: min(100%, 116px); }
        .energy-autarky-ring > * { grid-area: 1 / 1; }
        .energy-autarky-ring svg { width: 100%; transform: rotate(-90deg); fill: none; stroke-width: 8; }
        .energy-autarky-value { font-size: var(--fs-title); color: var(--text-primary); white-space: nowrap; }
        .energy-range-note {
            display: grid;
            justify-items: center;
            gap: var(--space-xs);
            min-width: 0;
            overflow-wrap: anywhere;
            font-size: var(--fs-sm);
            color: var(--text-secondary);
        }
        .energy-data-notes { scroll-margin-top: var(--space-xl); }
        .energy-data-notes ul { display: grid; gap: 8px; padding: 0; margin: 8px 0 0; }
        .energy-data-notes li { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
        .energy-range-note a, .energy-data-notes summary { cursor: pointer; color: var(--accent); }
        .energy-data-notes a { display: inline-flex; align-items: center; min-height: 36px; }

        /* Breakdown Bar */
        .breakdown-bar {
            display: flex;
            height: 24px;
            border-radius: var(--radius-md);
            overflow: hidden;
            background: var(--border-default);
        }

        .breakdown-seg {
            display: flex;
            align-items: center;
            justify-content: center;
            overflow: hidden;
            font-size: var(--fs-label);
            font-weight: 600;
            color: var(--bg-card);
            transition: width var(--transition-normal);
        }

        .breakdown-seg.solar, .breakdown-dot.solar { background: var(--solar); }
        .breakdown-seg.battery, .breakdown-dot.battery { background: var(--battery); }
        .breakdown-seg.grid, .breakdown-dot.grid { background: var(--grid); }
        .breakdown-seg.unknown, .breakdown-dot.unknown { background: var(--text-muted); }

        .breakdown-legend {
            display: flex;
            flex-wrap: wrap;
            gap: var(--space-md);
            justify-content: center;
            margin-top: var(--space-sm);
            font-size: 0.75rem;
            color: var(--text-muted);
        }

        .breakdown-dot {
            display: inline-block;
            width: 8px;
            height: 8px;
            border-radius: 50%;
            margin-right: 4px;
        }

        /* Smart Charging Badge */
        .smart-badge {
            background: color-mix(in srgb, var(--success, rgb(34, 197, 94)) 15%, transparent);
            border: 1px solid color-mix(in srgb, var(--success, rgb(34, 197, 94)) 30%, transparent);
            color: var(--success, #22c55e);
            padding: 2px 10px;
            border-radius: 12px;
            font-size: 0.75rem;
            font-weight: 600;
        }

        /* Consumer Grid */
        .consumer-grid { display: flex; flex-direction: column; gap: var(--space-sm); }

        .consumer-row {
            display: grid;
            grid-template-columns: 30px 1fr 100px 80px 20px;
            align-items: center;
            gap: var(--space-sm);
            padding: var(--space-sm) var(--space-md);
            background: var(--bg-card);
            border: 1px solid var(--border-default);
            border-radius: var(--radius-sm);
            transition: all var(--transition-normal);
        }
        .consumer-row.clickable { cursor: pointer; }
        .consumer-row.clickable:hover {
            background: var(--bg-card-hover);
            border-color: var(--accent);
        }
        .consumer-arrow { color: var(--text-secondary); font-size: 1.2rem; }

        .consumer-icon { font-size: 1.2rem; }
        .consumer-name { font-size: 0.85rem; }
        .consumer-kwh { font-family: var(--font-mono); font-size: 0.85rem; text-align: right; color: var(--text-secondary); }
        .consumer-cost { font-family: var(--font-mono); font-size: 0.85rem; text-align: right; color: var(--danger, #ef4444); }

        .consumer-atlas-header {
            align-items: flex-start;
            gap: var(--space-md);
        }
        .consumer-atlas-subtitle {
            color: var(--text-muted);
            font-size: 0.75rem;
            margin-top: 3px;
        }
        .consumer-atlas-period {
            color: var(--text-muted);
            font-family: var(--font-mono);
            font-size: 0.75rem;
            white-space: nowrap;
        }
        .consumer-atlas-actions {
            align-items: center;
            display: flex;
            flex-wrap: wrap;
            gap: var(--space-sm);
            justify-content: flex-end;
        }
        .consumer-atlas-notice {
            align-items: center;
            background: color-mix(in srgb, var(--success, rgb(34, 197, 94)) 10%, transparent);
            border: 1px solid color-mix(in srgb, var(--success, rgb(34, 197, 94)) 25%, transparent);
            border-radius: var(--radius-sm);
            color: var(--success, #22c55e);
            display: flex;
            font-size: 0.78rem;
            gap: 8px;
            margin-bottom: var(--space-md);
            padding: 8px 10px;
        }
        .consumer-atlas-kpis {
            display: grid;
            gap: var(--space-sm);
            grid-template-columns: repeat(4, minmax(0, 1fr));
            margin: var(--space-md) 0;
        }
        .consumer-atlas-kpi {
            background: var(--bg-card);
            border: 1px solid var(--border-default);
            border-radius: var(--radius-sm);
            min-width: 0;
            padding: var(--space-sm) var(--space-md);
        }
        .consumer-atlas-kpi span {
            color: var(--text-muted);
            display: block;
            font-size: 0.75rem;
            margin-bottom: 3px;
        }
        .consumer-atlas-kpi strong {
            color: var(--text-primary);
            display: block;
            font-family: var(--font-mono);
            font-size: 1rem;
            overflow-wrap: anywhere;
        }
        .consumer-atlas-kpi.accent strong { color: var(--accent, #06b6d4); }
        .consumer-atlas-layout {
            display: grid;
            gap: var(--space-lg);
            grid-template-columns: minmax(320px, 1.25fr) minmax(280px, 0.75fr);
            align-items: stretch;
        }
        .consumer-atlas-chart-target {
            min-height: 340px;
            width: 100%;
        }
        .consumer-atlas-side {
            display: flex;
            flex-direction: column;
            gap: var(--space-md);
            min-width: 0;
        }
        .consumer-atlas-list {
            display: flex;
            flex-direction: column;
            gap: 7px;
            max-height: 220px;
            overflow-y: auto;
            padding-right: 2px;
        }
        .consumer-atlas-row {
            align-items: center;
            background: var(--bg-card);
            border: 1px solid var(--border-default);
            border-radius: var(--radius-sm);
            display: grid;
            gap: 8px;
            grid-template-columns: 10px minmax(0, 1fr) auto auto 24px;
            padding: 8px 9px;
        }
        .consumer-atlas-color {
            border-radius: 999px;
            height: 28px;
            width: 6px;
        }
        .consumer-atlas-name {
            color: var(--text-primary);
            font-size: 0.8rem;
            min-width: 0;
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
        }
        .consumer-atlas-value,
        .consumer-atlas-live {
            color: var(--text-secondary);
            font-family: var(--font-mono);
            font-size: 0.75rem;
            white-space: nowrap;
        }
        .consumer-atlas-live { color: var(--success, #22c55e); }
        .consumer-atlas-delete {
            background: transparent;
            border: 0;
            color: var(--text-muted);
            cursor: pointer;
            font-size: 1.1rem;
            line-height: 1;
            padding: 2px;
        }
        .consumer-atlas-delete:hover { color: var(--danger, #ef4444); }
        .consumer-atlas-empty {
            border: 1px dashed var(--border-default);
            border-radius: var(--radius-sm);
            color: var(--text-muted);
            font-size: 0.78rem;
            padding: var(--space-md);
            text-align: center;
        }
        .consumer-atlas-form {
            display: grid;
            gap: 8px;
            grid-template-columns: 1fr 1fr;
        }
        .consumer-atlas-form input,
        .consumer-atlas-form select {
            background: var(--bg-card);
            border: 1px solid var(--border-default);
            border-radius: var(--radius-sm);
            color: var(--text-primary);
            min-width: 0;
            padding: 8px 10px;
        }
        .consumer-atlas-form input[type="color"] {
            min-height: 36px;
            padding: 4px;
        }
        .consumer-atlas-save {
            border-radius: var(--radius-sm);
            cursor: pointer;
            font-weight: 700;
            min-height: 36px;
        }

        .price-edit-btn {
            background: color-mix(in srgb, var(--accent, rgb(0, 212, 255)) 12%, transparent);
            border: 1px solid color-mix(in srgb, var(--accent, rgb(0, 212, 255)) 35%, transparent);
            border-radius: var(--radius-sm);
            color: var(--accent);
            cursor: pointer;
            font-size: 0.75rem;
            font-weight: 600;
            padding: 5px 9px;
            white-space: nowrap;
        }
        .price-edit-btn:hover {
            background: color-mix(in srgb, var(--accent, rgb(0, 212, 255)) 20%, transparent);
            border-color: var(--accent);
        }
        .price-edit-btn-mobile { display: none; }
        .month-cell-content {
            align-items: center;
            display: flex;
            gap: var(--space-sm);
            justify-content: space-between;
        }

        /* Consumer Detail Modal */
        .modal-overlay {
            position: fixed; top: 0; left: 0; right: 0; bottom: 0;
            background: rgba(0,0,0,0.6); backdrop-filter: var(--glass-blur);
            z-index: 9999; display: flex; align-items: center; justify-content: center;
        }
        .modal-content {
            background: var(--bg-card);
            backdrop-filter: var(--glass-blur);
            border: 1px solid var(--border-default);
            border-radius: var(--radius-lg); padding: var(--space-xl);
            max-width: 600px; width: 90%; max-height: 85vh; overflow-y: auto;
            box-shadow: var(--glass-shadow);
            color: var(--text-primary);
        }
        .modal-close {
            float: right; background: none; border: none; color: var(--text-secondary);
            font-size: 1.5rem; cursor: pointer; padding: 0; line-height: 1;
        }
        .modal-close:hover { color: var(--danger, #ef4444); }

        .price-modal { max-width: 520px; }
        .price-current {
            color: var(--text-secondary);
            font-size: 0.9rem;
            margin: 0 0 var(--space-lg);
        }
        .price-current strong {
            color: var(--text-primary);
            font-family: var(--font-mono);
        }
        .price-input-label {
            color: var(--text-secondary);
            display: block;
            font-size: 0.78rem;
            margin-bottom: 6px;
        }
        .price-input-row {
            align-items: center;
            background: var(--bg-card);
            border: 1px solid var(--border-default);
            border-radius: var(--radius-sm);
            display: flex;
            gap: 8px;
            padding: 8px 10px;
        }
        .price-input-row input {
            background: transparent;
            border: 0;
            color: var(--text-primary);
            flex: 1;
            font-family: var(--font-mono);
            font-size: 1rem;
            min-width: 0;
            outline: none;
        }
        .price-input-row span {
            color: var(--text-secondary);
            font-size: 0.82rem;
            white-space: nowrap;
        }
        .price-error {
            color: var(--danger, #ef4444);
            font-size: 0.78rem;
            margin-top: 8px;
        }
        .price-preview-grid {
            display: grid;
            gap: var(--space-sm);
            grid-template-columns: repeat(2, minmax(0, 1fr));
            margin-top: var(--space-lg);
        }
        .price-preview-item {
            background: var(--bg-card);
            border: 1px solid var(--border-default);
            border-radius: var(--radius-sm);
            display: flex;
            flex-direction: column;
            gap: 4px;
            padding: var(--space-md);
        }
        .price-preview-item span {
            color: var(--text-secondary);
            font-size: 0.75rem;
        }
        .price-preview-item strong {
            color: var(--text-primary);
            font-family: var(--font-mono);
            font-size: 1rem;
        }
        .price-modal-actions {
            display: flex;
            flex-wrap: wrap;
            gap: var(--space-sm);
            justify-content: flex-end;
            margin-top: var(--space-lg);
        }
        .price-modal-actions button {
            border-radius: var(--radius-sm);
            cursor: pointer;
            font-weight: 600;
            padding: 8px 12px;
        }
        .price-modal-actions button:disabled {
            cursor: not-allowed;
            opacity: 0.45;
        }
        .price-primary-btn {
            background: var(--accent);
            border: 1px solid var(--accent);
            color: #001018;
        }
        .price-secondary-btn,
        .price-cancel-btn {
            background: var(--bg-card);
            border: 1px solid var(--border-default);
            color: var(--text-primary);
        }

        .cd-grid { display: flex; flex-wrap: wrap; gap: var(--space-sm); margin-bottom: var(--space-lg); }
        .cd-badge {
            display: flex; flex-direction: column; gap: 2px;
            padding: 6px 12px; border-radius: var(--radius-sm);
            background: var(--bg-card); border: 1px solid var(--border-default);
        }
        .cd-label { font-size: 0.75rem; color: var(--text-secondary); text-transform: uppercase; letter-spacing: 0.5px; }
        .cd-value { font-family: var(--font-mono); font-size: 0.85rem; font-weight: 600; color: var(--accent); }

        .cd-stats { display: grid; grid-template-columns: repeat(auto-fill, minmax(120px, 1fr)); gap: var(--space-md); }
        .cd-stat {
            display: flex; flex-direction: column; align-items: center; gap: 4px;
            padding: var(--space-md); border-radius: var(--radius-sm);
            background: var(--bg-card); border: 1px solid var(--border-default);
            transition: all var(--transition-normal);
        }
        .cd-stat:hover {
            background: var(--bg-card-hover);
            border-color: var(--border-hover);
            transform: translateY(-2px);
        }
        .cd-stat-icon { font-size: 1.3rem; }
        .cd-stat-value { font-family: var(--font-mono); font-size: 1.1rem; font-weight: 700; color: var(--text-primary); }
        .cd-stat-label { font-size: 0.75rem; color: var(--text-secondary); text-align: center; }

        .amortization-subtitle {
            color: var(--text-muted);
            font-size: 0.75rem;
            margin-top: 3px;
        }
        .amortization-layout {
            display: grid;
            grid-template-columns: minmax(260px, 0.9fr) minmax(320px, 1.4fr);
            gap: var(--space-lg);
            align-items: stretch;
        }
        .amortization-summary {
            display: grid;
            grid-template-columns: 132px minmax(0, 1fr);
            gap: var(--space-md);
            align-items: center;
            align-content: center;
        }
        .amortization-ring {
            align-items: center;
            border-radius: 50%;
            display: flex;
            height: 132px;
            justify-content: center;
            width: 132px;
        }
        .amortization-ring-inner {
            align-items: center;
            background: var(--bg-card);
            border: 1px solid var(--border-default);
            border-radius: 50%;
            display: flex;
            flex-direction: column;
            height: 104px;
            justify-content: center;
            width: 104px;
        }
        .amortization-ring-inner strong {
            color: var(--success, #22c55e);
            font-family: var(--font-mono);
            font-size: 1.45rem;
        }
        .amortization-ring-inner span {
            color: var(--text-muted);
            font-size: 0.75rem;
            text-transform: uppercase;
        }
        .amortization-details {
            display: contents;
        }
        .amortization-details .origin-chip-row {
            margin-bottom: 0;
            min-width: 0;
        }
        .amortization-kpis {
            display: grid;
            gap: var(--space-sm);
            grid-column: 1 / -1;
            grid-template-columns: repeat(2, minmax(0, 1fr));
        }
        .amortization-kpi {
            background: var(--bg-card);
            border: 1px solid var(--border-default);
            border-radius: var(--radius-sm);
            min-width: 0;
            padding: var(--space-sm) var(--space-md);
        }
        .amortization-kpi span {
            color: var(--text-muted);
            display: block;
            font-size: 0.75rem;
            margin-bottom: 3px;
        }
        .amortization-kpi strong {
            color: var(--text-primary);
            display: block;
            font-family: var(--font-mono);
            font-size: 1rem;
            overflow-wrap: break-word;
        }
        .amortization-kpi small {
            color: var(--text-muted);
            display: block;
            font-size: 0.75rem;
            margin-top: 2px;
        }
        .amortization-kpi.accent strong { color: var(--accent, #06b6d4); }
        .amortization-chart-wrap {
            min-height: 260px;
            min-width: 0;
        }
        .amortization-chart-target {
            height: 270px;
            width: 100%;
        }
        .amortization-scenarios {
            display: grid;
            gap: var(--space-sm);
            grid-template-columns: repeat(3, minmax(0, 1fr));
            margin-top: var(--space-md);
        }
        .amortization-scenario {
            align-items: center;
            background: color-mix(in srgb, var(--text-primary) 3.5%, transparent);
            border: 1px solid var(--border-default);
            border-radius: var(--radius-sm);
            display: flex;
            justify-content: space-between;
            gap: var(--space-sm);
            padding: 8px 10px;
        }
        .amortization-scenario span {
            color: var(--text-secondary);
            font-size: 0.75rem;
        }
        .amortization-scenario strong {
            color: var(--text-primary);
            font-family: var(--font-mono);
            font-size: 0.88rem;
        }
        .amortization-months {
            margin-top: var(--space-md);
        }
        .amortization-months summary {
            cursor: pointer;
            font-weight: 600;
            padding-block: var(--space-sm);
        }
        .amortization-months small {
            display: block;
            color: var(--text-muted);
            font-weight: normal;
            white-space: normal;
        }
        .amortization-months .amortization-month-amount {
            text-align: right;
            font-variant-numeric: tabular-nums;
        }
        .amortization-empty {
            color: var(--text-muted);
            font-size: 0.78rem;
            margin-top: var(--space-md);
        }
        .amortization-form {
            border-top: 1px solid var(--border-default);
            display: grid;
            gap: var(--space-sm);
            grid-template-columns: repeat(3, minmax(0, 1fr));
            margin-top: var(--space-lg);
            padding-block: var(--space-lg);
        }
        .amortization-feed-in { grid-column: 1 / -1; }
        .amortization-feed-in select { width: 100%; }
        .amortization-feed-in small { color: var(--text-muted); }
        .amortization-form label {
            display: flex;
            flex-direction: column;
            gap: 5px;
            min-width: 0;
        }
        .amortization-form label span {
            color: var(--text-secondary);
            font-size: 0.75rem;
        }
        .amortization-form input {
            background: var(--bg-card);
            border: 1px solid var(--border-default);
            border-radius: var(--radius-sm);
            color: var(--text-primary);
            font-family: var(--font-mono);
            min-width: 0;
            padding: 8px 10px;
        }
        .amortization-form input:focus {
            border-color: var(--accent);
            outline: none;
        }
        .amortization-save {
            align-self: end;
            border-radius: var(--radius-sm);
            cursor: pointer;
            font-weight: 700;
            min-height: 36px;
            padding: 8px 12px;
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

        @media (max-width: 768px) {
            .eb-grid { grid-template-columns: repeat(2, 1fr); }
            .eb-value { font-size: 1.1rem; }
            .consumer-row { grid-template-columns: 30px 1fr 80px 60px 20px; }
            .consumer-atlas-kpis { grid-template-columns: repeat(2, minmax(0, 1fr)); }
            .consumer-atlas-layout { grid-template-columns: 1fr; }
            .consumer-atlas-chart-target { min-height: 300px; }
            .consumer-atlas-actions { justify-content: flex-start; }
            .consumer-atlas-form { grid-template-columns: 1fr; }
            .cd-stats { grid-template-columns: repeat(2, 1fr); }
            .price-preview-grid { grid-template-columns: 1fr; }
            .amortization-layout { grid-template-columns: 1fr; }
            .amortization-summary { grid-template-columns: 1fr; justify-items: center; }
            .amortization-kpis, .amortization-scenarios, .amortization-form { grid-template-columns: 1fr; width: 100%; }
            .price-modal-actions { justify-content: stretch; }
            .price-modal-actions button { flex: 1 1 100%; }
            .price-edit-btn-mobile { display: inline-flex; }
            .price-edit-btn-desktop { display: none; }
        }
        @media (max-width: 480px) {
            .consumer-row {
                grid-template-columns: 30px minmax(0, 1fr) auto 20px;
            }
            .consumer-name { min-width: 0; overflow-wrap: anywhere; }
            .consumer-kwh { grid-column: 2; text-align: left; }
            .consumer-cost { grid-column: 3; grid-row: 1 / span 2; }
            .consumer-arrow { grid-column: 4; grid-row: 1 / span 2; }
        }
    `;
    document.head.appendChild(style);
})();

return _EnergyPage;
})(Vue);

window.EnergyPage = EnergyPage;
