# ******************************************************************************
# @copyright (C) 2026 Zara-Toorox - Solar Forecast ML DB-Version
# * This program is protected by a Proprietary Non-Commercial License.
# 1. Personal and Educational use only.
# 2. COMMERCIAL USE AND AI TRAINING ARE STRICTLY PROHIBITED.
# 3. Clear attribution to "Zara-Toorox" is required.
# * Full license terms: https://github.com/Zara-Toorox/ha-solar-forecast-ml/blob/main/LICENSE
# ******************************************************************************

"""
Warp Core V16.2.0 - Main Simulation Entry Point.

Setup, Unload, Remove, and Migration protocols for the Warp Core Simulation Engine.
Starfleet Service Registration and containment event logging configuration.
All telemetry operations use TelemetryManager (transactional subspace database).

@starfleet-engineering
"""


# PyArmor Runtime Path Setup - MUST be before any protected module imports
import sys
from pathlib import Path as _Path
_runtime_path = str(_Path(__file__).parent)
if _runtime_path not in sys.path:
    sys.path.insert(0, _runtime_path)

# Pre-load PyArmor runtime at module level (before async event loop)
try:
    import pyarmor_runtime_009810  # noqa: F401
except ImportError:
    pass  # Runtime not present (development mode)

import atexit
import asyncio
import hashlib
import json
import logging
import queue
from dataclasses import dataclass, field
from datetime import timedelta
from logging.handlers import QueueHandler, QueueListener, RotatingFileHandler
from pathlib import Path
from typing import Any, Awaitable, Callable, Optional

from homeassistant.config_entries import ConfigEntry
from homeassistant.const import EVENT_HOMEASSISTANT_STOP
from homeassistant.core import Event, HomeAssistant
from homeassistant.helpers.typing import ConfigType

from .const import (
    CONF_PANEL_GROUP_AZIMUTH,
    CONF_PANEL_GROUP_NAME,
    CONF_PANEL_GROUP_POWER,
    CONF_PANEL_GROUP_TILT,
    CONF_PANEL_GROUPS,
    DOMAIN,
    PLATFORMS,
    SERVICE_REPAIR_TOOL,
    VERSION,
)
from .core.core_dev_mode import get_dev_mode
from .core.core_helpers import SafeDateTimeUtil as dt_util

_LOGGER = logging.getLogger(__name__)


class _WarningToParentHandler(logging.Handler):
    """Copy WARNING and above to the parent logger without enabling propagate."""

    def emit(self, record: logging.LogRecord) -> None:
        parent = logging.getLogger(__package__).parent
        if parent is None or not parent.isEnabledFor(record.levelno):
            return
        parent.handle(record)

# File logging globals @zara
_log_queue_listener: Optional[QueueListener] = None
_log_queue_handler: Optional[QueueHandler] = None
_log_forward_handler: Optional[logging.Handler] = None
_logging_initialized: bool = False
_ENTRY_DELAYED_TASKS = "_entry_delayed_tasks"


def _remove_finished_entry_task(
    hass: HomeAssistant,
    entry_id: str,
    task_key: str,
    task: asyncio.Task,
) -> None:
    domain_data = hass.data.get(DOMAIN)
    if not isinstance(domain_data, dict):
        return
    registry = domain_data.get(_ENTRY_DELAYED_TASKS)
    if not isinstance(registry, dict):
        return
    entry_tasks = registry.get(entry_id)
    if not isinstance(entry_tasks, dict) or entry_tasks.get(task_key) is not task:
        return
    entry_tasks.pop(task_key, None)
    if not entry_tasks:
        registry.pop(entry_id, None)
    if not registry:
        domain_data.pop(_ENTRY_DELAYED_TASKS, None)


async def _async_schedule_entry_task(
    hass: HomeAssistant,
    entry_id: str,
    task_key: str,
    task_factory: Callable[[], Awaitable[None]],
    name: str,
) -> asyncio.Task:
    """Replace and register one delayed task for a config entry."""
    domain_data = hass.data.setdefault(DOMAIN, {})
    registry = domain_data.setdefault(_ENTRY_DELAYED_TASKS, {})
    entry_tasks = registry.setdefault(entry_id, {})
    previous = entry_tasks.get(task_key)
    if previous is not None and not previous.done():
        previous.cancel()
        await asyncio.gather(previous, return_exceptions=True)

    task = hass.async_create_task(task_factory(), name=f"{name}_{entry_id}")
    entry_tasks[task_key] = task
    task.add_done_callback(
        lambda finished: _remove_finished_entry_task(
            hass, entry_id, task_key, finished
        )
    )
    return task


async def _async_stop_scheduled_work(hass: HomeAssistant) -> None:
    """Stop the scheduled workflows of every loaded entry."""
    domain_data = hass.data.get(DOMAIN)
    if not isinstance(domain_data, dict):
        return
    for candidate in list(domain_data.values()):
        stop = getattr(
            getattr(candidate, "scheduled_tasks", None), "async_stop_for_shutdown", None
        )
        if not callable(stop):
            continue
        try:
            await stop()
        except Exception as err:
            _LOGGER.warning("Stopping scheduled work failed: %s", err)


async def _async_cancel_entry_tasks(hass: HomeAssistant, entry_id: str) -> None:
    """Cancel and await every delayed task owned by a config entry."""
    domain_data = hass.data.get(DOMAIN)
    if not isinstance(domain_data, dict):
        return
    registry = domain_data.get(_ENTRY_DELAYED_TASKS)
    if not isinstance(registry, dict):
        return
    entry_tasks = registry.pop(entry_id, {})
    tasks = list(entry_tasks.values())
    for task in tasks:
        if not task.done():
            task.cancel()
    if tasks:
        await asyncio.gather(*tasks, return_exceptions=True)
    if not registry:
        domain_data.pop(_ENTRY_DELAYED_TASKS, None)


async def _migrate_db_remove_default_panel_group(data_manager: "DataManager") -> bool:
    """V16 Migration: Remove obsolete 'Default' panel group from database. @zara

    Since V13, panel groups must be explicitly named. Pre-V13 installations may
    still have a 'Default' group that can contaminate forecasts and calibration.

    This migration uses DatabaseManager instead of JSON files.

    Returns:
        True if any changes were made, False if already clean.
    """
    changes_made = False

    try:
        db = data_manager._db_manager

        # Clean physics_calibration_groups @zara
        result = await db.fetchone(
            "SELECT COUNT(*) FROM physics_calibration_groups WHERE group_name = 'Default'"
        )
        if result and result[0] > 0:
            await db.execute(
                "DELETE FROM physics_calibration_groups WHERE group_name = 'Default'"
            )
            await db.execute(
                "DELETE FROM physics_calibration_hourly WHERE group_name = 'Default'"
            )
            await db.execute(
                "DELETE FROM physics_calibration_buckets WHERE group_name = 'Default'"
            )
            await db.execute(
                "DELETE FROM physics_calibration_bucket_hourly WHERE group_name = 'Default'"
            )
            _LOGGER.info("V16 Migration: Removed 'Default' from physics calibration tables")
            changes_made = True

        # Clean physics_calibration_history @zara
        result = await db.fetchone(
            "SELECT COUNT(*) FROM physics_calibration_history WHERE group_name = 'Default'"
        )
        if result and result[0] > 0:
            await db.execute(
                "DELETE FROM physics_calibration_history WHERE group_name = 'Default'"
            )
            _LOGGER.info("V16 Migration: Removed 'Default' from calibration history")
            changes_made = True

        if changes_made:
            _LOGGER.info("V16 Migration: 'Default' panel group cleanup completed")
        else:
            _LOGGER.debug("V16 Migration: No 'Default' panel group found - data already clean")

    except Exception as e:
        _LOGGER.warning(f"V16 Migration failed (non-critical): {e}")

    return changes_made


# ---------------------------------------------------------------------------
# Panel Group Migration System — Fingerprint-based Matching @zara
# ---------------------------------------------------------------------------

