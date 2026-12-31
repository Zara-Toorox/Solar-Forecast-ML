# ******************************************************************************
# @copyright (C) 2026 Zara-Toorox - Solar Forecast Stats x86 DB-Version part of Solar Forecast ML DB
# * This program is protected by a Proprietary Non-Commercial License.
# 1. Personal and Educational use only.
# 2. COMMERCIAL USE AND AI TRAINING ARE STRICTLY PROHIBITED.
# 3. Clear attribution to "Zara-Toorox" is required.
# * Full license terms: https://github.com/Zara-Toorox/ha-solar-forecast-ml/blob/main/LICENSE
# ******************************************************************************

"""Config flow for the SFML Stats integration. @zara"""
from __future__ import annotations

import logging
from typing import Any, Mapping

import voluptuous as vol

from homeassistant import config_entries
from homeassistant.config_entries import SOURCE_RECONFIGURE
from homeassistant.core import callback
from homeassistant.data_entry_flow import FlowResult
from homeassistant.helpers import selector

from .const import (
    CONF_STORAGE_BALANCE_START_DATE,
    CONF_STORAGE_BALANCE_OPENING_KWH,
    CONF_STORAGE_BALANCE_EFFICIENCY_PERCENT,
    DOMAIN,
    NAME,
    CONF_COUNTRY,
    CONF_SENSOR_HOME_CONSUMPTION,
    CONF_SENSOR_INVERTER_AC_OUTPUT,
    CONF_SENSOR_SOLAR_TO_HOUSE,
    CONF_WEATHER_ENTITY,
    CONF_SENSOR_BATTERY_SOC,
    CONF_SENSOR_BATTERY_POWER,
    CONF_SENSOR_GRID_IMPORT_EXTRA,
    CONF_COST_TRACKING_ENABLED,
    CONF_UPDATE_NOTIFICATIONS,
    CONF_AMORTIZATION_INVESTMENT_EUR,
    CONF_AMORTIZATION_SUBSIDY_EUR,
    CONF_AMORTIZATION_COMMISSIONING_DATE,
    CONF_AMORTIZATION_ANNUAL_RUNNING_COSTS_EUR,
    CONF_AMORTIZATION_PRICE_INCREASE_PERCENT,
    CONF_AMORTIZATION_DEGRADATION_PERCENT,
    CONF_PANEL_GROUP_NAMES,
    CONF_SHOW_PANEL_GROUPS,
    CONF_SMART_CHARGING_SWITCH,
    CONF_EMS_SURPLUS_SWITCH,
    CONF_EMS_WALLBOX_SWITCH,
    CONF_EMS_HEAT_PUMP_BOOST_SWITCH,
    CONF_BATTERY_CAPACITY,
    CONF_BATTERY_SOC_SENSOR,
    CONF_MAX_CHARGE_POWER_KW,
    DEFAULT_BATTERY_CAPACITY,
    CONF_FORECAST_ENTITY_1,
    CONF_FORECAST_ENTITY_2,
    CONF_FORECAST_ENTITY_1_NAME,
    CONF_FORECAST_ENTITY_2_NAME,
    DEFAULT_COUNTRY,
    DEFAULT_AMORTIZATION_INVESTMENT_EUR,
    DEFAULT_AMORTIZATION_SUBSIDY_EUR,
    DEFAULT_AMORTIZATION_ANNUAL_RUNNING_COSTS_EUR,
    DEFAULT_AMORTIZATION_PRICE_INCREASE_PERCENT,
    DEFAULT_AMORTIZATION_DEGRADATION_PERCENT,
    DEFAULT_FORECAST_ENTITY_1_NAME,
    DEFAULT_FORECAST_ENTITY_2_NAME,
    CONF_BILLING_START_DAY,
    CONF_BILLING_START_MONTH,
    DEFAULT_BILLING_START_DAY,
    DEFAULT_BILLING_START_MONTH,
    CONF_SENSOR_SOLAR_TO_BATTERY,
    CONF_SENSOR_BATTERY_TO_HOUSE,
    CONF_SENSOR_GRID_TO_HOUSE,
    CONF_SENSOR_GRID_TO_BATTERY,
    CONF_SENSOR_HOUSE_TO_GRID,
    CONF_SENSOR_SMARTMETER_IMPORT,
    CONF_SENSOR_SMARTMETER_EXPORT,
    CONF_SENSOR_HEATPUMP_POWER,
    CONF_SENSOR_HEATINGROD_POWER,
    CONF_SENSOR_WALLBOX_POWER,
    CONF_SENSOR_WALLBOX_STATE,
    CONF_SENSOR_HP_HEATING_MODE,
    CONF_SENSOR_HP_DHW_MODE,
    CONF_SENSOR_HP_DHW_CHARGING,
    CONF_SENSOR_HP_PV_ACTIVE,
    CONF_SENSOR_HP_ELECTRIC_POWER,
    CONF_SENSOR_HP_THERMAL_POWER,
    CONF_SENSOR_HP_GRID_ENERGY_DAILY,
    CONF_SENSOR_HP_PV_ENERGY_DAILY,
    CONF_SENSOR_HP_JAZ,
    CONF_SENSOR_HP_COMPRESSOR_STARTS,
    CONF_SENSOR_HP_STORAGE_TEMP,
    CONF_SENSOR_WB_CHARGE_MODE,
    CONF_SENSOR_WB_ENERGY_SESSION,
    HP_DETAIL_SENSORS,
    WB_DETAIL_SENSORS,
    LEGACY_POWER_ENERGY_SENSOR_KEYS,
)
from . import CONF_REGISTER_CARDS

_LOGGER = logging.getLogger(__name__)

WEBSITE_PLACEHOLDERS = {"website_url": "https://www.solarforecastml.com"}

# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

MONTHS_EN = {
    1: "January", 2: "February", 3: "March", 4: "April",
    5: "May", 6: "June", 7: "July", 8: "August",
    9: "September", 10: "October", 11: "November", 12: "December",
}


