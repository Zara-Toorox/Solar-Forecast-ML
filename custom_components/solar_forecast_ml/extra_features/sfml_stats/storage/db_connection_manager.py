# ******************************************************************************
# @copyright (C) 2026 Zara-Toorox - Solar Forecast Stats x86 DB-Version part of Solar Forecast ML DB
# * This program is protected by a Proprietary Non-Commercial License.
# 1. Personal and Educational use only.
# 2. COMMERCIAL USE AND AI TRAINING ARE STRICTLY PROHIBITED.
# 3. Clear attribution to "Zara-Toorox" is required.
# * Full license terms: https://github.com/Zara-Toorox/ha-solar-forecast-ml/blob/main/LICENSE
# ******************************************************************************

"""Centralized database connection manager for SFML Stats. @zara"""
from __future__ import annotations

import asyncio
import logging
import random
import sqlite3
import sys
import time
from contextlib import asynccontextmanager, contextmanager
from dataclasses import dataclass
from datetime import datetime
from pathlib import Path
from typing import TYPE_CHECKING, AsyncIterator

import aiosqlite

from ..const import SOLAR_FORECAST_DB

if TYPE_CHECKING:
    from homeassistant.core import HomeAssistant

from ..utils.time_utils import naive_ha_local

_LOGGER = logging.getLogger(__name__)

_SLOW_WRITE_TRANSACTION_SECONDS = 2.0
_LOOP_SAMPLE_SECONDS = 0.25
# A write transaction still open after this time is reported once while it runs.
_OPEN_WRITE_WARN_SECONDS = 60.0
# Longer than busy_timeout (30 s): a transaction waiting for a foreign lock can still end.
_CLOSE_WAIT_SECONDS = 40.0

# Errors after which the connection object itself is unusable. Every other error
# (missing table or column, syntax, constraint, lock) leaves the connection intact.
_CONNECTION_ERRORS: tuple[tuple[type[Exception], tuple[str, ...]], ...] = (
    (ValueError, ("no active connection", "connection closed")),
    (sqlite3.ProgrammingError, ("closed database",)),
    (sqlite3.OperationalError, ("unable to open database file", "disk i/o error")),
)


def _connection_id(conn: object) -> str:
    return f"{id(conn):#x}"


@dataclass
class _WorkerTiming:
    wait: float = 0.0
    execution: float = 0.0
    resume: float = 0.0

    def add(self, queued: float, started: float, finished: float, resumed: float) -> None:
        self.wait += started - queued
        self.execution += finished - started
        self.resume += resumed - finished


class _WriteTiming:
    def __init__(self, conn: aiosqlite.Connection) -> None:
        self.conn = conn
        self.owner = asyncio.current_task()
        self.loop = asyncio.get_running_loop()
        self.lag_max = 0.0
        # Timer lateness can overlap worker execution and resume delays.
        self.lag_total = 0.0
        self.worker = _WorkerTiming()
        self.worker_unmeasured = 0
        self.phase_workers: dict[str, _WorkerTiming] = {}
        self.worker_timed = False
        self.phases: dict[str, float] = {}
        self.phase: str | None = None
        self.phase_since = 0.0
        self.efficiency_rows: int | None = None
        self.handle = self.loop.call_later(_LOOP_SAMPLE_SECONDS, self._tick)

    def _sample(self) -> None:
        lag = max(0.0, self.loop.time() - self.handle.when())
        self.lag_max = max(self.lag_max, lag)
        self.lag_total += lag

    def _tick(self) -> None:
        self._sample()
        self.handle = self.loop.call_later(_LOOP_SAMPLE_SECONDS, self._tick)

    def stop(self) -> None:
        # The final deadline may be overdue before the loop can dispatch it.
        self._sample()
        self.handle.cancel()

    def mark(self, label: str | None, now: float) -> None:
        if self.phase is not None:
            elapsed = now - self.phase_since
            self.phases[self.phase] = self.phases.get(self.phase, 0.0) + elapsed
        self.phase = label
        self.phase_since = now

    @contextmanager
    def measure_worker_wait(self):
        # aiosqlite funnels both connection and cursor calls through this hook.
        # Record timestamps in the worker, then aggregate only on the owning loop.
        execute = getattr(self.conn, "_execute", None)
        if execute is None:
            yield
            return
        self.worker_timed = True
        previous = vars(self.conn).get("_execute")

        async def measured(fn, *args, **kwargs):
            if asyncio.current_task() is not self.owner:
                return await execute(fn, *args, **kwargs)
            phase = self.phase
            started = 0.0
            finished = None

            def run():
                nonlocal started, finished
                started = time.monotonic()
                try:
                    return fn(*args, **kwargs)
                finally:
                    finished = time.monotonic()

            queued = time.monotonic()
            try:
                return await execute(run)
            finally:
                # Cancellation may resume the owner before the worker finishes.
                resumed = time.monotonic()
                if finished is not None and finished <= resumed:
                    self.worker.add(queued, started, finished, resumed)
                    if phase is not None:
                        if phase not in self.phase_workers:
                            self.phase_workers[phase] = _WorkerTiming()
                        self.phase_workers[phase].add(queued, started, finished, resumed)
                else:
                    self.worker_unmeasured += 1

        self.conn._execute = measured
        try:
            yield
        finally:
            if previous is None:
                del self.conn._execute
            else:
                self.conn._execute = previous

    def details(self) -> str:
        worker = self.worker
        totals = (
            f"worker_wait={worker.wait:.3f}s worker_exec={worker.execution:.3f}s"
            f" return_lag={worker.resume:.3f}s"
            if self.worker_timed
            else "worker_wait=unavailable worker_exec=unavailable return_lag=unavailable"
        )
        if self.worker_unmeasured:
            totals += f" worker_unmeasured={self.worker_unmeasured}"
        items = [f"{key}={value:.3f}s" for key, value in self.phases.items()]
        if self.efficiency_rows is not None:
            items.append(f"efficiency_rows={self.efficiency_rows}")
        phases = " phases: " + ", ".join(items) if items else ""
        breakdown = ", ".join(
            f"{name}(wait={part.wait:.3f}s,exec={part.execution:.3f}s,return={part.resume:.3f}s)"
            for name, part in self.phase_workers.items()
        )
        by_phase = f" worker_by_phase: {breakdown}" if breakdown else ""
        return f"{totals}{phases}{by_phase}"


_active_write_timings: dict[int, _WriteTiming] = {}


def mark_write_phase(
    conn: aiosqlite.Connection | None, label: str | None, *, efficiency_rows: int | None = None
) -> None:
    """Start a named phase, or end the last phase with None."""
    timing = _active_write_timings.get(id(conn))
    if timing is not None and timing.conn is conn and timing.owner is asyncio.current_task():
        timing.mark(label, time.monotonic())
        if efficiency_rows is not None:
            timing.efficiency_rows = efficiency_rows


@dataclass
class _OpenWrite:
    """A running write transaction, kept to name the holder of a long lock."""

    name: str
    task: str
    connection: str
    since: str
    after: float
    handle: asyncio.TimerHandle | None = None

    def describe(self) -> str:
        return f"{self.name}, task {self.task}, connection {self.connection}, since {self.since}"