_ALL_GROUP_TABLES = [
    ("physics_calibration_groups", "group_name"),
    ("physics_calibration_hourly", "group_name"),
    ("physics_calibration_buckets", "group_name"),
    ("physics_calibration_bucket_hourly", "group_name"),
    ("physics_calibration_axis", "group_name"),
    ("physics_calibration_bucket_axis", "group_name"),
    ("physics_calibration_history", "group_name"),
    ("sun_position_shadow_sample", "group_name"),
    ("sun_position_shadow", "group_name"),
    ("sun_position_shadow_archive", "group_name"),
    ("physics_global_factor_daily", "group_name"),
    ("ensemble_group_weights", "group_name"),
    ("group_method_performance", "group_name"),
    ("shadow_pattern_hourly", "group_name"),
    ("shadow_pattern_seasonal", "group_name"),
    ("shadow_learning_history", "group_name"),
    ("shadow_detection_groups", "group_name"),
    ("prediction_panel_groups", "group_name"),
    ("panel_group_daily_cache", "group_name"),
    ("panel_group_daily_hourly", "group_name"),
    ("panel_group_sensor_state", "group_name"),
    ("snow_tracking_groups", "group_name"),
    ("astronomy_cache_panel_groups", "group_name"),
    ("hourly_panel_group_accuracy", "group_name"),
    ("multi_day_hourly_forecast_panels", "group_name"),
    ("drift_metrics_rolling", "scope"),
    ("drift_metrics_bucket", "scope"),
    ("drift_events", "scope"),
    ("drift_cusum_state", "scope"),
]
_TEMP_GROUP_GLOB = "__pgm_temp_*__"


@dataclass
class _GroupRename:
    old_name: str
    new_name: str


@dataclass
class _GroupDonor:
    donor_name: str
    new_name: str
    capacity_ratio: float


@dataclass
class _MigrationPlan:
    renames: list[_GroupRename] = field(default_factory=list)
    donors: list[_GroupDonor] = field(default_factory=list)
    new_groups: list[str] = field(default_factory=list)
    removed_groups: list[str] = field(default_factory=list)
    ai_invalidation_required: bool = False

    @property
    def has_changes(self) -> bool:
        return bool(
            any(r.old_name != r.new_name for r in self.renames)
            or self.donors or self.new_groups or self.removed_groups
        )

    @property
    def needs_ai_invalidation(self) -> bool:
        return self.ai_invalidation_required


def _orientation_match(a: dict, b: dict, tol: float = 0.5) -> bool:
    az_a = float(a.get("azimuth", a.get(CONF_PANEL_GROUP_AZIMUTH, 180.0)) or 180.0)
    az_b = float(b.get("azimuth", b.get(CONF_PANEL_GROUP_AZIMUTH, 180.0)) or 180.0)
    tl_a = float(a.get("tilt", a.get(CONF_PANEL_GROUP_TILT, 30.0)) or 30.0)
    tl_b = float(b.get("tilt", b.get(CONF_PANEL_GROUP_TILT, 30.0)) or 30.0)

    az_diff = abs(((az_a - az_b + 180.0) % 360.0) - 180.0)
    tilt_diff = abs(tl_a - tl_b)

    az_tol = max(tol, max(abs(az_a), abs(az_b), 1.0) * 0.05)
    tilt_tol = max(tol, max(abs(tl_a), abs(tl_b), 1.0) * 0.05)

    return az_diff <= az_tol and tilt_diff <= tilt_tol


def _get_power(g: dict) -> float:
    for key in (CONF_PANEL_GROUP_POWER, "power_wp", "capacity_wp", "peak_power_wp"):
        try:
            value = float(g.get(key) or 0.0)
        except (TypeError, ValueError):
            value = 0.0
        if value > 0:
            return value

    for key in ("capacity_kwp", "kwp", "power_kwp"):
        try:
            value = float(g.get(key) or 0.0)
        except (TypeError, ValueError):
            value = 0.0
        if value > 0:
            return value * 1000.0

    return 0.0


def _get_name(g: dict) -> str:
    return g.get("name", g.get(CONF_PANEL_GROUP_NAME, ""))



def _power_ratio(a: dict, b: dict) -> float | None:
    a_pw = _get_power(a)
    b_pw = _get_power(b)
    if a_pw <= 0 or b_pw <= 0:
        return None
    hi = max(a_pw, b_pw)
    lo = min(a_pw, b_pw)
    return lo / hi if hi > 0 else None


def _scaled_count(value: float | int | None, ratio: float) -> int:
    if value is None:
        return 0
    try:
        numeric = float(value)
    except (TypeError, ValueError):
        return 0
    scaled = numeric * min(max(ratio, 0.0), 1.0)
    return max(1, int(round(scaled))) if numeric > 0 and ratio > 0 else 0


def _scaled_confidence(value: float | None, ratio: float) -> float:
    if value is None:
        return 0.0
    try:
        numeric = float(value)
    except (TypeError, ValueError):
        return 0.0
    return max(0.0, min(1.0, numeric * min(max(ratio, 0.0), 1.0)))


def _match_score(old_group: dict, new_group: dict) -> tuple[float, float, float, int]:
    old_az = float(old_group.get("azimuth", old_group.get(CONF_PANEL_GROUP_AZIMUTH, 180.0)) or 180.0)
    new_az = float(new_group.get("azimuth", new_group.get(CONF_PANEL_GROUP_AZIMUTH, 180.0)) or 180.0)
    old_tilt = float(old_group.get("tilt", old_group.get(CONF_PANEL_GROUP_TILT, 30.0)) or 30.0)
    new_tilt = float(new_group.get("tilt", new_group.get(CONF_PANEL_GROUP_TILT, 30.0)) or 30.0)

    az_diff = abs(((old_az - new_az + 180.0) % 360.0) - 180.0)
    tilt_diff = abs(old_tilt - new_tilt)
    ratio = _power_ratio(old_group, new_group)
    power_penalty = 1.0 - ratio if ratio is not None else 0.5
    return (az_diff + tilt_diff, power_penalty, abs(_get_power(old_group) - _get_power(new_group)), 0)


def _requires_ai_invalidation(old_groups: list[dict], new_groups: list[dict]) -> bool:
    if len(old_groups) != len(new_groups):
        return True

    for old_group, new_group in zip(old_groups, new_groups):
        if not _orientation_match(old_group, new_group):
            return True
        ratio = _power_ratio(old_group, new_group)
        if ratio is not None and ratio < 0.95:
            return True

    return False


async def _load_old_config_from_db(db) -> list[dict]:
    try:
        rows = await db.fetchall(
            "SELECT group_name, power_wp, azimuth, tilt "
            "FROM panel_group_config_snapshot ORDER BY group_name"
        )
        if rows:
            return [
                {"name": r[0], "power_wp": r[1], "azimuth": r[2],
                 "tilt": r[3]}
                for r in rows
            ]
    except Exception:
        pass

    rows = await db.fetchall(
        "SELECT group_name, power_kwp, azimuth_deg, tilt_deg "
        "FROM astronomy_cache_panel_groups "
        "WHERE cache_date = (SELECT MAX(cache_date) FROM astronomy_cache_panel_groups) "
        "GROUP BY group_name ORDER BY group_name"
    )
    if rows:
        return [
            {"name": r[0], "power_wp": r[1] * 1000.0, "azimuth": r[2],
             "tilt": r[3]}
            for r in rows
        ]

    rows = await db.fetchall(
        "SELECT group_name FROM physics_calibration_groups ORDER BY group_name"
    )
    if rows:
        return [
            {"name": r[0], "power_wp": 0.0, "azimuth": 0.0,
             "tilt": 0.0}
            for r in rows
        ]

    return []