def _sinv_menu_available(hass: Any) -> bool:
    """Show the S-INV options step only when that integration is set up."""
    try:
        from .api.sinv import sinv_feature_enabled
    except Exception:
        return False
    try:
        return bool(sinv_feature_enabled(hass))
    except Exception:
        return False


def _suggested(value: Any) -> dict[str, Any]:
    if value is None or value == "":
        return {}
    return {"suggested_value": value}


SINV_MAX_DEVICES = 4
SINV_MODULE_FIELDS = tuple(
    f"module_temperature_{device}_{index}"
    for device in range(1, SINV_MAX_DEVICES + 1)
    for index in range(1, 5)
)


def _sinv_devices(slots: list[dict[str, Any]]) -> list[list[dict[str, Any]]]:
    """MPPT slots grouped per device, in slot order, at most SINV_MAX_DEVICES devices."""
    devices: dict[str, list[dict[str, Any]]] = {}
    for slot in slots:
        devices.setdefault(str(slot["serial"]), []).append(slot)
    return list(devices.values())[:SINV_MAX_DEVICES]


def _sinv_module_slots(slots: list[dict[str, Any]]) -> dict[str, dict[str, Any]]:
    """Form field ``module_temperature_<device>_<mppt>`` -> MPPT slot."""
    fields: dict[str, dict[str, Any]] = {}
    for device_number, device in enumerate(_sinv_devices(slots), start=1):
        for slot in device:
            fields[f"module_temperature_{device_number}_{slot['index']}"] = slot
    return fields


def _sinv_device_names(slots: list[dict[str, Any]]) -> str:
    devices = _sinv_devices(slots)
    names = [device[0].get("name") or "S-INV" for device in devices]
    if len(names) == 1:
        return names[0]
    return " · ".join(f"{number}: {name}" for number, name in enumerate(names, start=1))


def _entity(*, domain: str = "sensor", device_class: str | None = None) -> selector.EntitySelector:
    """Build an EntitySelector with optional device_class filter. @zara"""
    cfg: dict[str, Any] = {"domain": domain, "multiple": False}
    if device_class:
        cfg["device_class"] = device_class
    return selector.EntitySelector(selector.EntitySelectorConfig(**cfg))


def _number(
    min_val: float, max_val: float, step: float, unit: str = "ct/kWh",
) -> selector.NumberSelector:
    """Build a NumberSelector in BOX mode. @zara"""
    return selector.NumberSelector(
        selector.NumberSelectorConfig(
            min=min_val, max=max_val, step=step,
            unit_of_measurement=unit,
            mode=selector.NumberSelectorMode.BOX,
        )
    )


def _store(data: dict, user_input: dict, keys: list[str]) -> None:
    """Copy non-empty string values from user_input into data. @zara"""
    for key in keys:
        value = user_input.get(key)
        if value is None or (isinstance(value, str) and not value.strip()):
            data.pop(key, None)
        else:
            data[key] = value


def _optional_entity_key(key: str, defaults: dict[str, Any]) -> vol.Marker:
    """Create an optional entity field that can be cleared during reconfigure."""
    value = defaults.get(key)
    if value:
        return vol.Optional(key, description={"suggested_value": value})
    return vol.Optional(key)


def _basic_schema(defaults: dict[str, Any] | None = None) -> vol.Schema:
    """Build the basic setup schema."""
    current = defaults or {}
    home_sensor = current.get(CONF_SENSOR_HOME_CONSUMPTION)
    home_key = (
        vol.Required(CONF_SENSOR_HOME_CONSUMPTION, default=home_sensor)
        if home_sensor
        else vol.Required(CONF_SENSOR_HOME_CONSUMPTION)
    )
    return vol.Schema({
        vol.Required(
            CONF_COUNTRY,
            default=current.get(CONF_COUNTRY, DEFAULT_COUNTRY),
        ): selector.SelectSelector(
            selector.SelectSelectorConfig(
                options=[
                    selector.SelectOptionDict(value="DE", label="Deutschland"),
                    selector.SelectOptionDict(value="AT", label="Oesterreich"),
                ],
                mode=selector.SelectSelectorMode.DROPDOWN,
            )
        ),
        home_key: _entity(device_class="power"),
        _optional_entity_key(CONF_WEATHER_ENTITY, current): _entity(domain="weather"),
    })


def _energy_flow_schema(defaults: dict[str, Any] | None = None) -> vol.Schema:
    """Build the directional power-flow schema."""
    current = defaults or {}
    return vol.Schema({
        _optional_entity_key(CONF_SENSOR_SOLAR_TO_HOUSE, current): _entity(device_class="power"),
        _optional_entity_key(CONF_SENSOR_INVERTER_AC_OUTPUT, current): _entity(device_class="power"),
        _optional_entity_key(CONF_SENSOR_SOLAR_TO_BATTERY, current): _entity(device_class="power"),
        _optional_entity_key(CONF_SENSOR_BATTERY_TO_HOUSE, current): _entity(device_class="power"),
        _optional_entity_key(CONF_SENSOR_GRID_TO_HOUSE, current): _entity(device_class="power"),
        _optional_entity_key(CONF_SENSOR_GRID_TO_BATTERY, current): _entity(device_class="power"),
        _optional_entity_key(CONF_SENSOR_HOUSE_TO_GRID, current): _entity(device_class="power"),
        _optional_entity_key(CONF_SENSOR_SMARTMETER_IMPORT, current): _entity(device_class="power"),
        _optional_entity_key(CONF_SENSOR_SMARTMETER_EXPORT, current): _entity(device_class="power"),
    })


_DIRECTIONAL_BATTERY_FLOWS = (
    CONF_SENSOR_SOLAR_TO_BATTERY, CONF_SENSOR_GRID_TO_BATTERY, CONF_SENSOR_BATTERY_TO_HOUSE,
)


