"""Configuration steps for air-to-air air conditioners."""

from __future__ import annotations

from typing import Any

import voluptuous as vol
from homeassistant.helpers import selector

from .air_conditioning import (
    DEFAULT_COMFORT_COOL_C,
    DEFAULT_COMFORT_HEAT_C,
    DEFAULT_MAX_ELECTRICAL_W,
    DEFAULT_MIN_ELECTRICAL_W,
    DEFAULT_MIN_PAUSE_MIN,
    DEFAULT_MIN_RUN_MIN,
    DEFAULT_PRIORITY,
    MAX_INDOOR_UNITS,
    MAX_OUTDOOR_UNITS,
    _slug,
    normalize_indoor_unit,
    normalize_outdoor_unit,
    parse_units,
)
from .const import (
    CONF_AC_BALANCE_INCLUDED,
    CONF_AC_DEVICE_CHOICE_OPT_IN,
    CONF_AC_INDOOR_UNITS,
    CONF_AC_OUTDOOR_UNITS,
    CONF_AIR_CONDITIONING_ENABLED,
)

UNIT_ENTITY_FIELDS = (
    ("room_temp_entity", ["sensor", "climate"]),
    ("humidity_entity", ["sensor"]),
    ("power_entity", ["sensor"]),
    ("energy_entity", ["sensor"]),
    ("window_entity", ["binary_sensor", "input_boolean"]),
)


def _number_selector(low: float, high: float, step: float, unit: str | None = None) -> selector.NumberSelector:
    options: dict[str, Any] = {
        "min": low,
        "max": high,
        "step": step,
        "mode": selector.NumberSelectorMode.BOX,
    }
    if unit:
        options["unit_of_measurement"] = unit
    return selector.NumberSelector(selector.NumberSelectorConfig(**options))


def settings_schema(defaults: dict[str, Any], *, include_enabled: bool) -> vol.Schema:
    fields: dict[Any, Any] = {}
    if include_enabled:
        fields[
            vol.Required(
                CONF_AIR_CONDITIONING_ENABLED,
                default=defaults.get(CONF_AIR_CONDITIONING_ENABLED) is True,
            )
        ] = bool
    fields[
        vol.Required(
            CONF_AC_BALANCE_INCLUDED,
            default=defaults.get(CONF_AC_BALANCE_INCLUDED, True) is not False,
        )
    ] = bool
    if include_enabled:
        fields[
            vol.Required(
                CONF_AC_DEVICE_CHOICE_OPT_IN,
                default=defaults.get(CONF_AC_DEVICE_CHOICE_OPT_IN) is True,
            )
        ] = bool
    return vol.Schema(fields)


def unit_schema(config: dict[str, Any], *, include_balance: bool) -> vol.Schema:
    outdoor, _indoor = parse_units(config)
    raw_outdoor = config.get(CONF_AC_OUTDOOR_UNITS)
    known = {unit.id: unit.name for unit in outdoor}
    for index, raw in enumerate(raw_outdoor if isinstance(raw_outdoor, list) else []):
        unit = normalize_outdoor_unit(raw, index)
        if unit is not None:
            known.setdefault(unit.id, unit.name)
    fields: dict[Any, Any] = {}
    if include_balance:
        fields[
            vol.Required(
                CONF_AC_BALANCE_INCLUDED,
                default=config.get(CONF_AC_BALANCE_INCLUDED, True) is not False,
            )
        ] = bool
    fields[vol.Required("name")] = str
    fields[vol.Required("climate_entity")] = selector.EntitySelector(
        selector.EntitySelectorConfig(domain=["climate"])
    )
    fields[vol.Optional("outdoor_unit")] = selector.SelectSelector(
        selector.SelectSelectorConfig(
            options=[{"value": key, "label": name} for key, name in known.items()],
            custom_value=True,
            mode=selector.SelectSelectorMode.DROPDOWN,
        )
    )
    fields[vol.Required("priority", default=DEFAULT_PRIORITY)] = _number_selector(1, 5, 1)
    fields[vol.Required("comfort_cool_c", default=DEFAULT_COMFORT_COOL_C)] = _number_selector(18, 30, 0.5, "°C")
    fields[vol.Required("comfort_heat_c", default=DEFAULT_COMFORT_HEAT_C)] = _number_selector(16, 26, 0.5, "°C")
    for key, domains in UNIT_ENTITY_FIELDS:
        fields[vol.Optional(key)] = selector.EntitySelector(selector.EntitySelectorConfig(domain=domains))
    return vol.Schema(fields)