def _match_groups(old_groups: list[dict], new_groups: list[dict]) -> _MigrationPlan:
    plan = _MigrationPlan()
    plan.ai_invalidation_required = _requires_ai_invalidation(old_groups, new_groups)
    unmatched_old = set(range(len(old_groups)))
    unmatched_new = set(range(len(new_groups)))

    # Pass 1: Geometry-first 1:1 match. Power is a plausibility check,
    # sensor is only a weak tie-breaker because inverters/sensor entities can change.
    for ni in list(unmatched_new):
        best_oi, best_score = None, None
        for oi in unmatched_old:
            if not _orientation_match(old_groups[oi], new_groups[ni]):
                continue
            score = _match_score(old_groups[oi], new_groups[ni])
            if best_score is None or score < best_score:
                best_oi, best_score = oi, score
        if best_oi is not None:
            plan.renames.append(_GroupRename(
                old_name=_get_name(old_groups[best_oi]),
                new_name=_get_name(new_groups[ni]),
            ))
            unmatched_old.discard(best_oi)
            unmatched_new.discard(ni)

    # Pass 2: Split detection (one old → multiple new, same orientation)
    for oi in list(unmatched_old):
        candidates = [
            ni for ni in unmatched_new
            if _orientation_match(old_groups[oi], new_groups[ni])
        ]
        if not candidates:
            continue
        old_pw = _get_power(old_groups[oi])
        best_ni = min(
            candidates,
            key=lambda ni: abs(_get_power(new_groups[ni]) - old_pw),
        )
        plan.renames.append(_GroupRename(
            old_name=_get_name(old_groups[oi]),
            new_name=_get_name(new_groups[best_ni]),
        ))
        unmatched_old.discard(oi)
        unmatched_new.discard(best_ni)
        for ni in candidates:
            if ni == best_ni or ni not in unmatched_new:
                continue
            new_pw = _get_power(new_groups[ni])
            ratio = new_pw / old_pw if old_pw > 0 else 1.0
            plan.donors.append(_GroupDonor(
                donor_name=_get_name(old_groups[oi]),
                new_name=_get_name(new_groups[ni]),
                capacity_ratio=ratio,
            ))
            unmatched_new.discard(ni)

    # Pass 3: Remaining new groups — find best donor by nearest compatible orientation
    for ni in sorted(unmatched_new):
        best_donor = None
        best_score = None
        ng = new_groups[ni]
        for og in old_groups:
            if not _orientation_match(og, ng, tol=5.0):
                continue
            score = _match_score(og, ng)
            if best_score is None or score < best_score:
                best_donor, best_score = og, score
        if best_donor:
            donor_pw = _get_power(best_donor)
            new_pw = _get_power(ng)
            ratio = new_pw / donor_pw if donor_pw > 0 else 1.0
            plan.donors.append(_GroupDonor(
                donor_name=_get_name(best_donor),
                new_name=_get_name(ng),
                capacity_ratio=ratio,
            ))
        else:
            plan.new_groups.append(_get_name(ng))

    for oi in sorted(unmatched_old):
        plan.removed_groups.append(_get_name(old_groups[oi]))

    return plan


def _normalised_group_config(g: dict) -> dict:
    return {
        "name": str(_get_name(g) or ""),
        "power_wp": round(float(_get_power(g) or 0.0), 3),
        "azimuth": round(float(g.get("azimuth", g.get(CONF_PANEL_GROUP_AZIMUTH, 180.0)) or 180.0), 3),
        "tilt": round(float(g.get("tilt", g.get(CONF_PANEL_GROUP_TILT, 30.0)) or 30.0), 3),
    }


def _hash_payload(prefix: str, payload: Any) -> str:
    raw = json.dumps(payload, sort_keys=True, separators=(",", ":"))
    return f"{prefix}_{hashlib.sha1(raw.encode('utf-8')).hexdigest()[:16]}"


def _group_signature(g: dict) -> str:
    return json.dumps(_normalised_group_config(g), sort_keys=True, separators=(",", ":"))


def _topology_hash(groups: list[dict]) -> str:
    payload = [_normalised_group_config(g) for g in sorted(groups, key=_get_name)]
    return _hash_payload("pgt", payload)


def _new_group_uid(g: dict) -> str:
    return _hash_payload("pgg", _normalised_group_config(g))


def _new_lineage_uid(g: dict) -> str:
    cfg = _normalised_group_config(g)
    payload = {
        "name": cfg["name"],
        "azimuth": cfg["azimuth"],
        "tilt": cfg["tilt"],
    }
    return _hash_payload("pgl", payload)


async def _load_active_topology_epoch(db) -> Optional[dict]:
    row = await db.fetchone(
        "SELECT epoch_id, topology_hash FROM panel_group_config_epochs "
        "WHERE valid_to IS NULL ORDER BY valid_from DESC, epoch_id DESC LIMIT 1"
    )
    if not row:
        return None
    return {"epoch_id": row[0], "topology_hash": row[1]}


async def _load_active_lineages(db) -> dict[str, str]:
    active = await _load_active_topology_epoch(db)
    if not active:
        return {}
    rows = await db.fetchall(
        "SELECT display_name, group_lineage_uid "
        "FROM panel_group_config_epoch_groups WHERE epoch_id = ?",
        (active["epoch_id"],),
    )
    return {row[0]: row[1] for row in rows}


def _lineage_map_for_new_epoch(
    groups: list[dict],
    plan: Optional[_MigrationPlan],
    previous_lineages: dict[str, str],
) -> dict[str, str]:
    if not plan:
        return {
            _get_name(group): previous_lineages.get(_get_name(group), _new_lineage_uid(group))
            for group in groups
        }

    donor_names = {donor.donor_name for donor in plan.donors}
    removed_names = set(plan.removed_groups)
    rename_source_by_target = {rename.new_name: rename.old_name for rename in plan.renames}
    lineages: dict[str, str] = {}

    for group in groups:
        name = _get_name(group)
        old_name = rename_source_by_target.get(name, name)
        can_preserve = (
            old_name not in donor_names
            and old_name not in removed_names
            and old_name in previous_lineages
        )
        lineages[name] = previous_lineages[old_name] if can_preserve else _new_lineage_uid(group)

    return lineages


async def _save_config_epoch(
    db,
    groups: list[dict],
    plan: Optional[_MigrationPlan],
    reason: str,
) -> None:
    topology_hash = _topology_hash(groups)
    active = await _load_active_topology_epoch(db)
    if active and active["topology_hash"] == topology_hash:
        return

    previous_lineages = await _load_active_lineages(db)
    lineage_by_name = _lineage_map_for_new_epoch(groups, plan, previous_lineages)
    now = dt_util.now().isoformat()

    async with db.transaction():
        if active:
            await db.execute(
                "UPDATE panel_group_config_epochs SET valid_to = ? WHERE epoch_id = ?",
                (now, active["epoch_id"]),
                auto_commit=False,
            )
        await db.execute(
            "INSERT INTO panel_group_config_epochs (topology_hash, valid_from, reason) "
            "VALUES (?, ?, ?)",
            (topology_hash, now, reason),
            auto_commit=False,
        )
        epoch_row = await db.fetchone(
            "SELECT epoch_id FROM panel_group_config_epochs WHERE topology_hash = ? "
            "AND valid_from = ? ORDER BY epoch_id DESC LIMIT 1",
            (topology_hash, now),
        )
        if not epoch_row:
            raise RuntimeError("Failed to create panel group topology epoch")
        epoch_id = epoch_row[0]
        for group in groups:
            name = _get_name(group)
            cfg = _normalised_group_config(group)
            await db.execute(
                "INSERT INTO panel_group_config_epoch_groups "
                "(epoch_id, group_uid, group_lineage_uid, display_name, power_wp, "
                "azimuth, tilt, energy_sensor, group_signature, is_active) "
                "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, TRUE)",
                (
                    epoch_id,
                    _new_group_uid(group),
                    lineage_by_name.get(name, _new_lineage_uid(group)),
                    name,
                    cfg["power_wp"],
                    cfg["azimuth"],
                    cfg["tilt"],
                    None,
                    _group_signature(group),
                ),
                auto_commit=False,
            )

    _LOGGER.info(
        "Panel Group Topology: epoch %s active (%s, %d groups)",
        topology_hash,
        reason,
        len(groups),
    )


