# ******************************************************************************
# @copyright (C) 2026 Zara-Toorox - Solar Forecast Stats x86 DB-Version part of Solar Forecast ML DB
# * This program is protected by a Proprietary Non-Commercial License.
# 1. Personal and Educational use only.
# 2. COMMERCIAL USE AND AI TRAINING ARE STRICTLY PROHIBITED.
# 3. Clear attribution to "Zara-Toorox" is required.
# * Full license terms: https://github.com/Zara-Toorox/ha-solar-forecast-ml/blob/main/LICENSE
# ******************************************************************************
"""Deterministic example household for the energy report. No customer data is read."""

from __future__ import annotations

import math
from datetime import date, timedelta
from typing import Any

from ..core import energy_report as report
from ..core import energy_story as story

KWP = 9.8
_PRICE_CT = 31.4
_FEED_IN_CT = 8.1
_FEE_EUR_DAY = 0.42
_CAPACITY_KWH = 9.0
_EFFICIENCY = 0.92
_CHARGE_HOURS = (1, 2, 3, 4)
# Order in which the battery serves the home: evening first, then the night.
_DISCHARGE_ORDER = (*range(17, 24), 16, *range(0, 16))
_PRICE_SHAPE = (-6, -7, -8, -8, -7, -4, 1, 5, 6, 3, 0, -2, -3, -3, -1, 1, 4, 9, 11, 8, 4, 0, -2, -4)
_HOME_SHAPE = (3, 3, 3, 3, 3, 4, 6, 8, 7, 5, 4, 5, 6, 5, 4, 4, 5, 8, 10, 9, 7, 6, 5, 4)
DEVICES = (
    {"id": "demo_dishwasher", "name": "Geschirrspüler", "icon": "plug", "color": "#c88e66"},
    {"id": "demo_dryer", "name": "Trockner", "icon": "plug", "color": "#8cb9dc"},
    {"id": "demo_server", "name": "Heimserver", "icon": "plug", "color": "#8fcaa6"},
    {"id": "demo_fridge", "name": "Kühlschrank", "icon": "plug", "color": "#ffca7a"},
)


def _noise(day: date, salt: int) -> float:
    """Repeatable value between 0 and 1."""
    raw = math.sin(day.toordinal() * 12.9898 + salt * 78.233) * 43758.5453
    return raw - math.floor(raw)


def _irradiation(day: date) -> float:
    season = 2.75 - 2.25 * math.cos((day.timetuple().tm_yday - 10) / 365.25 * 2 * math.pi)
    return max(0.15, season * (0.45 + 0.85 * _noise(day, 1)))


def _price(day: date, hour: int) -> float:
    """Example dynamic tariff in ct/kWh with a few expensive days."""
    level = _PRICE_CT + 5.0 * (_noise(day, 9) - 0.5)
    swing = 2.2 if _noise(day, 10) > 0.93 else 1.0
    return level + swing * _PRICE_SHAPE[hour]


def _hours(day: date, values: dict[str, float]) -> list[dict[str, Any]]:
    """Spread one example day over its hours. The sums equal the daily values."""
    half = 4.0 + 3.6 * (1.0 - math.cos((day.timetuple().tm_yday - 10) / 365.25 * 2 * math.pi)) / 2.0
    sun = [max(0.0, math.cos((hour + 0.5 - 13.0) / half * math.pi / 2.0))
           if abs(hour + 0.5 - 13.0) < half else 0.0 for hour in range(24)]
    sun_total, home_total = math.fsum(sun), math.fsum(_HOME_SHAPE)
    direct = [values[report.PV_HOUSE] * part / sun_total for part in sun]
    open_home = [(values[report.HOME] - values[report.PV_HOUSE]) * part / home_total for part in _HOME_SHAPE]
    left, battery, level = values[report.BATTERY_HOUSE], [0.0] * 24, [0.0] * 24
    for hour in _DISCHARGE_ORDER:
        battery[hour] = min(open_home[hour], left)
        left -= battery[hour]
        level[hour] = left
    charge = values[report.GRID_BATTERY] / len(_CHARGE_HOURS)
    return [{
        "date": day.isoformat(), "hour": hour, "solar_to_house_kwh": direct[hour],
        "battery_to_house_kwh": battery[hour], "grid_to_house_kwh": open_home[hour] - battery[hour],
        "grid_to_battery_kwh": charge if hour in _CHARGE_HOURS else 0.0,
        "solar_to_battery_kwh": values[report.PV_BATTERY] * sun[hour] / sun_total,
        "home_consumption_kwh": direct[hour] + open_home[hour],
        "battery_soc_end": min(95.0, 10.0 + 85.0 * level[hour] / _CAPACITY_KWH),
    } for hour in range(24)]