def _battery_errors(data: dict[str, Any]) -> dict[str, str]:
    if not data.get(CONF_SENSOR_BATTERY_SOC) and any(
        data.get(key) for key in (*_DIRECTIONAL_BATTERY_FLOWS, CONF_SENSOR_BATTERY_POWER)
    ):
        return {CONF_SENSOR_BATTERY_SOC: "battery_soc_required"}
    return {}


def _battery_schema(defaults: dict[str, Any] | None = None) -> vol.Schema:
    """Require state of charge when a preceding step mapped a battery flow."""
    current = defaults or {}
    soc_key = _optional_entity_key(CONF_SENSOR_BATTERY_SOC, current)
    if any(current.get(key) for key in _DIRECTIONAL_BATTERY_FLOWS):
        soc_key = vol.Required(CONF_SENSOR_BATTERY_SOC, description=soc_key.description)
    return vol.Schema({
        soc_key: _entity(device_class="battery"),
        _optional_entity_key(CONF_SENSOR_BATTERY_POWER, current): _entity(device_class="power"),
        _optional_entity_key(CONF_SENSOR_GRID_IMPORT_EXTRA, current): _entity(device_class="energy"),
    })


def _consumer_schema(defaults: dict[str, Any] | None = None) -> vol.Schema:
    """Build the main consumer sensor schema."""
    current = defaults or {}
    return vol.Schema({
        _optional_entity_key(CONF_SENSOR_HEATPUMP_POWER, current): _entity(device_class="power"),
        _optional_entity_key(CONF_SENSOR_HEATINGROD_POWER, current): _entity(device_class="power"),
        _optional_entity_key(CONF_SENSOR_WALLBOX_POWER, current): _entity(device_class="power"),
        _optional_entity_key(CONF_SENSOR_WALLBOX_STATE, current): _entity(domain="sensor"),
    })


def _consumer_detail_schema(defaults: dict[str, Any] | None = None) -> vol.Schema:
    """Build the optional wallbox detail schema. Heat-pump details live in EAI."""
    current = defaults or {}
    return vol.Schema({
        _optional_entity_key(CONF_SENSOR_WB_CHARGE_MODE, current): _entity(domain="select"),
        _optional_entity_key(CONF_SENSOR_WB_ENERGY_SESSION, current): _entity(device_class="energy"),
    })


BASIC_KEYS = [
    CONF_COUNTRY,
    CONF_SENSOR_HOME_CONSUMPTION,
    CONF_WEATHER_ENTITY,
]
ENERGY_FLOW_KEYS = [
    CONF_SENSOR_SOLAR_TO_HOUSE,
    CONF_SENSOR_INVERTER_AC_OUTPUT,
    CONF_SENSOR_SOLAR_TO_BATTERY,
    CONF_SENSOR_BATTERY_TO_HOUSE,
    CONF_SENSOR_GRID_TO_HOUSE,
    CONF_SENSOR_GRID_TO_BATTERY,
    CONF_SENSOR_HOUSE_TO_GRID,
    CONF_SENSOR_SMARTMETER_IMPORT,
    CONF_SENSOR_SMARTMETER_EXPORT,
]
BATTERY_KEYS = [
    CONF_SENSOR_BATTERY_SOC,
    CONF_SENSOR_BATTERY_POWER,
    CONF_SENSOR_GRID_IMPORT_EXTRA,
]
CONSUMER_KEYS = [
    CONF_SENSOR_HEATPUMP_POWER,
    CONF_SENSOR_HEATINGROD_POWER,
    CONF_SENSOR_WALLBOX_POWER,
    CONF_SENSOR_WALLBOX_STATE,
]
CONSUMER_DETAIL_KEYS = list(WB_DETAIL_SENSORS)


# ---------------------------------------------------------------------------
# Config Flow
# ---------------------------------------------------------------------------