async def _copy_calibration_from_donor(
    db, donor_name: str, target_name: str, capacity_ratio: float
) -> None:
    scaled_ratio = min(max(capacity_ratio, 0.0), 1.0)
    donor_cal = await db.fetchone(
        "SELECT global_factor, sample_count, confidence, "
        "rearm_learning_days, rearm_pending_factor "
        "FROM physics_calibration_groups WHERE group_name = ?",
        (donor_name,),
    )
    if donor_cal:
        # Rearm is a learning generation, not a sample count: copy it as-is.
        # NULL stays NULL, so a donor without an open rearm does not start one.
        await db.execute(
            "INSERT OR IGNORE INTO physics_calibration_groups "
            "(group_name, global_factor, sample_count, confidence, "
            "rearm_learning_days, rearm_pending_factor) "
            "VALUES (?, ?, ?, ?, ?, ?)",
            (
                target_name,
                donor_cal[0],
                _scaled_count(donor_cal[1], scaled_ratio),
                _scaled_confidence(donor_cal[2], scaled_ratio),
                donor_cal[3],
                donor_cal[4],
            ),
        )

    await db.execute(
        "INSERT OR IGNORE INTO physics_calibration_hourly (group_name, hour, factor) "
        "SELECT ?, hour, factor FROM physics_calibration_hourly WHERE group_name = ?",
        (target_name, donor_name),
    )
    await db.execute(
        "INSERT OR IGNORE INTO physics_calibration_buckets "
        "(group_name, bucket_name, global_factor, sample_count, confidence) "
        "SELECT ?, bucket_name, global_factor, "
        "MAX(0, CAST(ROUND(sample_count * ?) AS INTEGER)), confidence * ? "
        "FROM physics_calibration_buckets WHERE group_name = ?",
        (target_name, scaled_ratio, scaled_ratio, donor_name),
    )
    await db.execute(
        "INSERT OR IGNORE INTO physics_calibration_bucket_hourly "
        "(group_name, bucket_name, hour, factor) "
        "SELECT ?, bucket_name, hour, factor "
        "FROM physics_calibration_bucket_hourly WHERE group_name = ?",
        (target_name, donor_name),
    )
    await db.execute(
        "INSERT OR IGNORE INTO ensemble_group_weights "
        "(group_name, cloud_bucket, hour_bucket, lstm_weight, ridge_weight, "
        "lstm_mae, ridge_mae, sample_count, last_updated, season) "
        "SELECT ?, cloud_bucket, hour_bucket, lstm_weight, ridge_weight, "
        "lstm_mae, ridge_mae, MAX(0, CAST(ROUND(sample_count * ?) AS INTEGER)), last_updated, season "
        "FROM ensemble_group_weights WHERE group_name = ?",
        (target_name, scaled_ratio, donor_name),
    )
    await db.execute(
        "INSERT OR IGNORE INTO shadow_pattern_hourly "
        "(group_name, hour, shadow_occurrence_rate, avg_shadow_percent, "
        "std_dev_shadow_percent, pct_weather_clouds, pct_building_tree, "
        "pct_low_sun, pct_other, pattern_type, confidence, sample_count, "
        "shadow_days, clear_days, first_learned, last_updated) "
        "SELECT ?, hour, shadow_occurrence_rate, avg_shadow_percent, "
        "std_dev_shadow_percent, pct_weather_clouds, pct_building_tree, "
        "pct_low_sun, pct_other, pattern_type, confidence * ?, "
        "MAX(0, CAST(ROUND(sample_count * ?) AS INTEGER)), "
        "MAX(0, CAST(ROUND(shadow_days * ?) AS INTEGER)), "
        "MAX(0, CAST(ROUND(clear_days * ?) AS INTEGER)), first_learned, last_updated "
        "FROM shadow_pattern_hourly WHERE group_name = ?",
        (target_name, scaled_ratio, scaled_ratio, scaled_ratio, scaled_ratio, donor_name),
    )
    await db.execute(
        "INSERT OR IGNORE INTO shadow_pattern_seasonal "
        "(group_name, month, hour, shadow_occurrence_rate, avg_shadow_percent, "
        "std_dev_shadow_percent, dominant_cause, sample_count, shadow_days, "
        "confidence, last_updated) "
        "SELECT ?, month, hour, shadow_occurrence_rate, avg_shadow_percent, "
        "std_dev_shadow_percent, dominant_cause, "
        "MAX(0, CAST(ROUND(sample_count * ?) AS INTEGER)), "
        "MAX(0, CAST(ROUND(shadow_days * ?) AS INTEGER)), "
        "confidence * ?, last_updated "
        "FROM shadow_pattern_seasonal WHERE group_name = ?",
        (target_name, scaled_ratio, scaled_ratio, scaled_ratio, donor_name),
    )
    await db.execute(
        "INSERT OR IGNORE INTO group_method_performance "
        "(group_name, cloud_bucket, hour_bucket, season, physics_mae, ai_mae, "
        "lstm_mae, ridge_mae, blend_mae, best_method, ai_advantage_factor, "
        "sample_count, last_updated) "
        "SELECT ?, cloud_bucket, hour_bucket, season, physics_mae, ai_mae, "
        "lstm_mae, ridge_mae, blend_mae, best_method, ai_advantage_factor, "
        "MAX(0, CAST(ROUND(sample_count * ?) AS INTEGER)), last_updated "
        "FROM group_method_performance WHERE group_name = ?",
        (target_name, scaled_ratio, donor_name),
    )


async def _initialize_group_defaults(db, group_name: str, tilt: float) -> None:
    await db.execute(
        "INSERT OR IGNORE INTO physics_calibration_groups "
        "(group_name, global_factor, sample_count, confidence, "
        "rearm_learning_days, rearm_pending_factor) "
        "VALUES (?, 1.0, 0, 0.0, NULL, NULL)",
        (group_name,),
    )
    await db.execute(
        "INSERT OR IGNORE INTO snow_tracking_groups (group_name, tilt_deg) VALUES (?, ?)",
        (group_name, tilt),
    )


async def _invalidate_ai_models(db) -> None:
    for table in ("ai_lstm_weights", "ai_lstm_meta",
                  "ai_ridge_weights", "ai_ridge_meta", "ai_ridge_normalization",
                  "ai_seasonal_archive_weights", "ai_seasonal_archive_meta"):
        try:
            await db.execute(f"DELETE FROM {table}")
        except Exception:
            pass
    try:
        await db.execute("UPDATE ai_learned_weights_meta SET active_model = 'none'")
    except Exception:
        pass
    _LOGGER.info("Panel Group Migration: AI models invalidated — retraining at next cycle")


async def _save_config_snapshot(db, groups: list[dict]) -> None:
    async with db.transaction():
        await db.execute("DELETE FROM panel_group_config_snapshot", auto_commit=False)
        for g in groups:
            await db.execute(
                "INSERT INTO panel_group_config_snapshot "
                "(group_name, power_wp, azimuth, tilt, energy_sensor) VALUES (?, ?, ?, ?, ?)",
                (g["name"], g.get("power_wp", 0.0), g.get("azimuth", 180.0),
                 g.get("tilt", 30.0), None),
                auto_commit=False,
            )


async def _sync_current_panel_group_prediction_rows(db, groups: list[dict]) -> int:
    normalized_groups = [_normalised_group_config(group) for group in groups]
    normalized_groups = [group for group in normalized_groups if group["name"]]
    if not normalized_groups:
        return 0

    total_power_wp = sum(group["power_wp"] for group in normalized_groups)
    if total_power_wp <= 0:
        return 0

    today = dt_util.now().date()
    end_date = today + timedelta(days=2)
    expected_names = {group["name"] for group in normalized_groups}

    rows = await db.fetchall(
        """SELECT prediction_id, prediction_kwh
           FROM hourly_predictions
           WHERE target_date BETWEEN ? AND ?
           ORDER BY target_date, target_hour""",
        (today.isoformat(), end_date.isoformat()),
    )
    if not rows:
        return 0

    topology_by_group = {}
    for group in normalized_groups:
        topology_by_group[group["name"]] = await db.get_active_panel_group_topology_meta(
            group["name"]
        )

    changed_rows = 0
    async with db.transaction():
        for prediction_id, prediction_kwh in rows:
            existing_rows = await db.fetchall(
                """SELECT group_name
                   FROM prediction_panel_groups
                   WHERE prediction_id = ?""",
                (prediction_id,),
            )
            existing_names = {row[0] for row in existing_rows}
            if existing_names == expected_names:
                continue

            prediction_total = float(prediction_kwh or 0.0)
            for group in normalized_groups:
                group_name = group["name"]
                group_prediction = (
                    prediction_total * group["power_wp"] / total_power_wp
                    if prediction_total > 0
                    else 0.0
                )
                topology = topology_by_group.get(group_name, {})
                await db.execute(
                    """INSERT INTO prediction_panel_groups
                       (prediction_id, group_name, prediction_kwh, raw_physics_kwh,
                        config_epoch_id, group_uid, group_lineage_uid, power_wp_at_prediction)
                       VALUES (?, ?, ?, NULL, ?, ?, ?, ?)
                       ON CONFLICT(prediction_id, group_name) DO UPDATE SET
                           prediction_kwh = excluded.prediction_kwh,
                           config_epoch_id = excluded.config_epoch_id,
                           group_uid = excluded.group_uid,
                           group_lineage_uid = excluded.group_lineage_uid,
                           power_wp_at_prediction = excluded.power_wp_at_prediction""",
                    (
                        prediction_id,
                        group_name,
                        round(group_prediction, 4),
                        topology.get("config_epoch_id"),
                        topology.get("group_uid"),
                        topology.get("group_lineage_uid"),
                        topology.get("power_wp_at_prediction"),
                    ),
                    auto_commit=False,
                )

            await db.execute(
                """UPDATE hourly_predictions
                   SET has_panel_group_predictions = TRUE
                   WHERE prediction_id = ?""",
                (prediction_id,),
                auto_commit=False,
            )
            changed_rows += 1

    if changed_rows:
        _LOGGER.info(
            "Panel Group Topology: synchronized %d active forecast hours to %d configured groups",
            changed_rows,
            len(normalized_groups),
        )
    return changed_rows