def household(today: date) -> dict[str, Any]:
    days: dict[str, dict[str, float | None]] = {}
    costs: dict[str, float | None] = {}
    saved: dict[str, tuple[float, float]] = {}
    grid_use: dict[str, tuple[float, float, float]] = {}
    readings: dict[str, dict[str, float]] = {item["id"]: {} for item in DEVICES}
    day = date(today.year - 2, 1, 1)
    while day < today:
        age = today.year - day.year
        solar = _irradiation(day) * KWP * 0.83 * (1.0 + 0.006 * age)
        cold = max(0.0, math.cos((day.timetuple().tm_yday - 15) / 365.25 * 2 * math.pi))
        heatpump = 1.2 + 11.5 * cold * (0.8 + 0.4 * _noise(day, 2)) * (1.0 + 0.09 * age)
        wallbox = (5.0 + 14.0 * _noise(day, 4)) if _noise(day, 3) > 0.68 else 0.0
        devices = {
            "demo_dishwasher": 0.9 if _noise(day, 5) > 0.35 else 0.0,
            "demo_dryer": (1.6 if _noise(day, 6) > 0.6 else 0.0) * (1.0 + 0.45 * min(age, 1)),
            "demo_server": 1.35 if age else 0.82,
            "demo_fridge": 0.62 + 0.12 * _noise(day, 7),
        }
        home = 6.4 + 2.4 * _noise(day, 8) + heatpump + wallbox + math.fsum(devices.values())
        direct = min(solar * 0.42, home * 0.62)
        room = (home - direct) / _EFFICIENCY
        stored = min(_CAPACITY_KWH, (solar - direct) * 0.7, room)
        charge = min(4.0, room - stored) if cold > 0.6 else 0.0
        battery = (stored + charge) * _EFFICIENCY
        grid = home - direct - battery
        text = day.isoformat()
        days[text] = {
            report.SOLAR: solar, report.HOME: home, report.IMPORT: grid + charge,
            report.EXPORT: solar - direct - stored, report.PV_HOUSE: direct,
            report.PV_BATTERY: stored, report.BATTERY_HOUSE: battery, report.GRID_HOUSE: grid,
            report.GRID_BATTERY: charge, "consumer_heatpump_day_kwh": heatpump,
            "consumer_heatingrod_day_kwh": 0.0, report.WALLBOX: wallbox,
        }
        hours = [(row, _price(day, row["hour"])) for row in _hours(day, days[text])]
        costs[text] = math.fsum(
            (row["grid_to_house_kwh"] + row["grid_to_battery_kwh"]) * price for row, price in hours) / 100.0
        saved[text] = (
            math.fsum(row["solar_to_house_kwh"] * price for row, price in hours) / 100.0,
            (math.fsum((row["battery_to_house_kwh"] - row["grid_to_battery_kwh"]) * price
                       for row, price in hours) - stored * _FEED_IN_CT) / 100.0,
        )
        share = charge / (stored + charge) if charge else 0.0
        grid_use[text] = (
            battery * share, math.fsum(row["battery_to_house_kwh"] * price for row, price in hours) * share / 100.0,
            math.fsum(row["grid_to_battery_kwh"] * price for row, price in hours) / 100.0,
        )
        for key, value in devices.items():
            readings[key][text] = value
        day += timedelta(days=1)
    return {"days": days, "costs": costs, "readings": readings, "saved": saved, "grid_use": grid_use}


def _autarky(days, wanted) -> float | None:
    home = math.fsum(days[day][report.HOME] for day in wanted if day in days)
    own = math.fsum(
        days[day][report.PV_HOUSE] + max(
            0.0, days[day][report.BATTERY_HOUSE] - days[day][report.GRID_BATTERY] * _EFFICIENCY)
        for day in wanted if day in days
    )
    return own / home * 100.0 if home > 0 else None


def _display(days, wanted) -> dict[str, Any]:
    return {"mode": "exact", "value": _autarky(days, wanted),
            "basis_days": sum(day in days for day in wanted)}


def _statement(data, start: str, end: str) -> dict[str, Any]:
    wanted = [day for day in data["days"] if start <= day <= end]
    if not wanted:
        return {}

    def total(metric: str) -> float:
        return math.fsum(data["days"][day][metric] for day in wanted)

    cost = math.fsum(data["costs"][day] for day in wanted)
    feed = total(report.EXPORT) * _FEED_IN_CT / 100.0
    saved = math.fsum(sum(data["saved"][day]) for day in wanted)
    imported = total(report.IMPORT)
    fee = _FEE_EUR_DAY * len(wanted)
    solar = total(report.SOLAR)
    return {
        "pv_self_consumption_percent": (
            (total(report.PV_HOUSE) + total(report.PV_BATTERY)) / solar * 100.0 if solar else None
        ),
        "energy_cost_eur": cost, "energy_cost_eur_priced_part": cost, "base_fee_eur": fee,
        "feed_in_revenue_eur": feed, "self_consumption_savings_eur": saved,
        "net_benefit_eur": saved + feed - cost - fee,
        "avg_price_ct": cost / imported * 100.0 if imported else None,
        "complete": True, "unpriced_import_kwh": 0.0,
    }