def validate_unit(hass: Any, config: dict[str, Any], user_input: dict[str, Any]) -> tuple[dict[str, Any] | None, dict[str, str]]:
    """Return the stored unit dict, or form errors."""
    _outdoor, indoor = parse_units(config)
    if len(indoor) >= MAX_INDOOR_UNITS:
        return None, {"base": "ac_limit"}
    entity_id = user_input.get("climate_entity")
    state = hass.states.get(entity_id) if isinstance(entity_id, str) else None
    if state is None:
        return None, {"climate_entity": "ac_entity_missing"}
    attrs = getattr(state, "attributes", None) or {}
    if attrs.get("assumed_state") is True:
        return None, {"climate_entity": "ac_assumed_state"}
    modes = {str(mode).lower() for mode in attrs.get("hvac_modes") or ()}
    if "cool" not in modes:
        return None, {"climate_entity": "ac_no_cool_heat"}
    if any(unit.climate_entity == entity_id for unit in indoor):
        return None, {"climate_entity": "ac_duplicate"}
    existing_ids = {unit.id for unit in indoor}
    base_id = _slug(user_input.get("name") or entity_id.split(".", 1)[1], f"unit_{len(indoor) + 1}")
    unit_id = base_id
    suffix = 2
    while unit_id in existing_ids:
        unit_id = f"{base_id[:28]}_{suffix}"
        suffix += 1
    outdoor_id = _slug(user_input.get("outdoor_unit"), unit_id)
    outdoor_ids = {
        unit.id
        for index, raw in enumerate(config.get(CONF_AC_OUTDOOR_UNITS) or [])
        if (unit := normalize_outdoor_unit(raw, index)) is not None
    }
    if outdoor_id not in outdoor_ids and len(outdoor_ids) >= MAX_OUTDOOR_UNITS:
        return None, {"outdoor_unit": "ac_limit"}
    raw = {
        "id": unit_id,
        "name": str(user_input.get("name") or unit_id).strip()[:64],
        "climate_entity": entity_id,
        "outdoor_unit": outdoor_id,
        "priority": int(user_input.get("priority") or DEFAULT_PRIORITY),
        "comfort_cool_c": float(user_input.get("comfort_cool_c") or DEFAULT_COMFORT_COOL_C),
        "comfort_heat_c": float(user_input.get("comfort_heat_c") or DEFAULT_COMFORT_HEAT_C),
    }
    used_meters = {
        entity for unit in indoor for entity in (unit.power_entity, unit.energy_entity) if entity
    }
    for key, _domains in UNIT_ENTITY_FIELDS:
        value = user_input.get(key)
        if isinstance(value, str) and value:
            if hass.states.get(value) is None:
                return None, {key: "ac_entity_missing"}
            if key in {"power_entity", "energy_entity"} and value in used_meters:
                return None, {key: "ac_duplicate_meter"}
            raw[key] = value
    if normalize_indoor_unit(raw, len(indoor)) is None:
        return None, {"base": "ac_invalid_unit"}
    return raw, {}


def add_unit(target: dict[str, Any], config: dict[str, Any], unit: dict[str, Any], outdoor_name: str | None) -> None:
    indoor = [dict(item) for item in config.get(CONF_AC_INDOOR_UNITS) or [] if isinstance(item, dict)]
    outdoor = [dict(item) for item in config.get(CONF_AC_OUTDOOR_UNITS) or [] if isinstance(item, dict)]
    known = {
        normalized.id
        for index, raw in enumerate(outdoor)
        if (normalized := normalize_outdoor_unit(raw, index)) is not None
    }
    if unit["outdoor_unit"] not in known:
        outdoor.append(
            {
                "id": unit["outdoor_unit"],
                "name": (outdoor_name or unit["name"])[:64],
                "min_electrical_w": DEFAULT_MIN_ELECTRICAL_W,
                "max_electrical_w": DEFAULT_MAX_ELECTRICAL_W,
                "mixed_mode": False,
                "min_run_min": DEFAULT_MIN_RUN_MIN,
                "min_pause_min": DEFAULT_MIN_PAUSE_MIN,
            }
        )
    indoor.append(unit)
    target[CONF_AC_INDOOR_UNITS] = indoor
    target[CONF_AC_OUTDOOR_UNITS] = outdoor