async def _get_existing_group_tables(db) -> list[tuple[str, str]]:
    existing = []
    for table, column in _ALL_GROUP_TABLES:
        columns = await db.fetchall(f"PRAGMA table_info({table})")
        if any(row[1] == column for row in columns):
            existing.append((table, column))
    return existing


async def _cleanup_temporary_panel_group_rows(
    db, group_tables: Optional[list[tuple[str, str]]] = None
) -> int:
    tables = group_tables
    if tables is None:
        tables = await _get_existing_group_tables(db)

    removed_rows = 0
    for table, column in tables:
        row = await db.fetchone(
            f"SELECT COUNT(*) FROM {table} WHERE {column} GLOB ?",
            (_TEMP_GROUP_GLOB,),
        )
        count = int(row[0] or 0) if row else 0
        if not count:
            continue
        await db.execute(
            f"DELETE FROM {table} WHERE {column} GLOB ?",
            (_TEMP_GROUP_GLOB,),
            auto_commit=False,
        )
        removed_rows += count
    return removed_rows


async def _execute_migration(db, plan: _MigrationPlan, new_groups_config: list[dict]) -> None:
    await db.execute("PRAGMA foreign_keys = OFF")
    try:
        group_tables = await _get_existing_group_tables(db)
        async with db.transaction():
            await _cleanup_temporary_panel_group_rows(db, group_tables)

            renames_needed = [r for r in plan.renames if r.old_name != r.new_name]
            if renames_needed:
                for idx, rename in enumerate(renames_needed):
                    temp_name = f"__pgm_temp_{idx}__"
                    for table, col in group_tables:
                        await db.execute(
                            f"UPDATE {table} SET {col} = ? WHERE {col} = ?",
                            (temp_name, rename.old_name),
                            auto_commit=False,
                        )
                for idx, rename in enumerate(renames_needed):
                    temp_name = f"__pgm_temp_{idx}__"
                    for table, col in group_tables:
                        await db.execute(
                            f"UPDATE OR IGNORE {table} SET {col} = ? WHERE {col} = ?",
                            (rename.new_name, temp_name),
                            auto_commit=False,
                        )
                    _LOGGER.info(
                        "Panel Group Migration: renamed '%s' → '%s'",
                        rename.old_name, rename.new_name,
                    )

            discarded_conflicts = await _cleanup_temporary_panel_group_rows(
                db, group_tables
            )
            if discarded_conflicts:
                _LOGGER.warning(
                    "Panel Group Migration: discarded %d conflicting stale group rows",
                    discarded_conflicts,
                )

            for donor in plan.donors:
                await _copy_calibration_from_donor(
                    db, donor.donor_name, donor.new_name, donor.capacity_ratio
                )
                cfg = next(
                    (g for g in new_groups_config if g.get("name") == donor.new_name), {}
                )
                tilt = cfg.get("tilt", cfg.get(CONF_PANEL_GROUP_TILT, 30.0))
                await db.execute(
                    "INSERT OR IGNORE INTO snow_tracking_groups (group_name, tilt_deg) VALUES (?, ?)",
                    (donor.new_name, tilt),
                    auto_commit=False,
                )
                _LOGGER.info(
                    "Panel Group Migration: '%s' from donor '%s' (ratio=%.2f)",
                    donor.new_name, donor.donor_name, donor.capacity_ratio,
                )

            for name in plan.new_groups:
                cfg = next((g for g in new_groups_config if g.get("name") == name), {})
                tilt = cfg.get("tilt", cfg.get(CONF_PANEL_GROUP_TILT, 30.0))
                await _initialize_group_defaults(db, name, tilt)
                _LOGGER.info("Panel Group Migration: '%s' created with defaults", name)

            for name in plan.removed_groups:
                for table, col in group_tables:
                    await db.execute(
                        f"DELETE FROM {table} WHERE {col} = ?",
                        (name,),
                        auto_commit=False,
                    )
                _LOGGER.info("Panel Group Migration: '%s' removed", name)
    finally:
        await db.execute("PRAGMA foreign_keys = ON")


async def _migrate_panel_groups(
    data_manager: "DataManager", panel_groups: list[dict]
) -> dict:
    result = {"renamed": [], "donor": [], "new": [], "removed": [], "ai_reset": False}

    try:
        db = data_manager._db_manager
        async with db.transaction():
            stale_temp_rows = await _cleanup_temporary_panel_group_rows(db)
        if stale_temp_rows:
            _LOGGER.warning(
                "Panel Group Migration: repaired %d temporary rows from an incomplete migration",
                stale_temp_rows,
            )

        new_config = []
        for g in panel_groups:
            new_config.append({
                "name": g.get(CONF_PANEL_GROUP_NAME, ""),
                "power_wp": _get_power(g),
                "azimuth": g.get(CONF_PANEL_GROUP_AZIMUTH, 180.0),
                "tilt": g.get(CONF_PANEL_GROUP_TILT, 30.0),
            })

        old_config = await _load_old_config_from_db(db)

        if not old_config:
            _LOGGER.info(
                "Panel Group Migration: first setup — initializing %d groups",
                len(new_config),
            )
            for g in new_config:
                await _initialize_group_defaults(db, g["name"], g["tilt"])
                result["new"].append(g["name"])
            await _save_config_epoch(db, new_config, None, "initial_setup")
            await _save_config_snapshot(db, new_config)
            await _sync_current_panel_group_prediction_rows(db, new_config)
            return result

        plan = _match_groups(old_config, new_config)

        if not plan.has_changes:
            _LOGGER.debug("Panel Group Migration: no changes detected")
            await _save_config_epoch(db, new_config, None, "snapshot_bootstrap")
            await _save_config_snapshot(db, new_config)
            await _sync_current_panel_group_prediction_rows(db, new_config)
            return result

        for r in plan.renames:
            if r.old_name != r.new_name:
                _LOGGER.info(
                    "Panel Group Migration Plan: RENAME '%s' → '%s'",
                    r.old_name, r.new_name,
                )
        for d in plan.donors:
            _LOGGER.info(
                "Panel Group Migration Plan: DONOR '%s' → '%s' (ratio=%.2f)",
                d.donor_name, d.new_name, d.capacity_ratio,
            )
        for n in plan.new_groups:
            _LOGGER.info("Panel Group Migration Plan: NEW '%s'", n)
        for r in plan.removed_groups:
            _LOGGER.info("Panel Group Migration Plan: REMOVE '%s'", r)

        await _execute_migration(db, plan, new_config)

        if plan.needs_ai_invalidation:
            await _invalidate_ai_models(db)
            result["ai_reset"] = True

        await db.execute("DELETE FROM astronomy_cache_panel_groups")

        await _save_config_epoch(db, new_config, plan, "configuration_changed")
        await _save_config_snapshot(db, new_config)
        await _sync_current_panel_group_prediction_rows(db, new_config)

        result["renamed"] = [
            f"{r.old_name}→{r.new_name}"
            for r in plan.renames if r.old_name != r.new_name
        ]
        result["donor"] = [
            f"{d.donor_name}→{d.new_name}" for d in plan.donors
        ]
        result["new"] = plan.new_groups
        result["removed"] = plan.removed_groups

        _LOGGER.info(
            "Panel Group Migration completed: %d renamed, %d donor, %d new, %d removed",
            len(result["renamed"]), len(result["donor"]),
            len(result["new"]), len(result["removed"]),
        )

    except Exception as e:
        _LOGGER.warning("Panel Group Migration failed (non-critical): %s", e, exc_info=True)

    return result