def _battery_value(data, month: str) -> dict[str, float | None]:
    wanted = [day for day in data["days"] if day[:7] == month]
    used = math.fsum(data["days"][day][report.BATTERY_HOUSE] for day in wanted)
    return {"benefit_eur": math.fsum(data["saved"][day][1] for day in wanted) if wanted else None,
            "valued_kwh": used, "discharged_kwh": used,
            **{name: math.fsum(data["grid_use"][day][i] for day in wanted)
               for i, name in enumerate(("grid_kwh", "grid_value_eur", "grid_cost_eur"))}}


def _wallbox(data, start: str, end: str) -> dict[str, Any]:
    kwh = math.fsum(
        values[report.WALLBOX] for day, values in data["days"].items() if start <= day <= end
    )
    return {"kwh": kwh, "avg_price_ct": _PRICE_CT, "cost_eur": kwh * _PRICE_CT / 100.0, "complete": True}


def section(name: str, params: dict[str, Any], today: date) -> dict[str, Any]:
    """One section in the live structure."""
    data = household(today)
    days, costs, readings = data["days"], data["costs"], data["readings"]
    months = report.available_months(days, today)
    if name == "comparison":
        result = report.comparison(
            days, year=params.get("year"), compare=params.get("compare"), today=today,
            autarky=lambda wanted: _display(days, wanted),
            cost=lambda wanted: (math.fsum(costs[day] for day in wanted), True),
        )
        result["consumers"] = report.consumer_changes(
            DEVICES, readings, year=result["year"], compare=result["compare_year"], today=today,
        )
        return result
    if name == "month":
        sheet = report.month_sheet(
            days, costs, month=params.get("month") or report.default_month(months, today), today=today,
            statement=lambda start, end: _statement(data, start, end), corrected=set(),
            autarky=lambda wanted: _display(days, wanted), devices=DEVICES, readings=readings,
        )
        rows = [row for day, values in days.items() if day[:7] == sheet["month"]
                for row in _hours(date.fromisoformat(day), values)]
        hours = story.month_hours(
            rows, lambda day, hour: _price(date.fromisoformat(day), hour), today.isoformat())
        return {"available_months": months, **sheet, "story": story.month_story(
            sheet, days, hours, today.isoformat(), lambda month: _battery_value(data, month),
            _EFFICIENCY * 100.0,
        )}
    if name == "charging":
        month = params.get("month") or report.default_month(months, today)
        source = params.get("source") or "wallbox"
        sources = [{"id": "wallbox", "name": "Wallbox", "kind": "wallbox"}] + [
            {"id": item["id"], "name": item["name"], "kind": "device"} for item in DEVICES
        ]
        if source not in {item["id"] for item in sources}:
            raise ValueError("invalid_source")
        sheet = (
            report.charging_wallbox(month, today, lambda start, end: _wallbox(data, start, end))
            if source == "wallbox" else report.charging_device(month, today, readings[source])
        )
        return {"month": month, "available_months": months, "source": source, "sources": sources,
                "configured": True, **sheet}
    if name == "plant":
        solar = {day: values[report.SOLAR] for day, values in days.items()}
        grouped: dict[str, list[float]] = {}
        for text in solar:
            grouped.setdefault(text[:7], []).append(_irradiation(date.fromisoformat(text)))
        monthly = [
            {"month": key, "values": {"solar_radiation": {
                "avg": math.fsum(values) / len(values) * 1000.0 / 24.0, "count": len(values)}}}
            for key, values in grouped.items()
        ]
        return report.plant_check(
            report.station_month_ratios(solar, monthly, today), month=params.get("month"),
            source="station", kwp=KWP, today=today,
        )
    if name == "review":
        shown = {day: dict(values) for day, values in days.items()}
        spike = (today - timedelta(days=6)).isoformat()
        hour_day = (today - timedelta(days=3)).isoformat()
        gap = [(today - timedelta(days=offset)).isoformat() for offset in (17, 16)]
        shown[spike][report.IMPORT] = 14_200.0
        for day in gap:
            shown[day] = {}
        return report.review_events(
            shown, [(hour_day, hour, "consumer_wallbox_kwh", 412.0) for hour in (14, 15)],
            span=params.get("days") or 90, today=today, context={"installed_kwp": KWP},
            corrected={}, independent_solar={}, confirmed={},
        )
    raise ValueError("invalid_section")
