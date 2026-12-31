"""Home Assistant entities for advisory air-conditioning planning."""

from __future__ import annotations

from typing import Any

from homeassistant.components.binary_sensor import (
    BinarySensorEntity,
    BinarySensorEntityDescription,
)
from homeassistant.components.sensor import (
    SensorDeviceClass,
    SensorEntity,
    SensorEntityDescription,
    SensorStateClass,
)
from homeassistant.components.switch import SwitchEntity, SwitchEntityDescription
from homeassistant.config_entries import ConfigEntry
from homeassistant.const import EntityCategory, UnitOfEnergy
from homeassistant.helpers.restore_state import RestoreEntity

from .automation import device_info

AC_BINARY_SENSORS = tuple(
    BinarySensorEntityDescription(key=f"ac_{key}", translation_key=f"ac_{key}")
    for key in (
        "cooling_window_active",
        "precool_recommended",
        "heating_window_active",
        "operation_deferrable",
        "heat_warning_active",
        "low_price_window_active",
    )
)

AC_SENSORS = (
    SensorEntityDescription(
        key="ac_consumption_forecast_today",
        translation_key="ac_consumption_forecast_today",
        device_class=SensorDeviceClass.ENERGY,
        native_unit_of_measurement=UnitOfEnergy.KILO_WATT_HOUR,
        suggested_display_precision=2,
    ),
    SensorEntityDescription(
        key="ac_consumption_forecast_tomorrow",
        translation_key="ac_consumption_forecast_tomorrow",
        device_class=SensorDeviceClass.ENERGY,
        native_unit_of_measurement=UnitOfEnergy.KILO_WATT_HOUR,
        suggested_display_precision=2,
    ),
    SensorEntityDescription(
        key="ac_cooling_demand_today",
        translation_key="ac_cooling_demand_today",
        device_class=SensorDeviceClass.ENERGY,
        native_unit_of_measurement=UnitOfEnergy.KILO_WATT_HOUR,
        suggested_display_precision=1,
    ),
    SensorEntityDescription(
        key="ac_device_choice_savings",
        translation_key="ac_device_choice_savings",
        native_unit_of_measurement="EUR",
        state_class=SensorStateClass.MEASUREMENT,
        entity_category=EntityCategory.DIAGNOSTIC,
        suggested_display_precision=2,
    ),
)

AC_UNIT_MODES = ["cool", "heat", "dry", "off", "none"]

AC_POLICY_SWITCH = SwitchEntityDescription(
    key="ac_optimization",
    translation_key="ac_optimization",
    entity_category=EntityCategory.CONFIG,
)

_TOTAL_KEYS = {
    "ac_consumption_forecast_today": "consumption_forecast_kwh_today",
    "ac_consumption_forecast_tomorrow": "consumption_forecast_kwh_tomorrow",
    "ac_cooling_demand_today": "cooling_demand_kwh_today",
}


class _ACEntity:
    _attr_has_entity_name = True

    def __init__(self, engine: Any, entry: ConfigEntry) -> None:
        self.engine = engine
        self._attr_device_info = device_info(entry.entry_id)

    @property
    def _section(self) -> dict[str, Any]:
        section = self.engine.section()
        return section if isinstance(section, dict) else {}

    async def async_added_to_hass(self) -> None:
        self.async_on_remove(self.engine.add_listener(self.async_write_ha_state))  # type: ignore[attr-defined]


class EAIAirConditioningBinarySensor(_ACEntity, BinarySensorEntity):
    def __init__(self, engine: Any, entry: ConfigEntry, description: BinarySensorEntityDescription) -> None:
        super().__init__(engine, entry)
        self.entity_description = description
        self._attr_unique_id = f"{entry.entry_id}_air_conditioning_{description.key}"

    @property
    def is_on(self) -> bool:
        key = self.entity_description.key.removeprefix("ac_")
        return bool((self._section.get("signals") or {}).get(key))

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        section = self._section
        return {
            "passive_signal": True,
            "control_services_called": False,
            "automation_ready": bool(section.get("automation_ready")),
            "status": section.get("status"),
        }