async def setup_file_logging(hass: HomeAssistant) -> None:
    """Setup non-blocking file logging using QueueHandler. @zara

    Prevents duplicate handlers on reload by checking initialization state.
    """
    global _log_queue_listener, _log_queue_handler, _log_forward_handler, _logging_initialized

    if _logging_initialized and _log_queue_listener is not None:
        _LOGGER.debug("File logging already initialized - skipping (prevents duplicate handlers)")
        return

    dev_active = bool(get_dev_mode(hass).get("active"))
    log_level = logging.DEBUG if dev_active else logging.INFO

    def _setup_logging_sync():
        """Synchronous file operations - runs in executor. @zara"""
        global _log_queue_listener, _log_queue_handler, _log_forward_handler, _logging_initialized

        try:
            integration_logger = logging.getLogger(__package__)

            # Remove any existing QueueHandlers to prevent accumulation @zara
            existing_queue_handlers = [
                h for h in integration_logger.handlers
                if isinstance(h, QueueHandler) or isinstance(h, _WarningToParentHandler)
            ]
            for handler in existing_queue_handlers:
                _LOGGER.debug(f"Removing existing QueueHandler: {handler}")
                integration_logger.removeHandler(handler)

            log_dir = Path(hass.config.path("solar_forecast_ml/logs"))
            log_dir.mkdir(parents=True, exist_ok=True)

            log_file = log_dir / "solar_forecast_ml.log"
            file_handler = RotatingFileHandler(
                log_file,
                maxBytes=10 * 1024 * 1024,
                backupCount=5,
                encoding="utf-8",
            )
            file_handler.setLevel(log_level)

            formatter = logging.Formatter(
                "%(asctime)s - %(name)s - %(levelname)s - %(message)s",
                datefmt="%Y-%m-%d %H:%M:%S",
            )
            file_handler.setFormatter(formatter)

            log_queue: queue.Queue = queue.Queue(-1)

            _log_queue_handler = QueueHandler(log_queue)
            _log_queue_handler.setLevel(log_level)

            _log_queue_listener = QueueListener(
                log_queue,
                file_handler,
                respect_handler_level=True,
            )
            _log_queue_listener.start()

            atexit.register(_stop_queue_listener)

            integration_logger.addHandler(_log_queue_handler)
            _log_forward_handler = _WarningToParentHandler()
            _log_forward_handler.setLevel(logging.WARNING)
            integration_logger.addHandler(_log_forward_handler)
            integration_logger.setLevel(log_level)
            integration_logger.propagate = False

            _logging_initialized = True

            return str(log_file)

        except Exception as e:
            _LOGGER.error(f"Failed to setup file logging: {e}", exc_info=True)
            return None

    loop = asyncio.get_running_loop()
    log_file = await loop.run_in_executor(None, _setup_logging_sync)

    if log_file:
        _LOGGER.info(f"File logging enabled (non-blocking): {log_file}")


def _stop_queue_listener() -> None:
    """Stop the queue listener on shutdown. @zara"""
    global _log_queue_listener, _log_queue_handler, _log_forward_handler, _logging_initialized

    if _log_queue_handler is not None or _log_forward_handler is not None:
        try:
            integration_logger = logging.getLogger(__package__)
            if _log_queue_handler is not None:
                integration_logger.removeHandler(_log_queue_handler)
                _log_queue_handler = None
            if _log_forward_handler is not None:
                integration_logger.removeHandler(_log_forward_handler)
                _log_forward_handler = None
        except Exception:
            pass

    if _log_queue_listener is not None:
        try:
            _log_queue_listener.stop()
            _log_queue_listener = None
        except Exception:
            pass

    _logging_initialized = False


async def async_setup(hass: HomeAssistant, config: ConfigType) -> bool:
    """Set up the Solar Forecast ML integration. @zara"""
    from .core.database_service import (
        async_setup_database_service,
        async_shutdown_database_service,
    )

    hass.data.setdefault(DOMAIN, {})
    await async_setup_database_service(
        hass,
        bootstrap_schema=False,
        defer_start=True,
    )

    async def _handle_home_assistant_stop(_event: Event) -> None:
        # Running workflows end first: on a closing database their reads come
        # back empty and would be taken for missing data.
        await _async_stop_scheduled_work(hass)
        await async_shutdown_database_service(hass)

    hass.bus.async_listen_once(EVENT_HOMEASSISTANT_STOP, _handle_home_assistant_stop)
    return True