STATS_SCHEMA_VERSION = 1

# STATS owns only these tables.  Tables from SFML and GPM deliberately do not
# appear here: they are consumed through their published database contracts.
_STATS_TABLES: dict[str, str] = {
    "stats_schema_meta": """CREATE TABLE IF NOT EXISTS stats_schema_meta (
        key TEXT PRIMARY KEY, value TEXT NOT NULL, updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)""",
    "stats_daily_energy": """CREATE TABLE IF NOT EXISTS stats_daily_energy (
        date TEXT PRIMARY KEY, solar_yield_kwh REAL DEFAULT 0, grid_import_kwh REAL DEFAULT 0,
        grid_export_kwh REAL DEFAULT 0, solar_to_house_kwh REAL DEFAULT 0,
        solar_to_battery_kwh REAL DEFAULT 0, battery_to_house_kwh REAL DEFAULT 0,
        battery_charge_solar_kwh REAL DEFAULT 0, battery_charge_grid_kwh REAL DEFAULT 0,
        grid_to_house_kwh REAL DEFAULT 0, grid_to_battery_kwh REAL DEFAULT 0,
        home_consumption_kwh REAL DEFAULT 0, smartmeter_import_kwh REAL DEFAULT 0,
        smartmeter_export_kwh REAL DEFAULT 0, consumer_heatpump_kwh REAL DEFAULT 0,
        consumer_heatingrod_kwh REAL DEFAULT 0, consumer_wallbox_kwh REAL DEFAULT 0,
        consumer_hp_pv_kwh REAL,
        inverter_ac_output_kwh REAL, battery_charge_dc_kwh REAL, battery_discharge_dc_kwh REAL,
        grid_import_extra_kwh REAL DEFAULT 0, price_ct_kwh REAL, autarkie_percent REAL,
        self_consumption_kwh REAL, peak_solar_w REAL DEFAULT 0, peak_solar_time TEXT,
        updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)""",
    "stats_hourly_billing": """CREATE TABLE IF NOT EXISTS stats_hourly_billing (
        hour_key TEXT PRIMARY KEY, date TEXT NOT NULL, hour INTEGER NOT NULL,
        grid_import_kwh REAL DEFAULT 0, grid_import_cost_ct REAL,
        grid_export_kwh REAL DEFAULT 0, feed_in_revenue_ct REAL,
        feed_in_tariff_ct REAL, price_ct_kwh REAL,
        grid_to_house_kwh REAL DEFAULT 0, grid_to_battery_kwh REAL DEFAULT 0,
        grid_to_house_cost_ct REAL, grid_to_battery_cost_ct REAL,
        solar_yield_kwh REAL DEFAULT 0, solar_to_house_kwh REAL DEFAULT 0,
        solar_to_battery_kwh REAL DEFAULT 0, battery_to_house_kwh REAL DEFAULT 0,
        home_consumption_kwh REAL DEFAULT 0, consumer_heatpump_kwh REAL DEFAULT 0,
        consumer_heatpump_cost_ct REAL, consumer_heatingrod_kwh REAL DEFAULT 0,
        consumer_heatingrod_cost_ct REAL, consumer_wallbox_kwh REAL DEFAULT 0,
        consumer_wallbox_cost_ct REAL, battery_soc_min REAL,
        battery_soc_avg REAL, battery_soc_max REAL, battery_soc_end REAL,
        data_source TEXT DEFAULT 'aggregator')""",
    "stats_hourly_quality": """CREATE TABLE IF NOT EXISTS stats_hourly_quality (
        hour_key TEXT NOT NULL, metric TEXT NOT NULL, date TEXT NOT NULL, hour INTEGER NOT NULL,
        reason TEXT NOT NULL, raw_value REAL, detected_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY(hour_key, metric))""",
    "stats_hourly_billing_legacy_shadow": """CREATE TABLE IF NOT EXISTS stats_hourly_billing_legacy_shadow (
        hour_key TEXT PRIMARY KEY,
        price_ct_kwh REAL,
        grid_import_cost_ct REAL,
        feed_in_revenue_ct REAL,
        feed_in_tariff_ct REAL,
        grid_to_house_cost_ct REAL,
        grid_to_battery_cost_ct REAL,
        consumer_heatpump_cost_ct REAL,
        consumer_heatingrod_cost_ct REAL,
        consumer_wallbox_cost_ct REAL,
        written_at TEXT NOT NULL)""",
    "stats_power_sources": """CREATE TABLE IF NOT EXISTS stats_power_sources (
        timestamp TEXT PRIMARY KEY, date TEXT NOT NULL, hour INTEGER NOT NULL,
        solar_power_w REAL, inverter_ac_output_w REAL, battery_power_dc_w REAL,
        house_consumption_w REAL, solar_to_house_w REAL, solar_to_battery_w REAL,
        solar_to_grid_w REAL, battery_to_house_w REAL, grid_to_house_w REAL,
        grid_to_battery_w REAL, battery_soc REAL,
        ac_origin TEXT, origin_schema_version INTEGER, flow_allocation_complete INTEGER)""",
    "stats_consumer_atlas_config": """CREATE TABLE IF NOT EXISTS stats_consumer_atlas_config (
        consumer_id TEXT PRIMARY KEY, name TEXT NOT NULL, entity_id TEXT NOT NULL,
        category TEXT NOT NULL DEFAULT 'other', icon TEXT NOT NULL DEFAULT 'plug',
        color TEXT NOT NULL DEFAULT '#06b6d4', start_kwh REAL NOT NULL DEFAULT 0,
        enabled INTEGER NOT NULL DEFAULT 1, sort_order INTEGER NOT NULL DEFAULT 0,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP, updated_at TEXT DEFAULT CURRENT_TIMESTAMP)""",
    "stats_consumer_atlas_daily": """CREATE TABLE IF NOT EXISTS stats_consumer_atlas_daily (
        date TEXT NOT NULL, consumer_id TEXT NOT NULL, kwh REAL NOT NULL DEFAULT 0,
        peak_w REAL NOT NULL DEFAULT 0, peak_time TEXT, last_power_w REAL NOT NULL DEFAULT 0,
        samples INTEGER NOT NULL DEFAULT 0, updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY(date, consumer_id))""",
    "stats_energy_efficiency_daily": """CREATE TABLE IF NOT EXISTS stats_energy_efficiency_daily (
        date TEXT PRIMARY KEY, solar_dc_input_kwh REAL, inverter_ac_output_kwh REAL,
        battery_charge_dc_kwh REAL, battery_discharge_dc_kwh REAL,
        pv_dc_sample_kwh REAL NOT NULL DEFAULT 0, pv_ac_sample_kwh REAL NOT NULL DEFAULT 0,
        battery_dc_sample_kwh REAL NOT NULL DEFAULT 0, battery_ac_sample_kwh REAL NOT NULL DEFAULT 0,
        mixed_dc_sample_kwh REAL NOT NULL DEFAULT 0, mixed_ac_sample_kwh REAL NOT NULL DEFAULT 0,
        system_input_sample_kwh REAL NOT NULL DEFAULT 0, system_output_sample_kwh REAL NOT NULL DEFAULT 0,
        inverter_efficiency_percent REAL, battery_discharge_efficiency_percent REAL,
        mixed_efficiency_percent REAL, system_efficiency_percent REAL,
        ac_measurement_seconds REAL NOT NULL DEFAULT 0, battery_measurement_seconds REAL NOT NULL DEFAULT 0,
        pv_sample_seconds REAL NOT NULL DEFAULT 0, battery_sample_seconds REAL NOT NULL DEFAULT 0,
        mixed_sample_seconds REAL NOT NULL DEFAULT 0, system_sample_seconds REAL NOT NULL DEFAULT 0,
        source TEXT NOT NULL DEFAULT 'live', updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)""",
    "stats_energy_efficiency_meta": """CREATE TABLE IF NOT EXISTS stats_energy_efficiency_meta (
        key TEXT PRIMARY KEY, value TEXT NOT NULL, updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)""",
    "stats_settings": """CREATE TABLE IF NOT EXISTS stats_settings (
        key TEXT PRIMARY KEY, value TEXT, updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)""",
    "stats_forecast_comparison": """CREATE TABLE IF NOT EXISTS stats_forecast_comparison (
        date TEXT PRIMARY KEY, actual_kwh REAL, sfml_forecast_kwh REAL,
        sfml_accuracy_percent REAL, external_1_kwh REAL, external_1_accuracy_percent REAL,
        external_2_kwh REAL, external_2_accuracy_percent REAL, best_source TEXT,
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)""",
    "stats_invoice_archive": """CREATE TABLE IF NOT EXISTS stats_invoice_archive (
        id INTEGER PRIMARY KEY AUTOINCREMENT, period_from TEXT NOT NULL, period_to TEXT NOT NULL,
        grid_kwh REAL NOT NULL, total_eur REAL NOT NULL, base_fee_eur REAL,
        net_energy_price_ct REAL, solar_kwh REAL, feed_in_eur REAL, savings_eur REAL,
        provider TEXT, note TEXT, source TEXT NOT NULL DEFAULT 'customer',
        created_at TEXT NOT NULL, updated_at TEXT NOT NULL)""",
}