class SFMLStatsConfigFlow(config_entries.ConfigFlow, domain=DOMAIN):
    """Handle setup and reconfiguration for SFML Stats. @zara"""

    VERSION = 11

    def __init__(self) -> None:
        """Initialize the config flow. @zara"""
        self._data: dict[str, Any] = {}
        self._reconfigure_entry: config_entries.ConfigEntry | None = None

    # ----- Step 1: Basic setup -----

    async def async_step_user(
        self, user_input: dict[str, Any] | None = None,
    ) -> FlowResult:
        """Configure country, household power and weather. @zara"""
        if self._async_current_entries():
            return self.async_abort(reason="single_instance_allowed")

        if user_input is not None:
            _store(self._data, user_input, BASIC_KEYS)
            return await self.async_step_energy_flows()

        return self.async_show_form(
            step_id="user",
            description_placeholders=WEBSITE_PLACEHOLDERS,
            data_schema=_basic_schema(),
        )

    async def async_step_energy_flows(
        self, user_input: dict[str, Any] | None = None,
    ) -> FlowResult:
        """Configure directional power sensors used for daily totals. @zara"""
        if user_input is not None:
            _store(self._data, user_input, ENERGY_FLOW_KEYS)
            return await self.async_step_optional()

        return self.async_show_form(
            step_id="energy_flows",
            data_schema=_energy_flow_schema(),
        )

    # ----- Optional battery sensors -----

    async def async_step_optional(
        self, user_input: dict[str, Any] | None = None,
    ) -> FlowResult:
        """Configure optional battery and fallback sensors. @zara"""
        errors = {}
        if user_input is not None:
            _store(self._data, user_input, BATTERY_KEYS)
            errors = _battery_errors(self._data)
            if not errors:
                return await self.async_step_consumers()

        return self.async_show_form(
            step_id="optional",
            errors=errors,
            data_schema=_battery_schema(self._data),
        )

    async def async_step_consumers(
        self, user_input: dict[str, Any] | None = None,
    ) -> FlowResult:
        """Configure the main heat-pump, heating-rod and wallbox sensors. @zara"""
        if user_input is not None:
            _store(self._data, user_input, CONSUMER_KEYS)
            return await self.async_step_consumer_details()
        return self.async_show_form(
            step_id="consumers",
            data_schema=_consumer_schema(),
        )

    async def async_step_consumer_details(
        self, user_input: dict[str, Any] | None = None,
    ) -> FlowResult:
        """Configure optional heat-pump and wallbox details. @zara"""
        if user_input is not None:
            _store(self._data, user_input, CONSUMER_DETAIL_KEYS)
            return self._finish_flow()
        return self.async_show_form(
            step_id="consumer_details",
            data_schema=_consumer_detail_schema(),
        )

    def _finish_flow(self) -> FlowResult:
        """Create or update the config entry after the shared setup steps."""
        self._data.setdefault(CONF_PANEL_GROUP_NAMES, {})
        self._data.setdefault(CONF_COST_TRACKING_ENABLED, True)
        for key in (*LEGACY_POWER_ENERGY_SENSOR_KEYS, "sensor_price_total"):
            self._data.pop(key, None)
        if self._reconfigure_entry is not None:
            return self.async_update_reload_and_abort(
                self._reconfigure_entry,
                data=self._data,
                reason="reconfigure_successful",
            )
        return self.async_create_entry(title=NAME, data=self._data)

    async def async_step_reconfigure(
        self, user_input: dict[str, Any] | None = None,
    ) -> FlowResult:
        """Update the complete customer-facing configuration. @zara"""
        if self.source != SOURCE_RECONFIGURE:
            return self.async_abort(reason="not_reconfigure")
        if self._reconfigure_entry is None:
            self._reconfigure_entry = self.hass.config_entries.async_get_entry(
                self.context["entry_id"]
            )
            if self._reconfigure_entry is None:
                return self.async_abort(reason="entry_not_found")
            self._data = dict(self._reconfigure_entry.data)

        if user_input is not None:
            _store(self._data, user_input, BASIC_KEYS)
            return await self.async_step_reconfigure_energy_flows()

        return self.async_show_form(
            step_id="reconfigure",
            description_placeholders=WEBSITE_PLACEHOLDERS,
            data_schema=_basic_schema(self._data),
        )

    async def async_step_reconfigure_energy_flows(
        self, user_input: dict[str, Any] | None = None,
    ) -> FlowResult:
        """Update directional power sensors. @zara"""
        if user_input is not None:
            _store(self._data, user_input, ENERGY_FLOW_KEYS)
            return await self.async_step_reconfigure_optional()
        return self.async_show_form(
            step_id="reconfigure_energy_flows",
            data_schema=_energy_flow_schema(self._data),
        )

    async def async_step_reconfigure_optional(
        self, user_input: dict[str, Any] | None = None,
    ) -> FlowResult:
        """Update optional battery and fallback sensors. @zara"""
        errors = {}
        if user_input is not None:
            _store(self._data, user_input, BATTERY_KEYS)
            errors = _battery_errors(self._data)
            if not errors:
                return await self.async_step_reconfigure_consumers()
        return self.async_show_form(
            step_id="reconfigure_optional",
            errors=errors,
            data_schema=_battery_schema(self._data),
        )

    async def async_step_reconfigure_consumers(
        self, user_input: dict[str, Any] | None = None,
    ) -> FlowResult:
        """Update the main consumer sensors. @zara"""
        if user_input is not None:
            _store(self._data, user_input, CONSUMER_KEYS)
            return await self.async_step_reconfigure_consumer_details()
        return self.async_show_form(
            step_id="reconfigure_consumers",
            data_schema=_consumer_schema(self._data),
        )

    async def async_step_reconfigure_consumer_details(
        self, user_input: dict[str, Any] | None = None,
    ) -> FlowResult:
        """Update optional heat-pump and wallbox detail sensors. @zara"""
        if user_input is not None:
            _store(self._data, user_input, CONSUMER_DETAIL_KEYS)
            return self._finish_flow()
        return self.async_show_form(
            step_id="reconfigure_consumer_details",
            data_schema=_consumer_detail_schema(self._data),
        )

    @staticmethod
    @callback
    def async_get_options_flow(
        config_entry: config_entries.ConfigEntry,
    ) -> SFMLStatsOptionsFlow:
        """Get the options flow for this handler. @zara"""
        return SFMLStatsOptionsFlow(config_entry)


# ---------------------------------------------------------------------------
# Options Flow — Menu with 3 sub-steps
# ---------------------------------------------------------------------------