def _startup_banner(mode_str: str) -> list[str]:
    """Greeting box logged first thing at every start; width follows the longest line."""
    lines = [
        "  SOLAR FORECAST ML — the first local AI-Attention Transformer for HA, built by zara-toorox",
        f"  Version {VERSION} · Mode: {mode_str}",
        '  "Logic is the beginning of wisdom, not the end." — Spock',
    ]
    width = max(len(line) for line in lines) + 2
    return [
        "╔" + "═" * width + "╗",
        *("║" + line.ljust(width) + "║" for line in lines),
        "╚" + "═" * width + "╝",
    ]


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    """Set up Solar Forecast ML from a config entry. @zara"""
    from .coordinator import SolarForecastMLCoordinator
    from .core.core_dependency_handler import DependencyHandler
    from .core.core_dev_mode import (
        async_evaluate_dev_mode,
        async_register_dev_mode_services,
    )
    from .services.service_notification import create_notification_service

    await async_evaluate_dev_mode(hass)
    await setup_file_logging(hass)
    await async_register_dev_mode_services(hass)


    # Check ML dependencies @zara
    dependency_handler = DependencyHandler()
    dependencies_ok = await dependency_handler.check_dependencies(hass)

    if not dependencies_ok:
        _LOGGER.warning("Some ML dependencies are missing. ML features will be disabled.")

    mode_str = "Hybrid-KI (Full Features)" if dependencies_ok else "Fallback Mode (Rule-Based)"
    _LOGGER.info("\n" + "\n".join(_startup_banner(mode_str)))

    hass.data.setdefault(DOMAIN, {})

    # Create notification service @zara
    notification_service = await create_notification_service(hass, entry)
    if notification_service:
        hass.data[DOMAIN]["notification_service"] = notification_service
        _LOGGER.debug("NotificationService created and stored in hass.data")
    else:
        _LOGGER.warning("NotificationService could not be created")

    # Setup data directory @zara
    data_dir = Path(hass.config.path("solar_forecast_ml"))
    flag_file = Path(hass.config.path(".storage/solar_forecast_ml_v16_installed"))

    try:
        await hass.async_add_executor_job(lambda: data_dir.mkdir(parents=True, exist_ok=True))
    except Exception as e:
        _LOGGER.error(f"Failed to create data directory: {e}", exc_info=True)

    # Initialize coordinator @zara
    coordinator = SolarForecastMLCoordinator(hass, entry, dependencies_ok=dependencies_ok)

    # Run async setup (includes DataManager and DB initialization) @zara
    setup_ok = await coordinator.async_setup()
    if not setup_ok:
        _LOGGER.error("Failed to setup Solar Forecast coordinator")
        return False
    hass.data[DOMAIN][entry.entry_id] = coordinator

    def _active_data_manager():
        if hass.data.get(DOMAIN, {}).get(entry.entry_id) is not coordinator:
            return None
        return coordinator.data_manager

    # V16 Migration: Remove 'Default' panel group in background (non-blocking) @zara
    async def _delayed_v16_migration():
        """Run V16 migration in background after HA startup."""
        try:
            await asyncio.sleep(3)  # Short delay to not block startup
            data_manager = _active_data_manager()
            if data_manager is not None:
                await _migrate_db_remove_default_panel_group(data_manager)
        except Exception as e:
            _LOGGER.warning(f"V16 Migration failed (non-critical): {e}")

    async def _delayed_panel_group_migration():
        try:
            await asyncio.sleep(4)
            data_manager = _active_data_manager()
            config_groups = entry.data.get(CONF_PANEL_GROUPS, [])
            if data_manager is not None and config_groups:
                await _migrate_panel_groups(data_manager, config_groups)
        except Exception as e:
            _LOGGER.warning("Panel Group Migration failed (non-critical): %s", e)

    if coordinator.data_manager:
        await _async_schedule_entry_task(
            hass,
            entry.entry_id,
            "v16_migration",
            _delayed_v16_migration,
            "solar_forecast_ml_v16_migration",
        )
        await _async_schedule_entry_task(
            hass,
            entry.entry_id,
            "panel_group_migration",
            _delayed_panel_group_migration,
            "solar_forecast_ml_panel_group_migration",
        )

    # JSON Migration runs in background after startup to not block HA bootstrap @zara
    async def _delayed_json_migration():
        """Run JSON migration in background after HA startup."""
        try:
            # Wait for HA to fully start
            await asyncio.sleep(10)
            data_manager = _active_data_manager()
            if data_manager is None or data_manager._db_manager is None:
                return
            _LOGGER.debug("Starting JSON migration in background...")

            from .data.json_migration import run_json_migration
            migration_stats = await run_json_migration(hass, data_manager._db_manager)

            if migration_stats.imported > 0 or migration_stats.updated > 0:
                _LOGGER.info(
                    f"JSON Migration completed: Imported={migration_stats.imported}, "
                    f"Updated={migration_stats.updated}, Skipped={migration_stats.skipped}, "
                    f"Errors={migration_stats.errors}"
                )
            else:
                _LOGGER.debug("JSON Migration: No data to migrate")
        except Exception as e:
            _LOGGER.warning(f"JSON Migration failed (non-critical): {e}", exc_info=True)

    # First refresh runs in background to not block HA startup @zara
    async def _delayed_first_refresh():
        """Run first data refresh in background after HA startup."""
        try:
            await asyncio.sleep(5)
            if _active_data_manager() is None:
                return
            async with asyncio.timeout(60):
                await coordinator.async_refresh()
            _LOGGER.info("First data refresh completed successfully")
        except asyncio.TimeoutError:
            _LOGGER.debug(
                "First data refresh timed out after 60s - using cached data (normal during startup)"
            )
        except Exception as e:
            _LOGGER.debug(f"First data refresh deferred: {e} - using cached data")

    await _async_schedule_entry_task(
        hass,
        entry.entry_id,
        "first_refresh",
        _delayed_first_refresh,
        "solar_forecast_ml_first_refresh",
    )

    await _async_schedule_entry_task(
        hass,
        entry.entry_id,
        "json_migration",
        _delayed_json_migration,
        "solar_forecast_ml_json_migration",
    )
    if coordinator.data_manager:
        from .data.sfml_weather_provider import SFMLWeatherIntelligenceProvider

        weather_providers = hass.data[DOMAIN].setdefault(
            "weather_intelligence_providers", {}
        )
        weather_providers[entry.entry_id] = SFMLWeatherIntelligenceProvider(
            coordinator.data_manager,
            getattr(hass.config, "time_zone", None),
        )

    # Forward entry setup to platforms @zara
    await hass.config_entries.async_forward_entry_setups(entry, PLATFORMS)

    from .services.christmas import async_setup_christmas
    from .services.service_usage_stats import async_setup_usage_stats

    async_setup_usage_stats(hass, entry)
    await async_setup_christmas(hass, entry)

    try:
        from .core.core_last_reset_statistics_repair import (
            async_start_last_reset_statistics_repair,
        )

        await async_start_last_reset_statistics_repair(
            hass,
            entry,
            getattr(coordinator, "data_manager", None),
        )
    except Exception as err:
        _LOGGER.warning(
            "last_reset statistics repair did not start: %s",
            err,
            exc_info=True,
        )

    if coordinator.data_manager:
        from .data.sfml_astronomy_provider import (
            SFMLAstronomyProvider,
            register_provider as register_astronomy_provider,
        )

        astronomy_providers = hass.data[DOMAIN].setdefault("astronomy_providers", {})
        register_astronomy_provider(
            astronomy_providers,
            entry.entry_id,
            SFMLAstronomyProvider(
                entry.entry_id,
                coordinator.data_manager,
                getattr(hass.config, "time_zone", None),
            ),
        )

    from .data.sensor_mapping_provider import SensorMappingProvider, register_provider

    sensor_mapping_provider = SensorMappingProvider(entry.entry_id, entry.data)
    sensor_mapping_providers = hass.data[DOMAIN].setdefault(
        "sensor_mapping_providers", {}
    )
    register_provider(sensor_mapping_providers, entry.entry_id, sensor_mapping_provider)

    # Register services in background to not block bootstrap @zara
    async def _delayed_service_registration():
        await asyncio.sleep(1)
        await _async_register_services(hass, entry, coordinator)
        _LOGGER.debug("Services registered successfully")

    await _async_schedule_entry_task(
        hass,
        entry.entry_id,
        "service_registration",
        _delayed_service_registration,
        "solar_forecast_ml_service_registration",
    )

    # Show installation notification for new installs @zara
    notification_marker = Path(hass.config.path(".storage/solar_forecast_ml_v16_notified"))

    if not flag_file.exists():
        fresh_w = 66
        _LOGGER.info("╔" + "═" * fresh_w + "╗")
        _LOGGER.info("║" + f"  Solar Forecast ML V{VERSION}".ljust(fresh_w) + "║")
        _LOGGER.info("║" + "  Fresh installation — database storage initialized".ljust(fresh_w) + "║")
        _LOGGER.info("╚" + "═" * fresh_w + "╝")

        try:
            flag_content = (
                f"Solar Forecast ML V{VERSION}\n"
                f"Installed: {dt_util.now().isoformat()}\n"
                f"Database-based storage - no JSON migration needed\n"
            )
            await hass.async_add_executor_job(flag_file.write_text, flag_content)
        except Exception as e:
            _LOGGER.warning(f"Could not write installation flag: {e}")

    if not notification_marker.exists():
        async def _send_install_notification():
            await asyncio.sleep(2)
            await hass.services.async_call(
                "persistent_notification",
                "create",
                {
                    "title": f"☀️ Solar Forecast ML V{VERSION} installed",
                    "message": (
                        "Installation successful!\n\n"
                        "**Next Steps:**\n"
                        "1. Complete the setup (Settings -> Integrations)\n"
                        "2. Wait 10 minutes after configuration\n"
                        "3. Restart Home Assistant to refresh all caches\n\n"
                        "*\"Logic is the beginning of wisdom, not the end.\"* — Spock\n\n"
                        "by Zara-Toorox — Live long and prosper!"
                    ),
                    "notification_id": "solar_forecast_ml_v16_installed",
                },
            )
            await hass.async_add_executor_job(
                notification_marker.write_text,
                f"Installation notification shown at {dt_util.now().isoformat()}"
            )

        hass.async_create_task(
            _send_install_notification(),
            name="solar_forecast_ml_install_notification"
        )
        _LOGGER.info("Installation notification shown to user")

    # Show startup notification @zara
    if notification_service:
        try:
            installed_packages = []
            missing_packages = []

            if dependencies_ok:
                installed_packages = dependency_handler.get_installed_packages()
            else:
                missing_packages = dependency_handler.get_missing_packages()

            use_attention = False
            if coordinator.ai_predictor:
                use_attention = getattr(coordinator.ai_predictor, "use_attention", False)

            await notification_service.show_startup_success(
                ml_mode=dependencies_ok,
                installed_packages=installed_packages,
                missing_packages=missing_packages,
                use_attention=use_attention,
            )
            _LOGGER.debug("Startup notification triggered")
        except Exception as e:
            _LOGGER.warning(f"Failed to show startup notification: {e}", exc_info=True)

    # Auto-sync extra features on update @zara
    try:
        from .services.service_extra_features import ExtraFeaturesInstaller

        extra_installer = ExtraFeaturesInstaller(hass)
        updated_features, _ = await extra_installer.sync_on_update()

        if updated_features:
            async def _send_update_notification():
                await asyncio.sleep(2)
                await hass.services.async_call(
                    "persistent_notification",
                    "create",
                    {
                        "title": "Extra Features Updated",
                        "message": (
                            f"The following extra features were updated:\n\n"
                            f"**{', '.join(updated_features)}**\n\n"
                            "Please **restart Home Assistant** to load the new versions."
                        ),
                        "notification_id": "solar_forecast_ml_extra_features_updated",
                    },
                )

            hass.async_create_task(
                _send_update_notification(),
                name="solar_forecast_ml_update_notification"
            )
    except Exception as e:
        _LOGGER.warning(f"Extra features sync failed: {e}")

    return True