_REQUIRED_COLUMNS: dict[str, dict[str, str]] = {
    "stats_daily_energy": {"grid_to_battery_kwh": "REAL DEFAULT 0", "smartmeter_import_kwh": "REAL DEFAULT 0", "smartmeter_export_kwh": "REAL DEFAULT 0", "consumer_heatpump_kwh": "REAL DEFAULT 0", "consumer_heatingrod_kwh": "REAL DEFAULT 0", "consumer_wallbox_kwh": "REAL DEFAULT 0", "inverter_ac_output_kwh": "REAL", "battery_charge_dc_kwh": "REAL", "battery_discharge_dc_kwh": "REAL", "grid_import_extra_kwh": "REAL DEFAULT 0", "peak_solar_w": "REAL DEFAULT 0", "peak_solar_time": "TEXT"},
    "stats_power_sources": {"battery_soc": "REAL", "inverter_ac_output_w": "REAL", "battery_power_dc_w": "REAL"},
    "stats_hourly_billing": {"feed_in_revenue_ct": "REAL", "feed_in_tariff_ct": "REAL", "consumer_heatpump_kwh": "REAL DEFAULT 0", "consumer_heatpump_cost_ct": "REAL", "consumer_heatingrod_kwh": "REAL DEFAULT 0", "consumer_heatingrod_cost_ct": "REAL", "consumer_wallbox_kwh": "REAL DEFAULT 0", "consumer_wallbox_cost_ct": "REAL"},
    "stats_consumer_atlas_config": {"start_kwh": "REAL NOT NULL DEFAULT 0"},
    "stats_energy_efficiency_daily": {"mixed_dc_sample_kwh": "REAL NOT NULL DEFAULT 0", "mixed_ac_sample_kwh": "REAL NOT NULL DEFAULT 0", "mixed_efficiency_percent": "REAL", "mixed_sample_seconds": "REAL NOT NULL DEFAULT 0", "system_sample_seconds": "REAL NOT NULL DEFAULT 0"},
}

_STATS_INDEXES: dict[str, str] = {
    "idx_stats_hourly_billing_date_hour": "CREATE INDEX IF NOT EXISTS idx_stats_hourly_billing_date_hour ON stats_hourly_billing(date, hour)",
    "idx_stats_power_sources_date_timestamp": "CREATE INDEX IF NOT EXISTS idx_stats_power_sources_date_timestamp ON stats_power_sources(date, timestamp)",
    "idx_stats_consumer_atlas_daily_date": "CREATE INDEX IF NOT EXISTS idx_stats_consumer_atlas_daily_date ON stats_consumer_atlas_daily(date)",
    "idx_stats_forecast_comparison_date": "CREATE INDEX IF NOT EXISTS idx_stats_forecast_comparison_date ON stats_forecast_comparison(date)",
    "idx_stats_invoice_archive_period_from": "CREATE INDEX IF NOT EXISTS idx_stats_invoice_archive_period_from ON stats_invoice_archive(period_from)",
}


def _canonical_index_contract() -> dict[str, tuple[str, tuple[str, ...]]]:
    connection = sqlite3.connect(":memory:")
    try:
        for ddl in _STATS_TABLES.values():
            connection.execute(ddl)
        result: dict[str, tuple[str, tuple[str, ...]]] = {}
        for name, ddl in _STATS_INDEXES.items():
            connection.execute(ddl)
            table = connection.execute(
                "SELECT tbl_name FROM sqlite_master WHERE type = 'index' AND name = ?", (name,)
            ).fetchone()[0]
            columns = tuple(
                row[2] for row in connection.execute(f"PRAGMA index_info({name})")
            )
            result[name] = (table, columns)
        return result
    finally:
        connection.close()

# Historical STATS ownership records mention this table, but no active canonical
# source reads or writes it. It is deliberately retired rather than recreated.
_RETIRED_STATS_TABLES = {"stats_billing_totals"}

_SFML_CORE_TABLES = ("daily_summaries", "daily_forecasts", "hourly_predictions")
_OWNED_TABLE_CONTRACT: dict[str, dict[str, tuple[str, int]]] = {
    "stats_schema_meta": {"key": ("TEXT", 1), "value": ("TEXT", 0)},
    "stats_daily_energy": {"date": ("TEXT", 1), "solar_yield_kwh": ("REAL", 0), "peak_solar_w": ("REAL", 0)},
    "stats_hourly_billing": {"hour_key": ("TEXT", 1), "date": ("TEXT", 0), "hour": ("INTEGER", 0)},
    "stats_power_sources": {"timestamp": ("TEXT", 1), "date": ("TEXT", 0), "hour": ("INTEGER", 0)},
    "stats_consumer_atlas_config": {"consumer_id": ("TEXT", 1), "name": ("TEXT", 0), "entity_id": ("TEXT", 0)},
    "stats_consumer_atlas_daily": {"date": ("TEXT", 1), "consumer_id": ("TEXT", 2)},
    "stats_energy_efficiency_daily": {"date": ("TEXT", 1)},
    "stats_energy_efficiency_meta": {"key": ("TEXT", 1), "value": ("TEXT", 0)},
    "stats_settings": {"key": ("TEXT", 1), "value": ("TEXT", 0)},
    "stats_forecast_comparison": {"date": ("TEXT", 1), "actual_kwh": ("REAL", 0), "sfml_forecast_kwh": ("REAL", 0)},
    "stats_invoice_archive": {"id": ("INTEGER", 1), "period_from": ("TEXT", 0)},
}