def remove_units(target: dict[str, Any], config: dict[str, Any], unit_ids: list[str]) -> None:
    indoor = [
        dict(item)
        for item in config.get(CONF_AC_INDOOR_UNITS) or []
        if isinstance(item, dict) and item.get("id") not in set(unit_ids)
    ]
    used = {item.get("outdoor_unit") for item in indoor}
    outdoor = [
        dict(item)
        for item in config.get(CONF_AC_OUTDOOR_UNITS) or []
        if isinstance(item, dict) and item.get("id") in used
    ]
    target[CONF_AC_INDOOR_UNITS] = indoor
    target[CONF_AC_OUTDOOR_UNITS] = outdoor


def remove_schema(config: dict[str, Any]) -> vol.Schema:
    _outdoor, indoor = parse_units(config)
    return vol.Schema(
        {
            vol.Required("units", default=[]): selector.SelectSelector(
                selector.SelectSelectorConfig(
                    options=[{"value": unit.id, "label": unit.name} for unit in indoor],
                    multiple=True,
                    mode=selector.SelectSelectorMode.LIST,
                )
            )
        }
    )


def outdoor_select_schema(config: dict[str, Any]) -> vol.Schema:
    outdoor, _indoor = parse_units(config)
    return vol.Schema(
        {
            vol.Required("outdoor_unit"): selector.SelectSelector(
                selector.SelectSelectorConfig(
                    options=[{"value": unit.id, "label": unit.name} for unit in outdoor],
                    mode=selector.SelectSelectorMode.LIST,
                )
            )
        }
    )


def outdoor_schema(config: dict[str, Any], outdoor_id: str) -> vol.Schema:
    outdoor, _indoor = parse_units(config)
    unit = next((item for item in outdoor if item.id == outdoor_id), None)
    defaults = unit.as_dict() if unit else {}
    return vol.Schema(
        {
            vol.Required("name", default=defaults.get("name", outdoor_id)): str,
            vol.Required("min_electrical_w", default=defaults.get("min_electrical_w", DEFAULT_MIN_ELECTRICAL_W)): _number_selector(50, 10000, 10, "W"),
            vol.Required("max_electrical_w", default=defaults.get("max_electrical_w", DEFAULT_MAX_ELECTRICAL_W)): _number_selector(100, 20000, 10, "W"),
            vol.Required("mixed_mode", default=bool(defaults.get("mixed_mode", False))): bool,
            vol.Required("min_run_min", default=defaults.get("min_run_min", DEFAULT_MIN_RUN_MIN)): _number_selector(0, 120, 1, "min"),
            vol.Required("min_pause_min", default=defaults.get("min_pause_min", DEFAULT_MIN_PAUSE_MIN)): _number_selector(0, 120, 1, "min"),
        }
    )


def update_outdoor(target: dict[str, Any], config: dict[str, Any], outdoor_id: str, user_input: dict[str, Any]) -> dict[str, str]:
    minimum = float(user_input.get("min_electrical_w") or DEFAULT_MIN_ELECTRICAL_W)
    maximum = float(user_input.get("max_electrical_w") or DEFAULT_MAX_ELECTRICAL_W)
    if maximum < minimum:
        return {"max_electrical_w": "ac_min_max"}
    outdoor = [dict(item) for item in config.get(CONF_AC_OUTDOOR_UNITS) or [] if isinstance(item, dict)]
    for item in outdoor:
        if item.get("id") == outdoor_id:
            item.update(
                {
                    "name": str(user_input.get("name") or outdoor_id).strip()[:64],
                    "min_electrical_w": minimum,
                    "max_electrical_w": maximum,
                    "mixed_mode": user_input.get("mixed_mode") is True,
                    "min_run_min": float(user_input.get("min_run_min") or 0),
                    "min_pause_min": float(user_input.get("min_pause_min") or 0),
                }
            )
            break
    else:
        return {"base": "ac_invalid_unit"}
    target[CONF_AC_OUTDOOR_UNITS] = outdoor
    return {}


def units_configured(config: dict[str, Any]) -> bool:
    return bool(parse_units(config)[1])


def menu_options(config: dict[str, Any]) -> list[str]:
    """Hide actions that cannot succeed so the menu never ends in a dead form."""
    _outdoor, indoor = parse_units(config)
    options = ["ac_settings"]
    if len(indoor) < MAX_INDOOR_UNITS:
        options.append("ac_add_unit")
    if indoor:
        options.extend(("ac_remove_unit", "ac_outdoor_select"))
    options.append("ac_save")
    return options