async def async_unload_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    """Unload a config entry. @zara

    Properly cleans up logging handlers on unload to prevent duplicate log entries.
    """
    from .core.core_last_reset_statistics_repair import (
        async_stop_last_reset_statistics_repair,
    )

    await async_stop_last_reset_statistics_repair(hass, entry.entry_id)

    from .astronomy.astronomy_cache_manager import reset_cache_manager
    from .core.core_dev_mode import unregister_dev_mode_services

    _LOGGER.info("Unloading Solar Forecast ML integration...")
    unregister_dev_mode_services(hass)

    unload_ok = await hass.config_entries.async_unload_platforms(entry, PLATFORMS)

    if unload_ok:
        domain_data = hass.data.get(DOMAIN, {})
        coordinator = domain_data.get(entry.entry_id)
        if coordinator is None:
            _LOGGER.warning(
                "Coordinator missing during unload for entry %s", entry.entry_id
            )
            return False

        await _async_cancel_entry_tasks(hass, entry.entry_id)

        sensor_mapping_providers = domain_data.get("sensor_mapping_providers")
        if isinstance(sensor_mapping_providers, dict):
            sensor_mapping_provider = sensor_mapping_providers.get(entry.entry_id)
            if sensor_mapping_provider is not None:
                sensor_mapping_provider.invalidate()
                if sensor_mapping_providers.get(entry.entry_id) is sensor_mapping_provider:
                    sensor_mapping_providers.pop(entry.entry_id, None)
            if not sensor_mapping_providers:
                domain_data.pop("sensor_mapping_providers", None)
        weather_providers = domain_data.get("weather_intelligence_providers")
        if isinstance(weather_providers, dict):
            weather_providers.pop(entry.entry_id, None)
            if not weather_providers:
                domain_data.pop("weather_intelligence_providers", None)
        astronomy_providers = domain_data.get("astronomy_providers")
        if isinstance(astronomy_providers, dict):
            astronomy_provider = astronomy_providers.get(entry.entry_id)
            if astronomy_provider is not None:
                astronomy_provider.invalidate()
                if astronomy_providers.get(entry.entry_id) is astronomy_provider:
                    astronomy_providers.pop(entry.entry_id, None)
            if not astronomy_providers:
                domain_data.pop("astronomy_providers", None)

        await coordinator.async_shutdown()
        if domain_data.get(entry.entry_id) is coordinator:
            domain_data.pop(entry.entry_id, None)

        reset_cache_manager()

        if not domain_data:
            _async_unregister_services(hass)

            # Stop logging when last entry is unloaded @zara
            _stop_queue_listener()
            _LOGGER.debug("File logging stopped (last config entry unloaded)")

    _LOGGER.info("Solar Forecast ML integration unloaded successfully")
    return unload_ok


async def async_remove_entry(hass: HomeAssistant, entry: ConfigEntry) -> None:
    """Handle removal of a config entry - clean up entity registry. @zara

    Called when the user removes the integration completely.
    """
    from homeassistant.helpers import entity_registry as er

    _LOGGER.info("Removing Solar Forecast ML integration and cleaning up entities...")

    ent_reg = er.async_get(hass)

    # Find all entities for this config entry @zara
    entities_to_remove = [
        entity_entry.entity_id
        for entity_entry in ent_reg.entities.values()
        if entity_entry.config_entry_id == entry.entry_id
    ]

    # Remove all entities @zara
    for entity_id in entities_to_remove:
        _LOGGER.debug(f"Removing entity: {entity_id}")
        ent_reg.async_remove(entity_id)

    _LOGGER.info(f"Removed {len(entities_to_remove)} entities from registry")


async def async_migrate_entry(hass: HomeAssistant, config_entry: ConfigEntry) -> bool:
    """Migrate old entry. @zara

    Handle config entry migration when VERSION changes.
    Clean up orphaned entities from removed features.
    V16: All migrations use database, not JSON.
    """
    from homeassistant.helpers import entity_registry as er

    _LOGGER.debug(f"Migrating from version {config_entry.version}")
    target_version = 2

    panel_groups = config_entry.data.get(CONF_PANEL_GROUPS, []) or []
    if panel_groups:
        normalized_groups = []
        changed = False
        for group in panel_groups:
            if not isinstance(group, dict):
                normalized_groups.append(group)
                continue
            normalized = dict(group)
            power_wp = _get_power(normalized)
            current_power_wp = _get_power({"power_wp": normalized.get(CONF_PANEL_GROUP_POWER)})
            if power_wp > 0 and current_power_wp <= 0:
                normalized[CONF_PANEL_GROUP_POWER] = power_wp
                changed = True
            normalized_groups.append(normalized)

        if changed:
            data = dict(config_entry.data)
            data[CONF_PANEL_GROUPS] = normalized_groups
            hass.config_entries.async_update_entry(config_entry, data=data)
            _LOGGER.info("Migrated panel group power values to %s", CONF_PANEL_GROUP_POWER)

    ent_reg = er.async_get(hass)

    from .core.core_dev_mode import get_dev_mode, unique_id_requires_dev_mode

    dev_active = bool(get_dev_mode(hass).get("active"))

    if not dev_active:
        entities_removed = 0
        for entity_entry in list(ent_reg.entities.values()):
            if entity_entry.config_entry_id != config_entry.entry_id:
                continue

            if unique_id_requires_dev_mode(entity_entry.unique_id):
                _LOGGER.debug(f"Removing DEV-only entity: {entity_entry.entity_id}")
                ent_reg.async_remove(entity_entry.entity_id)
                entities_removed += 1

        if entities_removed > 0:
            _LOGGER.info(f"Removed {entities_removed} orphaned diagnostic entities")

    if config_entry.version < target_version:
        hass.config_entries.async_update_entry(config_entry, version=target_version)
        _LOGGER.info("Migrated config entry schema to version %s", target_version)

    return True


async def _async_register_services(
    hass: HomeAssistant, entry: ConfigEntry, coordinator: "SolarForecastMLCoordinator"
) -> None:
    """Register integration services using Service Registry. @zara"""
    from .services.service_registry import ServiceRegistry

    registry = ServiceRegistry(hass, entry, coordinator)
    await registry.async_register_all_services()

    hass.data[DOMAIN]["service_registry"] = registry

    from .core.core_dev_mode import get_dev_mode

    if (
        bool(get_dev_mode(hass).get("active"))
        and not hass.services.has_service(DOMAIN, SERVICE_REPAIR_TOOL)
    ):
        from .services.service_repair_tool import RepairToolService

        repair_tool = RepairToolService(hass, coordinator)
        hass.services.async_register(
            DOMAIN,
            SERVICE_REPAIR_TOOL,
            repair_tool.handle_repair_tool,
        )
        hass.data[DOMAIN]["repair_tool_service"] = repair_tool
        _LOGGER.debug("Registered repair_tool compatibility service")


def _async_unregister_services(hass: HomeAssistant) -> None:
    """Unregister integration services using Service Registry. @zara"""
    registry = hass.data[DOMAIN].get("service_registry")
    if registry:
        registry.unregister_all_services()
    else:
        _LOGGER.warning("Service registry not found for cleanup")

    if hass.services.has_service(DOMAIN, SERVICE_REPAIR_TOOL):
        hass.services.async_remove(DOMAIN, SERVICE_REPAIR_TOOL)
    hass.data[DOMAIN].pop("repair_tool_service", None)