# Full type contract for owned data. Extra legacy columns are intentionally
# tolerated; absent primary-key columns cannot be added safely and therefore
# fail closed through the PK contract below.
_OWNED_TABLE_CONTRACT.update({
    "stats_schema_meta": {"key": ("TEXT", 1), "value": ("TEXT", 0), "updated_at": ("TEXT", 0)},
    "stats_daily_energy": {"date": ("TEXT", 1), "solar_yield_kwh": ("REAL", 0), "grid_import_kwh": ("REAL", 0), "grid_export_kwh": ("REAL", 0), "solar_to_house_kwh": ("REAL", 0), "solar_to_battery_kwh": ("REAL", 0), "battery_to_house_kwh": ("REAL", 0), "grid_to_house_kwh": ("REAL", 0), "grid_to_battery_kwh": ("REAL", 0), "home_consumption_kwh": ("REAL", 0), "smartmeter_import_kwh": ("REAL", 0), "smartmeter_export_kwh": ("REAL", 0), "consumer_heatpump_kwh": ("REAL", 0), "consumer_heatingrod_kwh": ("REAL", 0), "consumer_wallbox_kwh": ("REAL", 0), "consumer_hp_pv_kwh": ("REAL", 0), "inverter_ac_output_kwh": ("REAL", 0), "battery_charge_dc_kwh": ("REAL", 0), "battery_discharge_dc_kwh": ("REAL", 0), "grid_import_extra_kwh": ("REAL", 0), "price_ct_kwh": ("REAL", 0), "autarkie_percent": ("REAL", 0), "self_consumption_kwh": ("REAL", 0), "peak_solar_w": ("REAL", 0), "peak_solar_time": ("TEXT", 0), "updated_at": ("TEXT", 0)},
    "stats_hourly_billing": {"hour_key": ("TEXT", 1), "date": ("TEXT", 0), "hour": ("INTEGER", 0), "grid_import_kwh": ("REAL", 0), "grid_import_cost_ct": ("REAL", 0), "grid_export_kwh": ("REAL", 0), "feed_in_revenue_ct": ("REAL", 0), "feed_in_tariff_ct": ("REAL", 0), "price_ct_kwh": ("REAL", 0), "grid_to_house_kwh": ("REAL", 0), "grid_to_battery_kwh": ("REAL", 0), "solar_yield_kwh": ("REAL", 0), "solar_to_house_kwh": ("REAL", 0), "solar_to_battery_kwh": ("REAL", 0), "battery_to_house_kwh": ("REAL", 0), "home_consumption_kwh": ("REAL", 0), "consumer_heatpump_kwh": ("REAL", 0), "consumer_heatpump_cost_ct": ("REAL", 0), "consumer_heatingrod_kwh": ("REAL", 0), "consumer_heatingrod_cost_ct": ("REAL", 0), "consumer_wallbox_kwh": ("REAL", 0), "consumer_wallbox_cost_ct": ("REAL", 0), "battery_soc_min": ("REAL", 0), "battery_soc_avg": ("REAL", 0), "battery_soc_max": ("REAL", 0), "battery_soc_end": ("REAL", 0), "data_source": ("TEXT", 0)},
    "stats_power_sources": {"timestamp": ("TEXT", 1), "date": ("TEXT", 0), "hour": ("INTEGER", 0), "solar_power_w": ("REAL", 0), "inverter_ac_output_w": ("REAL", 0), "battery_power_dc_w": ("REAL", 0), "house_consumption_w": ("REAL", 0), "solar_to_house_w": ("REAL", 0), "solar_to_battery_w": ("REAL", 0), "solar_to_grid_w": ("REAL", 0), "battery_to_house_w": ("REAL", 0), "grid_to_house_w": ("REAL", 0), "grid_to_battery_w": ("REAL", 0), "battery_soc": ("REAL", 0), "ac_origin": ("TEXT", 0), "origin_schema_version": ("INTEGER", 0), "flow_allocation_complete": ("INTEGER", 0)},
    "stats_consumer_atlas_config": {"consumer_id": ("TEXT", 1), "name": ("TEXT", 0), "entity_id": ("TEXT", 0), "category": ("TEXT", 0), "icon": ("TEXT", 0), "color": ("TEXT", 0), "start_kwh": ("REAL", 0), "enabled": ("INTEGER", 0), "sort_order": ("INTEGER", 0), "created_at": ("TEXT", 0), "updated_at": ("TEXT", 0)},
    "stats_consumer_atlas_daily": {"date": ("TEXT", 1), "consumer_id": ("TEXT", 2), "kwh": ("REAL", 0), "peak_w": ("REAL", 0), "peak_time": ("TEXT", 0), "last_power_w": ("REAL", 0), "samples": ("INTEGER", 0), "updated_at": ("TEXT", 0)},
    "stats_energy_efficiency_daily": {"date": ("TEXT", 1), "solar_dc_input_kwh": ("REAL", 0), "inverter_ac_output_kwh": ("REAL", 0), "battery_charge_dc_kwh": ("REAL", 0), "battery_discharge_dc_kwh": ("REAL", 0), "pv_dc_sample_kwh": ("REAL", 0), "pv_ac_sample_kwh": ("REAL", 0), "battery_dc_sample_kwh": ("REAL", 0), "battery_ac_sample_kwh": ("REAL", 0), "mixed_dc_sample_kwh": ("REAL", 0), "mixed_ac_sample_kwh": ("REAL", 0), "system_input_sample_kwh": ("REAL", 0), "system_output_sample_kwh": ("REAL", 0), "inverter_efficiency_percent": ("REAL", 0), "battery_discharge_efficiency_percent": ("REAL", 0), "mixed_efficiency_percent": ("REAL", 0), "system_efficiency_percent": ("REAL", 0), "ac_measurement_seconds": ("REAL", 0), "battery_measurement_seconds": ("REAL", 0), "pv_sample_seconds": ("REAL", 0), "battery_sample_seconds": ("REAL", 0), "mixed_sample_seconds": ("REAL", 0), "system_sample_seconds": ("REAL", 0), "source": ("TEXT", 0), "updated_at": ("TEXT", 0)},
    "stats_energy_efficiency_meta": {"key": ("TEXT", 1), "value": ("TEXT", 0), "updated_at": ("TEXT", 0)},
    "stats_settings": {"key": ("TEXT", 1), "value": ("TEXT", 0), "updated_at": ("TEXT", 0)},
    "stats_forecast_comparison": {"date": ("TEXT", 1), "actual_kwh": ("REAL", 0), "sfml_forecast_kwh": ("REAL", 0), "sfml_accuracy_percent": ("REAL", 0), "external_1_kwh": ("REAL", 0), "external_1_accuracy_percent": ("REAL", 0), "external_2_kwh": ("REAL", 0), "external_2_accuracy_percent": ("REAL", 0), "best_source": ("TEXT", 0), "created_at": ("TEXT", 0), "updated_at": ("TEXT", 0)},
    "stats_invoice_archive": {"id": ("INTEGER", 1), "period_from": ("TEXT", 0), "period_to": ("TEXT", 0), "grid_kwh": ("REAL", 0), "total_eur": ("REAL", 0), "base_fee_eur": ("REAL", 0), "net_energy_price_ct": ("REAL", 0), "solar_kwh": ("REAL", 0), "feed_in_eur": ("REAL", 0), "savings_eur": ("REAL", 0), "provider": ("TEXT", 0), "note": ("TEXT", 0), "source": ("TEXT", 0), "created_at": ("TEXT", 0), "updated_at": ("TEXT", 0)},
})