class SFMLStatsOptionsFlow(config_entries.OptionsFlow):
    """Handle options flow for SFML Stats. @zara"""

    def __init__(self, config_entry: config_entries.ConfigEntry) -> None:
        """Initialize options flow. @zara"""
        self._config_entry = config_entry

    def _current(self, key: str, default: Any = None) -> Any:
        """Get current value from config entry data. @zara"""
        return self._config_entry.data.get(key, default)

    def _save(self, new_data: dict[str, Any]) -> FlowResult:
        """Persist updated data and close. @zara"""
        for key in (*LEGACY_POWER_ENERGY_SENSOR_KEYS, "sensor_price_total"):
            new_data.pop(key, None)
        self.hass.config_entries.async_update_entry(
            self._config_entry, data=new_data,
        )
        options = self._config_entry.options
        retained = {}
        if CONF_UPDATE_NOTIFICATIONS in options:
            retained[CONF_UPDATE_NOTIFICATIONS] = options[CONF_UPDATE_NOTIFICATIONS]
        return self.async_create_entry(title="", data=retained)

    # ----- Menu -----

    async def async_step_init(
        self, user_input: dict[str, Any] | None = None,
    ) -> FlowResult:
        """Options menu — sensors, pricing, advanced. @zara"""
        if user_input is not None:
            choice = user_input.get("menu_choice")
            if choice == "sensors":
                return await self.async_step_sensors()
            if choice == "consumers":
                return await self.async_step_consumers()
            if choice == "pricing":
                return await self.async_step_pricing()
            if choice == "amortization":
                return await self.async_step_amortization()
            if choice == "smart_charging":
                return await self.async_step_smart_charging()
            if choice == "advanced":
                return await self.async_step_advanced()
            if choice == "sinv":
                return await self.async_step_sinv()

        menu_options = [
            "sensors",
            "consumers",
            "pricing",
            "amortization",
            "smart_charging",
            "advanced",
        ]
        if _sinv_menu_available(self.hass):
            menu_options.append("sinv")
        return self.async_show_menu(
            step_id="init",
            menu_options=menu_options,
        )

    # ----- S-INV module temperature -----

    async def async_step_sinv(
        self, user_input: dict[str, Any] | None = None,
    ) -> FlowResult:
        """Outdoor sensors and optional module sensors for the S-INV page. @zara"""
        from datetime import datetime, timezone

        from .api.sinv import devices_from_registry, mppt_slots, parse_sinv_options

        slots = mppt_slots(devices_from_registry(self.hass))
        module_slots = _sinv_module_slots(slots)
        current = self._config_entry.data
        if user_input is not None:
            flat = {
                key: user_input.get(key)
                for key in ("sinv_outdoor_temperature", "sinv_wind_speed")
            }
            for field, slot in module_slots.items():
                flat[f"{slot['key']}:module_temperature"] = user_input.get(field)
            stored = parse_sinv_options(
                flat,
                slots,
                previous=current if isinstance(current, Mapping) else {},
                now=datetime.now(timezone.utc),
            )
            new_data = {**current}
            for key in list(new_data):
                if key in ("sinv_outdoor_temperature", "sinv_wind_speed") or (
                    isinstance(key, str) and ":" in key and key.split(":", 1)[1] in {"1", "2", "3", "4"}
                ):
                    new_data.pop(key, None)
            new_data.update(stored)
            return self._save(new_data)
        schema: dict[Any, Any] = {
            vol.Optional(
                "sinv_outdoor_temperature",
                description=_suggested(current.get("sinv_outdoor_temperature")),
            ): _entity(domain="sensor", device_class="temperature"),
            vol.Optional(
                "sinv_wind_speed",
                description=_suggested(current.get("sinv_wind_speed")),
            ): _entity(domain="sensor", device_class="wind_speed"),
        }
        for field, slot in module_slots.items():
            record = current.get(str(slot["key"]))
            record = record if isinstance(record, Mapping) else {}
            schema[vol.Optional(
                field,
                description=_suggested(record.get("module_temperature")),
            )] = _entity(domain="sensor", device_class="temperature")
        return self.async_show_form(
            step_id="sinv",
            data_schema=vol.Schema(schema),
            description_placeholders={"devices": _sinv_device_names(slots) or "S-INV"},
        )

    # ----- Sensors (merged Step 1 + 2) -----

    async def async_step_sensors(
        self, user_input: dict[str, Any] | None = None,
    ) -> FlowResult:
        """Edit all sensor mappings. @zara"""
        all_keys = [
            CONF_COUNTRY,
            CONF_SENSOR_HOME_CONSUMPTION,
            CONF_SENSOR_SOLAR_TO_HOUSE, CONF_SENSOR_INVERTER_AC_OUTPUT,
            CONF_WEATHER_ENTITY,
            CONF_SENSOR_BATTERY_SOC, CONF_SENSOR_BATTERY_POWER,
            CONF_SENSOR_SOLAR_TO_BATTERY, CONF_SENSOR_BATTERY_TO_HOUSE,
            CONF_SENSOR_GRID_TO_HOUSE, CONF_SENSOR_GRID_TO_BATTERY,
            CONF_SENSOR_HOUSE_TO_GRID,
            CONF_SENSOR_SMARTMETER_IMPORT, CONF_SENSOR_SMARTMETER_EXPORT,
            CONF_SENSOR_GRID_IMPORT_EXTRA,
            CONF_SENSOR_HEATPUMP_POWER,
            CONF_SENSOR_HEATINGROD_POWER,
            CONF_SENSOR_WALLBOX_POWER,
            CONF_SENSOR_WALLBOX_STATE,
        ]

        errors = {}
        if user_input is not None:
            new_data = {**self._config_entry.data}
            # Country is always present
            new_data[CONF_COUNTRY] = user_input.get(CONF_COUNTRY, DEFAULT_COUNTRY)
            sensor_keys = [k for k in all_keys if k != CONF_COUNTRY]
            _store(new_data, user_input, sensor_keys)
            errors = _battery_errors(new_data)
            if not errors:
                return self._save(new_data)

        def _sv(key: str) -> dict:
            value = user_input.get(key) if user_input is not None else self._current(key)
            return {"suggested_value": value or None}

        return self.async_show_form(
            step_id="sensors",
            description_placeholders=WEBSITE_PLACEHOLDERS,
            errors=errors,
            data_schema=vol.Schema({
                vol.Required(
                    CONF_COUNTRY,
                    default=(user_input or {}).get(CONF_COUNTRY, self._current(CONF_COUNTRY, DEFAULT_COUNTRY)),
                ): selector.SelectSelector(
                    selector.SelectSelectorConfig(
                        options=[
                            selector.SelectOptionDict(value="DE", label="Deutschland"),
                            selector.SelectOptionDict(value="AT", label="Oesterreich"),
                        ],
                        mode=selector.SelectSelectorMode.DROPDOWN,
                    )
                ),
                vol.Optional(CONF_SENSOR_HOME_CONSUMPTION, description=_sv(CONF_SENSOR_HOME_CONSUMPTION)): _entity(device_class="power"),
                vol.Optional(CONF_SENSOR_SOLAR_TO_HOUSE, description=_sv(CONF_SENSOR_SOLAR_TO_HOUSE)): _entity(device_class="power"),
                vol.Optional(CONF_SENSOR_INVERTER_AC_OUTPUT, description=_sv(CONF_SENSOR_INVERTER_AC_OUTPUT)): _entity(device_class="power"),
                vol.Optional(CONF_WEATHER_ENTITY, description=_sv(CONF_WEATHER_ENTITY)): _entity(domain="weather"),
                vol.Optional(CONF_SENSOR_BATTERY_SOC, description=_sv(CONF_SENSOR_BATTERY_SOC)): _entity(device_class="battery"),
                vol.Optional(CONF_SENSOR_BATTERY_POWER, description=_sv(CONF_SENSOR_BATTERY_POWER)): _entity(device_class="power"),
                vol.Optional(CONF_SENSOR_SOLAR_TO_BATTERY, description=_sv(CONF_SENSOR_SOLAR_TO_BATTERY)): _entity(device_class="power"),
                vol.Optional(CONF_SENSOR_BATTERY_TO_HOUSE, description=_sv(CONF_SENSOR_BATTERY_TO_HOUSE)): _entity(device_class="power"),
                vol.Optional(CONF_SENSOR_GRID_TO_HOUSE, description=_sv(CONF_SENSOR_GRID_TO_HOUSE)): _entity(device_class="power"),
                vol.Optional(CONF_SENSOR_GRID_TO_BATTERY, description=_sv(CONF_SENSOR_GRID_TO_BATTERY)): _entity(device_class="power"),
                vol.Optional(CONF_SENSOR_HOUSE_TO_GRID, description=_sv(CONF_SENSOR_HOUSE_TO_GRID)): _entity(device_class="power"),
                vol.Optional(CONF_SENSOR_SMARTMETER_IMPORT, description=_sv(CONF_SENSOR_SMARTMETER_IMPORT)): _entity(device_class="power"),
                vol.Optional(CONF_SENSOR_SMARTMETER_EXPORT, description=_sv(CONF_SENSOR_SMARTMETER_EXPORT)): _entity(device_class="power"),
                vol.Optional(CONF_SENSOR_GRID_IMPORT_EXTRA, description=_sv(CONF_SENSOR_GRID_IMPORT_EXTRA)): _entity(device_class="energy"),
                vol.Optional(CONF_SENSOR_HEATPUMP_POWER, description=_sv(CONF_SENSOR_HEATPUMP_POWER)): _entity(device_class="power"),
                vol.Optional(CONF_SENSOR_HEATINGROD_POWER, description=_sv(CONF_SENSOR_HEATINGROD_POWER)): _entity(device_class="power"),
                vol.Optional(CONF_SENSOR_WALLBOX_POWER, description=_sv(CONF_SENSOR_WALLBOX_POWER)): _entity(device_class="power"),
                vol.Optional(CONF_SENSOR_WALLBOX_STATE, description=_sv(CONF_SENSOR_WALLBOX_STATE)): _entity(domain="sensor"),
            }),
        )

    # ----- Consumer Detail Sensors -----

    async def async_step_consumers(
        self, user_input: dict[str, Any] | None = None,
    ) -> FlowResult:
        """Configure wallbox detail sensors. Stored heat-pump keys stay untouched. @zara"""
        consumer_keys = list(WB_DETAIL_SENSORS)

        if user_input is not None:
            new_data = {**self._config_entry.data}
            for key in consumer_keys:
                val = user_input.get(key)
                if val:
                    new_data[key] = val
                elif key in new_data:
                    del new_data[key]
            return self._save(new_data)

        def _sv(key: str) -> dict:
            v = self._current(key)
            return {"suggested_value": v} if v else {}

        return self.async_show_form(
            step_id="consumers",
            data_schema=vol.Schema({
                vol.Optional(CONF_SENSOR_WB_CHARGE_MODE, description=_sv(CONF_SENSOR_WB_CHARGE_MODE)): _entity(domain="select"),
                vol.Optional(CONF_SENSOR_WB_ENERGY_SESSION, description=_sv(CONF_SENSOR_WB_ENERGY_SESSION)): _entity(device_class="energy"),
            }),
        )

    # ----- Smart Charging -----

    async def async_step_smart_charging(
        self, user_input: dict[str, Any] | None = None,
    ) -> FlowResult:
        """Configure battery plant constants and EMS actuators. @zara"""
        if user_input is not None:
            new_data = {**self._config_entry.data}

            for key in (CONF_BATTERY_CAPACITY, CONF_MAX_CHARGE_POWER_KW):
                if key in user_input and user_input[key] is not None:
                    new_data[key] = user_input[key]

            # SOC Sensor
            soc_sensor = user_input.get(CONF_BATTERY_SOC_SENSOR)
            if soc_sensor:
                new_data[CONF_BATTERY_SOC_SENSOR] = soc_sensor
            elif CONF_BATTERY_SOC_SENSOR in new_data:
                del new_data[CONF_BATTERY_SOC_SENSOR]

            # EMS actuator switches. Each target is an explicit, server-side
            # allowlist entry; the dashboard can never submit an entity ID.
            for key in (
                CONF_SMART_CHARGING_SWITCH,
                CONF_EMS_SURPLUS_SWITCH,
                CONF_EMS_WALLBOX_SWITCH,
                CONF_EMS_HEAT_PUMP_BOOST_SWITCH,
            ):
                entity_id = user_input.get(key)
                if entity_id:
                    new_data[key] = entity_id
                elif key in new_data:
                    del new_data[key]

            return self._save(new_data)

        def _sv(key: str) -> dict:
            v = self._current(key)
            return {"suggested_value": v} if v else {}

        return self.async_show_form(
            step_id="smart_charging",
            data_schema=vol.Schema({
                vol.Required(
                    CONF_BATTERY_CAPACITY,
                    default=self._current(CONF_BATTERY_CAPACITY, DEFAULT_BATTERY_CAPACITY),
                ): _number(0, 200, 0.1, unit="kWh"),
                vol.Required(
                    CONF_MAX_CHARGE_POWER_KW,
                    default=self._current(CONF_MAX_CHARGE_POWER_KW, 0.0),
                ): _number(0, 50, 0.1, unit="kW"),
                vol.Optional(
                    CONF_BATTERY_SOC_SENSOR,
                    description=_sv(CONF_BATTERY_SOC_SENSOR),
                ): _entity(device_class="battery"),
                vol.Optional(
                    CONF_SMART_CHARGING_SWITCH,
                    description=_sv(CONF_SMART_CHARGING_SWITCH),
                ): _entity(domain="switch"),
                vol.Optional(
                    CONF_EMS_SURPLUS_SWITCH,
                    description=_sv(CONF_EMS_SURPLUS_SWITCH),
                ): _entity(domain="switch"),
                vol.Optional(
                    CONF_EMS_WALLBOX_SWITCH,
                    description=_sv(CONF_EMS_WALLBOX_SWITCH),
                ): _entity(domain="switch"),
                vol.Optional(
                    CONF_EMS_HEAT_PUMP_BOOST_SWITCH,
                    description=_sv(CONF_EMS_HEAT_PUMP_BOOST_SWITCH),
                ): _entity(domain="switch"),
            }),
        )

    # ----- Pricing (read-only GPM info) -----

    async def async_step_pricing(
        self, user_input: dict[str, Any] | None = None,
    ) -> FlowResult:
        """Show where prices are configured. No STATS price input. @zara"""
        if user_input is not None:
            return self._save({**self._config_entry.data})

        from .core.price_mode import resolve_price_mode, gpm_snapshot

        merged = {**self._config_entry.data, **self._config_entry.options}
        snapshot = gpm_snapshot(self.hass) or {}
        mode = resolve_price_mode(self.hass, merged)
        current_price = snapshot.get("tariff_label") or "—"
        coordinator = None
        for entry_data in self.hass.data.get(DOMAIN, {}).values():
            if isinstance(entry_data, dict) and entry_data.get("gpm_coordinator") is not None:
                coordinator = entry_data["gpm_coordinator"]
                break
        live = getattr(coordinator, "data", None) or {}
        if live.get("total_price") is not None:
            current_price = f"{live.get('total_price')} ct/kWh"
        return self.async_show_form(
            step_id="pricing",
            data_schema=vol.Schema({}),
            description_placeholders={
                "price_mode": mode,
                "tariff_label": str(snapshot.get("tariff_label") or "—"),
                "current_price": str(current_price),
            },
        )

    async def async_step_amortization(
        self, user_input: dict[str, Any] | None = None,
    ) -> FlowResult:
        """Edit PV investment and amortization assumptions. @zara"""
        keys = [
            CONF_AMORTIZATION_INVESTMENT_EUR,
            CONF_AMORTIZATION_SUBSIDY_EUR,
            CONF_AMORTIZATION_COMMISSIONING_DATE,
            CONF_AMORTIZATION_ANNUAL_RUNNING_COSTS_EUR,
            CONF_AMORTIZATION_PRICE_INCREASE_PERCENT,
            CONF_AMORTIZATION_DEGRADATION_PERCENT,
        ]
        if user_input is not None:
            new_data = {**self._config_entry.data}
            for key in keys:
                value = user_input.get(key)
                if value is None or (isinstance(value, str) and not value.strip()):
                    new_data.pop(key, None)
                else:
                    new_data[key] = value
            return self._save(new_data)

        return self.async_show_form(
            step_id="amortization",
            data_schema=vol.Schema({
                vol.Optional(
                    CONF_AMORTIZATION_INVESTMENT_EUR,
                    default=self._current(CONF_AMORTIZATION_INVESTMENT_EUR, DEFAULT_AMORTIZATION_INVESTMENT_EUR),
                ): _number(0, 250000, 100, unit="EUR"),
                vol.Optional(
                    CONF_AMORTIZATION_SUBSIDY_EUR,
                    default=self._current(CONF_AMORTIZATION_SUBSIDY_EUR, DEFAULT_AMORTIZATION_SUBSIDY_EUR),
                ): _number(0, 250000, 100, unit="EUR"),
                vol.Optional(
                    CONF_AMORTIZATION_COMMISSIONING_DATE,
                    default=self._current(CONF_AMORTIZATION_COMMISSIONING_DATE, ""),
                ): str,
                vol.Optional(
                    CONF_AMORTIZATION_ANNUAL_RUNNING_COSTS_EUR,
                    default=self._current(
                        CONF_AMORTIZATION_ANNUAL_RUNNING_COSTS_EUR,
                        DEFAULT_AMORTIZATION_ANNUAL_RUNNING_COSTS_EUR,
                    ),
                ): _number(0, 20000, 10, unit="EUR/Jahr"),
                vol.Optional(
                    CONF_AMORTIZATION_PRICE_INCREASE_PERCENT,
                    default=self._current(
                        CONF_AMORTIZATION_PRICE_INCREASE_PERCENT,
                        DEFAULT_AMORTIZATION_PRICE_INCREASE_PERCENT,
                    ),
                ): _number(-10, 20, 0.1, unit="%/Jahr"),
                vol.Optional(
                    CONF_AMORTIZATION_DEGRADATION_PERCENT,
                    default=self._current(
                        CONF_AMORTIZATION_DEGRADATION_PERCENT,
                        DEFAULT_AMORTIZATION_DEGRADATION_PERCENT,
                    ),
                ): _number(0, 10, 0.1, unit="%/Jahr"),
            }),
        )

    # ----- Advanced -----

    async def async_step_advanced(
        self, user_input: dict[str, Any] | None = None,
    ) -> FlowResult:
        """Advanced: panels, forecast comparison, display settings. @zara"""
        if user_input is not None:
            new_data = {**self._config_entry.data}

            # Settings
            if CONF_SHOW_PANEL_GROUPS in user_input:
                new_data[CONF_SHOW_PANEL_GROUPS] = user_input[CONF_SHOW_PANEL_GROUPS]
            if CONF_COST_TRACKING_ENABLED in user_input:
                new_data[CONF_COST_TRACKING_ENABLED] = bool(
                    user_input[CONF_COST_TRACKING_ENABLED]
                )
            if CONF_REGISTER_CARDS in user_input:
                new_data[CONF_REGISTER_CARDS] = bool(user_input[CONF_REGISTER_CARDS])
            # Billing start (convert string dropdown values back to int)
            for key in [CONF_BILLING_START_MONTH, CONF_BILLING_START_DAY]:
                if key in user_input:
                    try:
                        new_data[key] = int(user_input[key])
                    except (ValueError, TypeError):
                        new_data[key] = user_input[key]

            _store(new_data, user_input, [
                CONF_STORAGE_BALANCE_START_DATE,
                CONF_STORAGE_BALANCE_OPENING_KWH,
                CONF_STORAGE_BALANCE_EFFICIENCY_PERCENT,
            ])

            # Panel group names
            raw = user_input.get("panel_group_names_input", "").strip()
            mapping: dict[str, str] = {}
            if raw:
                for entry in raw.split(","):
                    if "=" in entry:
                        old, new = entry.split("=", 1)
                        old, new = old.strip(), new.strip()
                        if old and new:
                            mapping[old] = new
            new_data[CONF_PANEL_GROUP_NAMES] = mapping

            # Forecast comparison
            fc_keys = [
                CONF_FORECAST_ENTITY_1, CONF_FORECAST_ENTITY_1_NAME,
                CONF_FORECAST_ENTITY_2, CONF_FORECAST_ENTITY_2_NAME,
            ]
            _store(new_data, user_input, fc_keys)

            return self._save(new_data)

        def _sv(key: str) -> dict:
            return {"suggested_value": self._current(key) or None}

        existing_mapping = self._current(CONF_PANEL_GROUP_NAMES, {})
        if existing_mapping and isinstance(existing_mapping, dict):
            mapping_default = ", ".join(f"{k}={v}" for k, v in existing_mapping.items())
        else:
            mapping_default = ""

        return self.async_show_form(
            step_id="advanced",
            data_schema=vol.Schema({
                vol.Required(
                    CONF_BILLING_START_MONTH,
                    default=str(self._current(CONF_BILLING_START_MONTH, DEFAULT_BILLING_START_MONTH)),
                ): selector.SelectSelector(selector.SelectSelectorConfig(
                    options=[selector.SelectOptionDict(value=str(k), label=v) for k, v in MONTHS_EN.items()],
                    mode=selector.SelectSelectorMode.DROPDOWN,
                )),
                vol.Required(
                    CONF_BILLING_START_DAY,
                    default=str(self._current(CONF_BILLING_START_DAY, DEFAULT_BILLING_START_DAY)),
                ): selector.SelectSelector(selector.SelectSelectorConfig(
                    options=[selector.SelectOptionDict(value=str(i), label=str(i)) for i in range(1, 29)],
                    mode=selector.SelectSelectorMode.DROPDOWN,
                )),
                vol.Optional(
                    CONF_SHOW_PANEL_GROUPS,
                    default=self._current(CONF_SHOW_PANEL_GROUPS, False),
                ): selector.BooleanSelector(),
                vol.Optional(
                    CONF_COST_TRACKING_ENABLED,
                    default=self._current(CONF_COST_TRACKING_ENABLED, True),
                ): selector.BooleanSelector(),
                vol.Optional(
                    CONF_REGISTER_CARDS,
                    default=self._current(CONF_REGISTER_CARDS, True),
                ): selector.BooleanSelector(),

                vol.Optional(
                    CONF_STORAGE_BALANCE_START_DATE,
                    description=_suggested(self._current(CONF_STORAGE_BALANCE_START_DATE)),
                ): selector.DateSelector(),
                vol.Optional(
                    CONF_STORAGE_BALANCE_OPENING_KWH,
                    description=_suggested(self._current(CONF_STORAGE_BALANCE_OPENING_KWH)),
                ): vol.All(selector.NumberSelector(selector.NumberSelectorConfig(
                    min=0, step="any", unit_of_measurement="kWh",
                    mode=selector.NumberSelectorMode.BOX,
                )), vol.Range(min=0)),
                vol.Optional(
                    CONF_STORAGE_BALANCE_EFFICIENCY_PERCENT,
                    description=_suggested(self._current(CONF_STORAGE_BALANCE_EFFICIENCY_PERCENT)),
                ): vol.All(_number(0, 100, 0.01, "%"), vol.Range(min=0, min_included=False, max=100)),

                # --- Panel Groups ---
                vol.Optional("panel_group_names_input", default=mapping_default): selector.TextSelector(
                    selector.TextSelectorConfig(type=selector.TextSelectorType.TEXT, multiline=True)
                ),

                # --- Forecast Comparison ---
                vol.Optional(CONF_FORECAST_ENTITY_1, description=_sv(CONF_FORECAST_ENTITY_1)): _entity(domain="sensor"),
                vol.Optional(CONF_FORECAST_ENTITY_1_NAME, default=self._current(CONF_FORECAST_ENTITY_1_NAME, DEFAULT_FORECAST_ENTITY_1_NAME)): str,
                vol.Optional(CONF_FORECAST_ENTITY_2, description=_sv(CONF_FORECAST_ENTITY_2)): _entity(domain="sensor"),
                vol.Optional(CONF_FORECAST_ENTITY_2_NAME, default=self._current(CONF_FORECAST_ENTITY_2_NAME, DEFAULT_FORECAST_ENTITY_2_NAME)): str,
            }),
        )