class EAIAirConditioningSensor(_ACEntity, SensorEntity):
    def __init__(self, engine: Any, entry: ConfigEntry, description: SensorEntityDescription) -> None:
        super().__init__(engine, entry)
        self.entity_description = description
        self._attr_unique_id = f"{entry.entry_id}_air_conditioning_{description.key}"

    @property
    def native_value(self) -> Any:
        key = self.entity_description.key
        section = self._section
        if key == "ac_device_choice_savings":
            return (section.get("device_choice") or {}).get("net_savings_eur_30d")
        return (section.get("totals") or {}).get(_TOTAL_KEYS[key])

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        section = self._section
        if self.entity_description.key == "ac_device_choice_savings":
            return dict(section.get("device_choice") or {})
        return {
            "estimated_value": True,
            "status": section.get("status"),
            "assumed_eer": (section.get("totals") or {}).get("assumed_eer"),
        }


class EAIAirConditioningUnitSensor(_ACEntity, SensorEntity):
    """Recommended operation of one indoor unit."""

    _attr_device_class = SensorDeviceClass.ENUM
    _attr_options = AC_UNIT_MODES
    _attr_translation_key = "ac_unit_recommendation"
    _unrecorded_attributes = frozenset({"explanation", "diagnostics", "hvac_modes"})

    def __init__(self, engine: Any, entry: ConfigEntry, unit_id: str, name: str) -> None:
        super().__init__(engine, entry)
        self.unit_id = unit_id
        self._attr_unique_id = f"{entry.entry_id}_air_conditioning_unit_{unit_id}"
        self._attr_translation_placeholders = {"name": name}

    @property
    def _unit(self) -> dict[str, Any]:
        for unit in self._section.get("units") or []:
            if isinstance(unit, dict) and unit.get("id") == self.unit_id:
                return unit
        return {}

    @property
    def native_value(self) -> str | None:
        mode = self._unit.get("recommended_mode")
        return mode if mode in AC_UNIT_MODES else None

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        unit = self._unit
        return {
            key: unit.get(key)
            for key in (
                "climate_entity",
                "outdoor_unit",
                "priority",
                "supported",
                "unsupported_reason",
                "data_stage",
                "reason",
                "recommended_setpoint_c",
                "setpoint_offset_k",
                "valid_until",
                "start_permitted",
                "start_status",
                "allocated_pv_kwh",
                "cooling_demand_kwh_today",
                "consumption_forecast_kwh_today",
                "model_status",
                "room_temp_c",
                "humidity_percent",
                "hvac_modes",
                "diagnostics",
                "explanation",
            )
        } | {
            "automation_ready": bool(self._section.get("automation_ready")),
            "passive_signal": True,
            "control_services_called": False,
        }


class EAIAirConditioningPolicySwitch(_ACEntity, SwitchEntity, RestoreEntity):
    def __init__(self, engine: Any, entry: ConfigEntry) -> None:
        super().__init__(engine, entry)
        self.entity_description = AC_POLICY_SWITCH
        self._attr_unique_id = f"{entry.entry_id}_air_conditioning_{AC_POLICY_SWITCH.key}"

    async def async_added_to_hass(self) -> None:
        await super().async_added_to_hass()
        if (last_state := await self.async_get_last_state()) is not None:
            self.engine.set_policy(last_state.state == "on")

    @property
    def is_on(self) -> bool:
        return bool(self.engine.policy_enabled)

    async def async_turn_on(self, **kwargs: Any) -> None:
        self.engine.set_policy(True)

    async def async_turn_off(self, **kwargs: Any) -> None:
        self.engine.set_policy(False)


def binary_sensors(runtime: Any, entry: ConfigEntry) -> list[BinarySensorEntity]:
    engine = getattr(runtime, "air_conditioning", None)
    if engine is None:
        return []
    return [EAIAirConditioningBinarySensor(engine, entry, description) for description in AC_BINARY_SENSORS]


def sensors(runtime: Any, entry: ConfigEntry) -> list[SensorEntity]:
    engine = getattr(runtime, "air_conditioning", None)
    if engine is None:
        return []
    _outdoor, indoor = engine.units
    entities: list[SensorEntity] = [EAIAirConditioningSensor(engine, entry, description) for description in AC_SENSORS]
    entities.extend(EAIAirConditioningUnitSensor(engine, entry, unit.id, unit.name) for unit in indoor)
    return entities


def switches(runtime: Any, entry: ConfigEntry) -> list[SwitchEntity]:
    engine = getattr(runtime, "air_conditioning", None)
    return [] if engine is None else [EAIAirConditioningPolicySwitch(engine, entry)]