for _table_name, _contract_columns in _OWNED_TABLE_CONTRACT.items():
    _additions = _REQUIRED_COLUMNS.setdefault(_table_name, {})
    for _column_name, (_column_type, _primary_key) in _contract_columns.items():
        if not _primary_key:
            _additions.setdefault(_column_name, _column_type)


def _canonical_pragma_contract() -> dict[str, dict[str, tuple[str, int, str | None, int]]]:
    """Derive the exact SQLite contract from the canonical create statements."""
    connection = sqlite3.connect(":memory:")
    try:
        result: dict[str, dict[str, tuple[str, int, str | None, int]]] = {}
        for table, ddl in _STATS_TABLES.items():
            connection.execute(ddl)
            result[table] = {
                str(row[1]): (str(row[2]).upper(), int(row[3]), row[4], int(row[5]))
                for row in connection.execute(f"PRAGMA table_info({table})")
            }
        return result
    finally:
        connection.close()


_CANONICAL_TABLE_CONTRACT = _canonical_pragma_contract()
_LEGACY_LOGICAL_KEYS = {
    "stats_daily_energy": "date",
    "stats_hourly_billing": "hour_key",
    "stats_forecast_comparison": "date",
    "stats_consumer_atlas_config": "consumer_id",
    "stats_energy_efficiency_daily": "date",
    "stats_energy_efficiency_meta": "key",
    "stats_settings": "key",
}
_LEGACY_NONADDABLE_REQUIRED = {
    # Collector UPSERT explicitly writes both timestamps; SQLite cannot add
    # these CURRENT_TIMESTAMP defaults to a populated legacy table safely.
    "stats_forecast_comparison": {"created_at", "updated_at"},
}
_LEGACY_RUNTIME_COLUMNS = {
    "stats_power_sources": {"timestamp", "date", "hour"},
}


def _sqlite_affinity(declared_type: str) -> str:
    value = declared_type.upper()
    if "INT" in value:
        return "INTEGER"
    if any(token in value for token in ("CHAR", "CLOB", "TEXT")):
        return "TEXT"
    if "BLOB" in value or not value:
        return "BLOB"
    if any(token in value for token in ("REAL", "FLOA", "DOUB")):
        return "REAL"
    return "NUMERIC"


def _compatible_affinity(observed_type: str, expected_type: str) -> bool:
    if _sqlite_affinity(observed_type) == _sqlite_affinity(expected_type):
        return True
    return (
        _sqlite_affinity(expected_type) == "TEXT"
        and _sqlite_affinity(observed_type) == "NUMERIC"
        and any(token in observed_type.upper() for token in ("TIMESTAMP", "DATETIME"))
    )
_CANONICAL_INDEX_CONTRACT = _canonical_index_contract()


def _compatible_add_column_definition(
    column: tuple[str, int, str | None, int],
) -> str | None:
    """Return a lossless SQLite ALTER definition, or None when migration is unsafe."""
    column_type, not_null, default, primary_key = column
    if primary_key or (not_null and (default is None or "CURRENT_" in default.upper())):
        return None
    parts = [column_type]
    if not_null:
        parts.append("NOT NULL")
    if default is not None:
        parts.append(f"DEFAULT {default}")
    return " ".join(parts)


_REQUIRED_COLUMNS = {
    table: {
        column: definition
        for column, contract in columns.items()
        if (definition := _compatible_add_column_definition(contract)) is not None
    }
    for table, columns in _CANONICAL_TABLE_CONTRACT.items()
}


class StatsSchemaIncompatibleError(RuntimeError):
    """Raised when a STATS-owned table cannot satisfy its compatibility contract."""


def get_manager() -> DatabaseConnectionManager | None:
    """Get the current database manager instance if available. @zara"""
    instance = DatabaseConnectionManager._instance
    _LOGGER.debug("get_manager() called, returning: %s (connected: %s)",
                  instance is not None,
                  instance.is_connected if instance else False)
    return instance


class DatabaseConnectionManager:
    """Singleton manager for SQLite database connections. @zara"""

    _instance: DatabaseConnectionManager | None = None
    _lock: asyncio.Lock = asyncio.Lock()

    def __init__(self, config_path: Path, hass: HomeAssistant | None = None) -> None:
        """Initialize the database connection manager. @zara"""
        self._config_path = config_path
        self._db_path = config_path / SOLAR_FORECAST_DB
        self._hass = hass
        self._connection: aiosqlite.Connection | None = None
        self._is_connected = False
        self._connect_lock = asyncio.Lock()
        self._write_lock = asyncio.Lock()
        self._open_write: _OpenWrite | None = None

    @classmethod
    async def get_instance(cls, hass: HomeAssistant) -> DatabaseConnectionManager:
        """Get or create the singleton instance. @zara"""
        if cls._instance is None:
            async with cls._lock:
                if cls._instance is None:
                    config_path = Path(hass.config.path())
                    cls._instance = cls(config_path, hass)
                    await cls._instance.connect()
        return cls._instance

    @classmethod
    async def close_instance(cls) -> None:
        """Close and reset the singleton instance. @zara"""
        if cls._instance is not None:
            async with cls._lock:
                if cls._instance is not None:
                    await cls._instance.close()
                    cls._instance = None

    @property
    def db_path(self) -> Path:
        """Return the database file path. @zara"""
        return self._db_path

    @property
    def is_available(self) -> bool:
        """Check if database file exists. @zara"""
        return self._db_path.exists()

    @property
    def is_connected(self) -> bool:
        """Check if connection is active. @zara"""
        return self._is_connected and self._connection is not None

    async def connect(self) -> bool:
        """Establish database connection. @zara"""
        async with self._connect_lock:
            if self._is_connected and self._connection is not None:
                _LOGGER.debug("Database already connected")
                return True

            if not self.is_available:
                _LOGGER.warning("Database not found: %s", self._db_path)
                return False

            conn: aiosqlite.Connection | None = None
            try:
                conn = await aiosqlite.connect(
                    str(self._db_path), timeout=60.0, isolation_level="IMMEDIATE"
                )
                await self._configure_connection(conn, self._hass)
                self._connection = conn
                self._is_connected = True
                _LOGGER.info("Database connection established (DELETE mode, 30s timeout): %s", self._db_path)
                return True
            except Exception as err:
                _LOGGER.error("Failed to connect to database: %s", err)
                if conn is not None:
                    await conn.close()
                self._connection = None
                self._is_connected = False
                return False

    @staticmethod
    def _ha_localtime_converter(hass: HomeAssistant | None):
        def to_ha_localtime(timestamp_str: str) -> str:

            if hass is None:
                return timestamp_str
            try:
                return naive_ha_local(timestamp_str, hass).isoformat()
            except Exception:
                return timestamp_str

        return to_ha_localtime

    @classmethod
    async def _configure_connection(cls, conn: aiosqlite.Connection, hass: HomeAssistant | None = None) -> None:
        """Apply shared SQLite connection settings before use. @zara"""
        conn.row_factory = aiosqlite.Row
        await conn.execute("PRAGMA foreign_keys = ON")
        await conn.execute("PRAGMA journal_mode = DELETE")
        await conn.execute("PRAGMA busy_timeout = 30000")
        await conn.create_function("ha_localtime", 1, cls._ha_localtime_converter(hass))

    async def close(self) -> None:
        """Close the active connection once a running write transaction has ended."""
        try:
            await asyncio.wait_for(self._write_lock.acquire(), _CLOSE_WAIT_SECONDS)
        except TimeoutError:
            holder = self._open_write.describe() if self._open_write else "unknown"
            _LOGGER.warning(
                "Stats DB write transaction did not end within %gs (%s); closing the connection anyway",
                _CLOSE_WAIT_SECONDS,
                holder,
            )
            await self._discard_connection(self._connection, "closed with an open write transaction")
            return
        try:
            await self._discard_connection(self._connection, "closed")
        finally:
            self._write_lock.release()

    async def _discard_connection(
        self, conn: aiosqlite.Connection | None, reason: str
    ) -> None:
        """The only way to retire a connection: roll back, then close it.

        The caller holds ``_write_lock`` (``close`` after its bounded wait is the
        one exception), so no write transaction of another task is open on it.
        Nothing happens when ``conn`` is no longer the active connection.
        """
        if conn is None or self._connection is not conn:
            return
        self._connection = None
        self._is_connected = False
        _LOGGER.info("Stats DB connection %s closed: %s", _connection_id(conn), reason)
        _task, cancelled = await self._await_to_end(self._close_connection(conn))
        if cancelled:
            raise asyncio.CancelledError

    @classmethod
    async def _close_connection(cls, conn: aiosqlite.Connection) -> None:
        await cls._rollback_after_failed_write(conn)
        try:
            await conn.close()
        except Exception as err:
            _LOGGER.warning(
                "Stats DB connection %s did not close cleanly: %s", _connection_id(conn), err
            )

    @staticmethod
    def _is_connection_error(err: BaseException) -> bool:
        """True only when the connection itself is unusable after ``err``."""
        text = str(err).lower()
        return any(
            isinstance(err, error_type) and any(marker in text for marker in markers)
            for error_type, markers in _CONNECTION_ERRORS
        )

    async def execute(self, query: str, params: tuple | list | None = None):
        """Execute a query and return cursor. @zara"""
        if not self.is_connected:
            raise RuntimeError("Database not connected")

        if params is None:
            params = []

        return self._connection.execute(query, params)

    async def get_connection(self) -> aiosqlite.Connection:
        """Get the active database connection. @zara"""
        if not self.is_connected:
            raise RuntimeError("Database not connected")
        return self._connection

    async def _ensure_connected(self) -> aiosqlite.Connection | None:
        """Live connection for a reader, or None when the database is unavailable. @zara

        Readers do not wait for writers: ``_write_lock`` is taken only when the
        connection really has to be replaced.
        """
        conn = self._connection
        if conn is None:
            return await self._reconnect_for_reader(None, "no connection")
        try:
            await conn.execute("SELECT 1")
            return conn
        except Exception as err:
            if not self._is_connection_error(err):
                raise
            _LOGGER.warning("Database connection lost, attempting reconnect: %s", err)
            return await self._reconnect_for_reader(conn, str(err))

    async def _ensure_connected_locked(self) -> aiosqlite.Connection | None:
        """``_ensure_connected`` for callers that already hold ``_write_lock``."""
        conn = self._connection
        if conn is not None:
            try:
                await conn.execute("SELECT 1")
                return conn
            except Exception as err:
                if not self._is_connection_error(err):
                    raise
                _LOGGER.warning("Database connection lost, attempting reconnect: %s", err)
                await self._discard_connection(conn, str(err))
        if await self.connect():
            return self._connection
        return None

    async def _reconnect_for_reader(
        self, failed: aiosqlite.Connection | None, reason: str
    ) -> aiosqlite.Connection | None:
        """Replace ``failed`` after a running write transaction has ended."""
        # asyncio.Lock is not reentrant; no caller of this method holds _write_lock.
        async with self._write_lock:
            current = self._connection
            if current is not None and current is not failed:
                # Another task has replaced the connection meanwhile.
                return current
            await self._discard_connection(current, reason)
            if await self.connect():
                return self._connection
            return None

    async def execute_read(self, query: str, params: tuple | list | None = None) -> list[aiosqlite.Row]:
        """Execute a read query; retries locks and replaces a broken connection once. @zara"""
        if params is None:
            params = []

        for attempt in range(3):
            conn = await self._ensure_connected()
            if conn is None:
                raise RuntimeError("Database not available")
            try:
                async with conn.execute(query, params) as cursor:
                    return await cursor.fetchall()
            except Exception as err:
                if self._is_locked_error(err) and attempt < 2:
                    wait = self._retry_wait(attempt)
                    _LOGGER.warning(
                        "Stats DB locked on read (attempt %d/3), retrying in %.2fs",
                        attempt + 1, wait
                    )
                    await asyncio.sleep(wait)
                    continue
                if attempt == 0 and self._is_connection_error(err):
                    _LOGGER.warning("Read query failed (attempt 1), reconnecting: %s", err)
                    await self._reconnect_for_reader(conn, str(err))
                    continue
                raise

    @staticmethod
    def _is_locked_error(err: BaseException) -> bool:
        err_str = str(err).lower()
        return "database is locked" in err_str or "database is busy" in err_str

    @staticmethod
    def _retry_wait(attempt: int) -> float:
        return (0.1 * (3 ** attempt)) + random.uniform(0, 0.05)

    @staticmethod
    async def _rollback_after_failed_write(conn: aiosqlite.Connection | None) -> None:
        if conn is None:
            return
        try:
            await conn.rollback()
        except Exception as rollback_err:
            _LOGGER.debug(
                "Stats DB rollback after failed write did not complete: %s", rollback_err
            )

    async def execute_write(self, query: str, params: tuple | list | None = None) -> None:
        """Execute a serialized write query with retry, auto-commit and auto-reconnect. @zara"""
        if params is None:
            params = []
        name = self._caller_name()

        async with self._write_lock:
            for attempt in range(3):
                conn = await self._ensure_connected_locked()
                if conn is None:
                    raise RuntimeError("Database not available")
                record: _OpenWrite | None = None
                try:
                    await conn.execute(query, params)
                    record = self._track_open_write(conn, name)
                    await conn.commit()
                    return
                except BaseException as err:
                    # Also on CancelledError: the statement may have opened the transaction.
                    await self._rollback_to_end(conn)
                    if not isinstance(err, Exception):
                        raise
                    if self._is_locked_error(err):
                        if attempt < 2:
                            wait = self._retry_wait(attempt)
                            _LOGGER.debug(
                                "Stats DB locked on write (attempt %d/3), retrying in %.2fs",
                                attempt + 1, wait
                            )
                            await asyncio.sleep(wait)
                            continue
                        _LOGGER.warning("Stats DB write failed after 3 lock attempts: %s", err)
                        raise
                    if attempt == 0 and self._is_connection_error(err):
                        _LOGGER.warning("Write query failed (attempt 1), reconnecting: %s", err)
                        await self._discard_connection(conn, str(err))
                        continue
                    raise
                finally:
                    self._untrack_open_write(record)

    @staticmethod
    def _caller_name() -> str:
        """``module.function`` of the code that opened the transaction."""
        frame = sys._getframe(1)
        while frame is not None and (
            frame.f_globals.get("__name__") == "contextlib"
            or frame.f_code.co_name
            in ("write_transaction", "_write_transaction", "execute_write", "_write_db")
        ):
            frame = frame.f_back
        if frame is None:
            return "unknown"
        module = str(frame.f_globals.get("__name__", "")).rsplit(".", 1)[-1]
        return f"{module}.{frame.f_code.co_name}"

    @staticmethod
    async def _await_to_end(awaitable) -> tuple[asyncio.Future, bool]:
        """Wait until ``awaitable`` finished, even when the caller is cancelled meanwhile.

        Returns the finished future and whether the caller was cancelled.
        """
        task = asyncio.ensure_future(awaitable)
        cancelled = False
        while not task.done():
            try:
                await asyncio.shield(task)
            except asyncio.CancelledError:
                # Remember every cancellation of the caller, also one that arrives
                # just as the task finishes; only a cancelled task itself is not ours.
                if not task.cancelled():
                    cancelled = True
            except BaseException:
                pass
        return task, cancelled

    @classmethod
    async def _rollback_to_end(cls, conn: aiosqlite.Connection | None) -> None:
        """Roll back completely; a cancellation is passed on afterwards."""
        _task, cancelled = await cls._await_to_end(cls._rollback_after_failed_write(conn))
        if cancelled:
            raise asyncio.CancelledError

    @classmethod
    async def _begin_immediate(cls, conn: aiosqlite.Connection) -> None:
        """Open the write transaction; never leave it open when the caller is cancelled."""
        task, cancelled = await cls._await_to_end(conn.execute("BEGIN IMMEDIATE"))
        if cancelled:
            # BEGIN may still succeed after waiting for a foreign lock.
            if not task.cancelled() and task.exception() is None:
                await cls._rollback_to_end(conn)
            raise asyncio.CancelledError
        task.result()

    async def _open_write_transaction(self) -> aiosqlite.Connection:
        """BEGIN IMMEDIATE with lock retries; the caller holds ``_write_lock``."""
        for attempt in range(3):
            conn = await self._ensure_connected_locked()
            if conn is None:
                raise RuntimeError("Database not available")
            try:
                await self._begin_immediate(conn)
                return conn
            except Exception as err:
                await self._rollback_after_failed_write(conn)
                if self._is_locked_error(err) and attempt < 2:
                    wait = self._retry_wait(attempt)
                    _LOGGER.debug(
                        "Stats DB locked when opening write transaction (attempt %d/3), retrying in %.2fs",
                        attempt + 1, wait
                    )
                    await asyncio.sleep(wait)
                    continue
                if attempt == 0 and self._is_connection_error(err):
                    _LOGGER.warning("Write transaction failed to open, reconnecting: %s", err)
                    await self._discard_connection(conn, str(err))
                    continue
                raise
        raise RuntimeError("Database write transaction could not be opened")

    def _track_open_write(self, conn: aiosqlite.Connection, name: str) -> _OpenWrite:
        """Remember the open transaction and report it once if it is still open later."""
        task = asyncio.current_task()
        record = _OpenWrite(
            name=name,
            task=task.get_name() if task is not None else "none",
            connection=_connection_id(conn),
            since=datetime.now().astimezone().isoformat(timespec="seconds"),
            after=_OPEN_WRITE_WARN_SECONDS,
        )
        self._open_write = record
        record.handle = asyncio.get_running_loop().call_later(
            record.after, self._report_open_write, record
        )
        return record

    def _untrack_open_write(self, record: _OpenWrite | None) -> None:
        if record is None:
            return
        if record.handle is not None:
            record.handle.cancel()
        if self._open_write is record:
            self._open_write = None

    def _report_open_write(self, record: _OpenWrite) -> None:
        if self._open_write is not record:
            return
        _LOGGER.warning(
            "Stats DB write transaction still open after %gs (%s)",
            record.after,
            record.describe(),
        )

    @asynccontextmanager
    async def write_transaction(
        self, name: str | None = None
    ) -> AsyncIterator[aiosqlite.Connection]:
        """Run a multi-statement write under the shared writer lock.

        BEGIN, COMMIT and ROLLBACK run on the connection that opened the
        transaction, and the block gets exactly that connection.
        """
        if name is None:
            name = self._caller_name()
        waiting_since = time.monotonic()
        async with self._write_lock:
            opening_since = time.monotonic()
            conn = await self._open_write_transaction()
            held_since = time.monotonic()
            record = self._track_open_write(conn, name)
            timing = _WriteTiming(conn)
            _active_write_timings[id(conn)] = timing
            commit = 0.0
            committed = False
            body = 0.0
            try:
                with timing.measure_worker_wait():
                    body_since = time.monotonic()
                    try:
                        yield conn
                    finally:
                        body_end = time.monotonic()
                        body = body_end - body_since
                        timing.mark(None, body_end)
                    commit_since = time.monotonic()
                    try:
                        await conn.commit()
                        committed = True
                    finally:
                        commit = time.monotonic() - commit_since
            except BaseException:
                # CancelledError is not an Exception. Roll back to the end, then re-raise.
                await self._rollback_to_end(conn)
                raise
            finally:
                self._untrack_open_write(record)
                held = time.monotonic() - held_since
                timing.stop()
                del _active_write_timings[id(conn)]
                if held >= _SLOW_WRITE_TRANSACTION_SECONDS:
                    outcome = (
                        "completed successfully in"
                        if committed
                        else "ended without a confirmed commit after"
                    )
                    _LOGGER.log(
                        logging.INFO if committed else logging.WARNING,
                        "STATS database transaction %s %.1fs (%s)"
                        " lock_wait=%.3fs open=%.3fs body=%.3fs commit=%.3fs"
                        " loop_lag_max=%.3fs loop_lag_total=%.3fs %s",
                        outcome, held, name, opening_since - waiting_since, held_since - opening_since,
                        body, commit, timing.lag_max, timing.lag_total, timing.details(),
                    )

    @staticmethod
    async def _table_columns(conn: aiosqlite.Connection, table: str) -> dict[str, str]:
        async with conn.execute(f"PRAGMA table_info({table})") as cursor:
            rows = await cursor.fetchall()
        return {str(row[1]): str(row[2]).upper() for row in rows}

    @staticmethod
    async def _table_contract(
        conn: aiosqlite.Connection, table: str
    ) -> dict[str, tuple[str, int, str | None, int]]:
        async with conn.execute(f"PRAGMA table_info({table})") as cursor:
            rows = await cursor.fetchall()
        return {
            str(row[1]): (str(row[2]).upper(), int(row[3]), row[4], int(row[5]))
            for row in rows
        }

    @staticmethod
    async def _has_unique_column(
        conn: aiosqlite.Connection, table: str, column: str, contract: dict[str, tuple[str, int, str | None, int]]
    ) -> bool:
        if contract.get(column, ("", 0, None, 0))[3]:
            return True
        async with conn.execute(f"PRAGMA index_list({table})") as cursor:
            indexes = await cursor.fetchall()
        for index in indexes:
            if not index[2]:
                continue
            async with conn.execute(f"PRAGMA index_info({index[1]})") as cursor:
                columns = tuple(row[2] for row in await cursor.fetchall())
            if columns == (column,):
                return True
        return False

    async def async_bootstrap_stats_schema(self) -> None:
        """Create and migrate the STATS-owned schema under the single writer lock.

        This gate is intentionally invoked during integration startup.  Runtime
        collectors only consume the contract and never perform opportunistic DDL.
        """
        async with self.write_transaction() as conn:
            async with conn.execute(
                "SELECT name FROM sqlite_master WHERE type = 'table'"
            ) as cursor:
                existing_tables = {row[0] for row in await cursor.fetchall()}
            missing_core = set(_SFML_CORE_TABLES) - existing_tables
            if missing_core:
                raise StatsSchemaIncompatibleError(
                    f"SFML core schema unavailable: {', '.join(sorted(missing_core))}"
                )
            legacy_tables = set(_STATS_TABLES) & existing_tables
            for ddl in _STATS_TABLES.values():
                await conn.execute(ddl)

            for table, additions in _REQUIRED_COLUMNS.items():
                columns = await self._table_columns(conn, table)
                for name, definition in additions.items():
                    if name not in columns:
                        await conn.execute(f"ALTER TABLE {table} ADD COLUMN {name} {definition}")
                    elif columns[name] != definition.split()[0]:
                        raise StatsSchemaIncompatibleError(
                            f"{table}.{name} is {columns[name]}, expected {definition.split()[0]}"
                        )

            power_contract = await self._table_contract(conn, "stats_power_sources")
            if not await self._has_unique_column(
                conn, "stats_power_sources", "timestamp", power_contract
            ):
                try:
                    await conn.execute(
                        "CREATE UNIQUE INDEX idx_stats_power_sources_timestamp_unique "
                        "ON stats_power_sources(timestamp)"
                    )
                except aiosqlite.IntegrityError as err:
                    raise StatsSchemaIncompatibleError(
                        "stats_power_sources.timestamp contains duplicates; unique migration is unsafe"
                    ) from err

            for ddl in _STATS_INDEXES.values():
                await conn.execute(ddl)

            for name, (table, expected_columns) in _CANONICAL_INDEX_CONTRACT.items():
                async with conn.execute(f"PRAGMA index_info({name})") as cursor:
                    columns = tuple(row[2] for row in await cursor.fetchall())
                if columns != expected_columns:
                    raise StatsSchemaIncompatibleError(
                        f"{name} is incompatible on {table}: {columns}, expected {expected_columns}"
                    )

            for table, ddl in _STATS_TABLES.items():
                columns = await self._table_columns(conn, table)
                if not columns:
                    raise StatsSchemaIncompatibleError(f"STATS schema table unavailable: {table}")

            for table, required in _CANONICAL_TABLE_CONTRACT.items():
                actual = await self._table_contract(conn, table)
                required_columns = required if table not in legacy_tables else {
                    column: required[column] for column in _REQUIRED_COLUMNS[table]
                }
                logical_key = _LEGACY_LOGICAL_KEYS.get(table)
                if logical_key:
                    required_columns[logical_key] = required[logical_key]
                for column in _LEGACY_NONADDABLE_REQUIRED.get(table, set()):
                    required_columns[column] = required[column]
                for column in _LEGACY_RUNTIME_COLUMNS.get(table, set()):
                    required_columns[column] = required[column]
                for column, expected in required_columns.items():
                    observed = actual.get(column)
                    if observed is None or not _compatible_affinity(observed[0], expected[0]):
                        raise StatsSchemaIncompatibleError(
                            f"{table}.{column} is {observed}, expected compatible {expected}"
                        )
                if logical_key and not await self._has_unique_column(conn, table, logical_key, actual):
                    raise StatsSchemaIncompatibleError(
                        f"{table}.{logical_key} requires a primary key or single-column UNIQUE constraint"
                    )

            schema_columns = await self._table_columns(conn, "stats_schema_meta")
            if "key" not in schema_columns or "value" not in schema_columns:
                raise StatsSchemaIncompatibleError("stats_schema_meta has an incompatible layout")
            await conn.execute(
                """INSERT INTO stats_schema_meta (key, value, updated_at)
                   VALUES ('schema_version', ?, CURRENT_TIMESTAMP)
                   ON CONFLICT(key) DO UPDATE SET value = excluded.value,
                                                 updated_at = excluded.updated_at
                   WHERE value <> excluded.value""",
                (str(STATS_SCHEMA_VERSION),),
            )

    @classmethod
    @asynccontextmanager
    async def connect_direct_safe(
        cls, db_path: Path, hass: HomeAssistant | None = None
    ) -> AsyncIterator[aiosqlite.Connection]:
        """Establish a direct, robust SQLite connection with safe defaults. @zara"""
        conn = await aiosqlite.connect(
            str(db_path), timeout=60.0, isolation_level="IMMEDIATE"
        )
        try:
            await cls._configure_connection(conn, hass)
            yield conn
        finally:
            await conn.close()

    @asynccontextmanager
    async def get_connection_ctx(self) -> AsyncIterator[aiosqlite.Connection]:
        """Context manager for multi-statement operations. @zara"""
        conn = await self._ensure_connected()
        if conn is None:
            raise RuntimeError("Database not available")
        yield conn
