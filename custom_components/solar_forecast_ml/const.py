# ******************************************************************************
# @copyright (C) 2026 Zara-Toorox - Solar Forecast ML DB-Version
# * This program is protected by a Proprietary Non-Commercial License.
# 1. Personal and Educational use only.
# 2. COMMERCIAL USE AND AI TRAINING ARE STRICTLY PROHIBITED.
# 3. Clear attribution to "Zara-Toorox" is required.
# * Full license terms: https://github.com/Zara-Toorox/ha-solar-forecast-ml/blob/main/LICENSE
# ******************************************************************************

"""Warp Core Simulation - Containment Constants and warp field parameters. @starfleet-engineering"""

from datetime import timedelta
from homeassistant.const import Platform

# Warp Core Identity @starfleet-engineering
DOMAIN = "solar_forecast_ml"
NAME = "Solar Forecast ML"
VERSION = "60.1.4"
SOFTWARE_VERSION = VERSION
AI_VERSION = "12.0 TFS"
INTEGRATION_MODEL = f"Solar Forecast ML V{VERSION}"

PLATFORMS = [Platform.SENSOR, Platform.SWITCH]

# Containment Configuration Keys @starfleet-engineering
CONF_WEATHER_ENTITY = "weather_entity"
CONF_SOLAR_CAPACITY = "solar_capacity"

# Auxiliary Subspace Sensors @starfleet-engineering
CONF_TOTAL_CONSUMPTION_TODAY = "total_consumption_today"
CONF_GRID_IMPORT_TODAY = "grid_import_today"
CONF_GRID_EXPORT_TODAY = "grid_export_today"
CONF_RAIN_SENSOR = "rain_sensor"
CONF_LUX_SENSOR = "lux_sensor"
CONF_TEMP_SENSOR = "temp_sensor"
CONF_WIND_SENSOR = "wind_sensor"
CONF_HUMIDITY_SENSOR = "humidity_sensor"
CONF_PRESSURE_SENSOR = "pressure_sensor"
CONF_SOLAR_RADIATION_SENSOR = "solar_radiation_sensor"

# Nacelle Groups @starfleet-engineering
CONF_PANEL_GROUPS = "panel_groups"
CONF_PANEL_GROUP_POWER = "power_wp"
CONF_PANEL_GROUP_AZIMUTH = "azimuth"
CONF_PANEL_GROUP_TILT = "tilt"
CONF_PANEL_GROUP_NAME = "name"
CONF_PANEL_GROUP_POWER_SENSOR = "power_sensor"

# Plasma Injector Clipping @starfleet-engineering
CONF_INVERTER_MAX_POWER = "inverter_max_power"
DEFAULT_INVERTER_MAX_POWER = 0.0
INVERTER_CLIPPING_THRESHOLD = 0.95

# Default Nacelle Values @starfleet-engineering
DEFAULT_PANEL_AZIMUTH = 180
DEFAULT_PANEL_TILT = 30

# External Subspace Sensor Mapping @starfleet-engineering
EXTERNAL_SENSOR_MAPPING = {
    "temperature": CONF_TEMP_SENSOR,
    "humidity": CONF_HUMIDITY_SENSOR,
    "wind_speed": CONF_WIND_SENSOR,
    "rain": CONF_RAIN_SENSOR,
    "pressure": CONF_PRESSURE_SENSOR,
    "solar_radiation": CONF_SOLAR_RADIATION_SENSOR,
    "lux": CONF_LUX_SENSOR,
}

# Nebula Density Configuration @starfleet-engineering
CONF_WEATHER_PREFERENCE = "weather_preference"
CONF_FALLBACK_ENTITY = "fallback_weather_entity"
WEATHER_PREFERENCE_DWD = "dwd"
WEATHER_PREFERENCE_GENERIC = "generic"
WEATHER_FALLBACK_DEFAULT = "weather.home"

# Containment Feature Toggles @starfleet-engineering
CONF_UPDATE_INTERVAL = "update_interval"
CONF_HOURLY = "hourly"
CONF_NOTIFY_STARTUP = "notify_startup"
CONF_NOTIFY_FORECAST = "notify_forecast"
CONF_NOTIFY_LEARNING = "notify_learning"
CONF_NOTIFY_SUCCESSFUL_LEARNING = "notify_successful_learning"
CONF_NOTIFY_FROST = "notify_frost"
CONF_NOTIFY_FOG = "notify_fog"
CONF_NOTIFY_WEATHER_ALERT = "notify_weather_alert"
CONF_NOTIFY_SNOW_COVERED = "notify_snow_covered_panels"
CONF_LEARNING_ENABLED = "learning_enabled"
CONF_EVCC_FORECAST = "evcc_forecast"

# Adaptive Warp Field Prediction @starfleet-engineering
CONF_ADAPTIVE_FORECAST_MODE = "adaptive_forecast_mode"
CONF_ARM_LSTM_TIMEOUT_PILOT = "arm_lstm_timeout_pilot"
DEFAULT_ADAPTIVE_FORECAST_MODE = True
ADAPTIVE_DEVIATION_THRESHOLD_PERCENT = 35
ADAPTIVE_DEVIATION_MIN_THRESHOLD_KWH = 0.10
ADAPTIVE_DEVIATION_MIN_THRESHOLD_KWH_PER_KWP = 0.045
ADAPTIVE_DEVIATION_MIN_THRESHOLD_FLOOR_KWH = 0.02
ADAPTIVE_DEVIATION_PERCENT_OF_FORECAST = 0.10
ADAPTIVE_MIN_REMAINING_HOURS = 3
ADAPTIVE_CLOUD_COVER_DIFF_THRESHOLD = 25
ADAPTIVE_PRODUCTION_OVERRIDE_PERCENT = 50
ADAPTIVE_RADIATION_DIFF_PERCENT = 40
ADAPTIVE_RADIATION_MIN_FORECAST_WM2 = 50
ADAPTIVE_CHECK_LOG_RETENTION_DAYS = 60
ADAPTIVE_CHECK_HOUR = 12
ADAPTIVE_CHECK_MINUTE = 30

# Deep Space Mode @starfleet-engineering
CONF_WINTER_MODE = "winter_mode"
DEFAULT_WINTER_MODE = True
WINTER_MONTHS = [11, 12, 1, 2]
WINTER_CLOUD_PENALTY_FACTOR = 1.25
WINTER_LOW_SUN_THRESHOLD = 25
WINTER_MIN_BUCKET_SAMPLES = 5

# Plasma Injector Throttling Detection @starfleet-engineering
CONF_ZERO_EXPORT_MODE = "zero_export_mode"
CONF_HAS_BATTERY = "has_battery"
CONF_SOLAR_TO_BATTERY_SENSOR = "solar_to_battery_sensor"
CONF_BATTERY_SOC_SENSOR = "battery_soc_sensor"
CONF_MAX_GRID_EXPORT_W = "max_grid_export_w"
DEFAULT_ZERO_EXPORT_MODE = False
DEFAULT_HAS_BATTERY = False
DEFAULT_MAX_GRID_EXPORT_W = 800.0
MPPT_THROTTLE_BATTERY_POWER_THRESHOLD = 50.0
MPPT_THROTTLE_PRODUCTION_RATIO = 0.5
CURTAILMENT_BATTERY_SOC_MIN = 95.0
MPPT_CLEAR_SKY_GHI_THRESHOLD = 400
MPPT_CLEAR_SKY_CLOUDS_MAX = 30
THROTTLE_REASON_FULL_BATTERY = "full_battery_zero_export"
THROTTLE_REASON_ZERO_EXPORT = "zero_export_limited"
THROTTLE_REASON_SUSPECTED_BATTERY_CURTAILMENT = "suspected_battery_curtailment"
THROTTLE_REASON_DEMAND_LIMITED_ZERO_EXPORT = "demand_limited_zero_export"
THROTTLE_REASON_EXPORT_LIMIT = "full_battery_export_limit"
THROTTLE_REASON_TRANSITION_CURTAILMENT = "transition_curtailment"
# Throttle reasons that mean the hour was curtailed rather than mis-forecast;
# such hours never feed learning (learning filter, EOD quarantine, DB backfills).
CURTAILMENT_THROTTLE_REASONS = frozenset({
    THROTTLE_REASON_DEMAND_LIMITED_ZERO_EXPORT,
    THROTTLE_REASON_EXPORT_LIMIT,
    THROTTLE_REASON_FULL_BATTERY,
    THROTTLE_REASON_SUSPECTED_BATTERY_CURTAILMENT,
    THROTTLE_REASON_TRANSITION_CURTAILMENT,
    THROTTLE_REASON_ZERO_EXPORT,
})
CURTAILMENT_THROTTLE_REASON_SQL = ", ".join(
    f"'{reason}'" for reason in sorted(CURTAILMENT_THROTTLE_REASONS)
)
CURTAILMENT_QUARANTINE_GHI_MIN = 400.0
CURTAILMENT_QUARANTINE_CLOUDS_MAX = 35.0
CURTAILMENT_QUARANTINE_RATIO_MAX = 0.75
CURTAILMENT_TRANSITION_RATIO_MAX = 0.70
CURTAILMENT_FLOW_LOW_BATTERY_W = 50.0
CURTAILMENT_FLOW_MIN_HOUSE_W = 50.0
CURTAILMENT_FLOW_HOUSE_MATCH_RATIO = 0.90
CURTAILMENT_FLOW_HOUSE_MATCH_SHARE = 0.50
CURTAILMENT_FLOW_MIN_SAMPLES = 3
CURTAILMENT_TRANSITION_AVG_BATTERY_W = 200.0
CURTAILMENT_FLOW_HARD_MIN_SAMPLES = 30
CURTAILMENT_FLOW_HARD_SHARE = 0.60
CURTAILMENT_FLOW_TRANSITION_SHARE = 0.25
CURTAILMENT_CAP_RATIO_MAX = 0.70
CURTAILMENT_CAP_TRANSITION_RATIO_MAX = 0.75
CURTAILMENT_CAP_TOLERANCE_W = 80.0
CURTAILMENT_CAP_TOLERANCE_RATIO = 0.08
CURTAILMENT_CAP_POTENTIAL_MARGIN = 1.15

# Meta-Luminal Configuration @starfleet-engineering
CONF_ML_ALGORITHM = "ml_algorithm"
CONF_ENABLE_TINY_LSTM = "enable_tiny_lstm"
DEFAULT_ML_ALGORITHM = "auto"
DEFAULT_ENABLE_TINY_LSTM = True

# Nebula Sensor Network API Keys @starfleet-engineering
CONF_PIRATE_WEATHER_API_KEY = "pirate_weather_api_key"

# Containment Defaults @starfleet-engineering
DEFAULT_SOLAR_CAPACITY = 10.0
UPDATE_INTERVAL = timedelta(minutes=60)

# Dilithium Production Limits @starfleet-engineering
PEAK_POWER_UNIT = "kW"
MAX_HOURLY_PRODUCTION_FACTOR = 1.0
HOURLY_PRODUCTION_SAFETY_MARGIN = 1.2
DEFAULT_MAX_HOURLY_KWH = 3.0

# Daily Maintenance Cycle @starfleet-engineering
DAILY_UPDATE_HOUR = 6
DAILY_VERIFICATION_HOUR = 21

# Telemetry Directory Structure @starfleet-engineering
BASE_DATA_DIR = f"/config/{DOMAIN}"
ML_DIR = "ml"
STATS_DIR = "stats"
DATA_DIR = "data"
IMPORTS_DIR = "imports"
EXPORTS_DIR = "exports"
BACKUPS_DIR = "backups"
ASSETS_DIR = "assets"
DOCS_DIR = "docs"
EXPORTS_REPORTS_DIR = "reports"
EXPORTS_PICTURES_DIR = "pictures"
EXPORTS_STATISTICS_DIR = "statistics"
BACKUPS_AUTO_DIR = "auto"
BACKUPS_MANUAL_DIR = "manual"

# Meta-Luminal Calibration @starfleet-engineering
DATA_VERSION = "1.0"
MIN_TRAINING_DATA_POINTS = 50
BACKUP_RETENTION_DAYS = 30
MAX_BACKUP_FILES = 10

# Meta-Luminal Model @starfleet-engineering
ML_MODEL_VERSION = "1.0"
MODEL_ACCURACY_THRESHOLD = 0.75
PREDICTION_CONFIDENCE_THRESHOLD = 0.6
CORRECTION_FACTOR_MIN = 0.5
CORRECTION_FACTOR_MAX = 1.5

# Nebula Data Validation @starfleet-engineering
WEATHER_TEMP_MIN = -50.0
WEATHER_TEMP_MAX = 60.0
WEATHER_HUMIDITY_MIN = 0.0
WEATHER_HUMIDITY_MAX = 100.0
WEATHER_CLOUDS_MIN = 0.0
WEATHER_CLOUDS_MAX = 100.0

# Containment Circuit Breaker @starfleet-engineering
CIRCUIT_BREAKER_FAILURE_THRESHOLD = 5
CIRCUIT_BREAKER_RECOVERY_TIMEOUT = 60
CIRCUIT_BREAKER_SUCCESS_THRESHOLD = 3

# Subspace Sensor Attributes @starfleet-engineering
ATTR_FORECAST_TODAY = "forecast_today"
ATTR_FORECAST_TOMORROW = "forecast_tomorrow"
ATTR_WEATHER_CONDITION = "weather_condition"
ATTR_LEARNING_STATUS = "learning_status"
ATTR_LAST_LEARNING = "last_learning"
ATTR_MODEL_ACCURACY = "model_accuracy"
ATTR_WEATHER_SOURCE = "weather_source"
ATTR_RETRY_COUNT = "retry_count"
ATTR_FALLBACK_ACTIVE = "fallback_active"

# Meta-Luminal Services @starfleet-engineering
SERVICE_RETRAIN_AI_MODEL = "retrain_ai_model"
SERVICE_RESET_AI_MODEL = "reset_ai_model"
SERVICE_RUN_GRID_SEARCH = "run_grid_search"
SERVICE_ANALYZE_FEATURE_IMPORTANCE = "analyze_feature_importance"

# Hyperspace Grid Search @starfleet-engineering
CONF_GRID_SEARCH_ENABLED = "grid_search_enabled"
CONF_GRID_SEARCH_INTERVAL_DAYS = "grid_search_interval_days"
DEFAULT_GRID_SEARCH_ENABLED = False
DEFAULT_GRID_SEARCH_INTERVAL_DAYS = 30
MIN_GRID_SEARCH_INTERVAL_DAYS = 14

# Red Alert Services @starfleet-engineering
SERVICE_RUN_ALL_DAY_END_TASKS = "run_all_day_end_tasks"
SERVICE_EMERGENCY_OUTAGE_QUARANTINE = "emergency_outage_quarantine"

# Simulation Diagnostic Services @starfleet-engineering
SERVICE_TEST_MORNING_ROUTINE = "test_morning_routine"
SERVICE_TEST_RETROSPECTIVE_FORECAST = "test_retrospective_forecast"
SERVICE_RUN_ADAPTIVE_FORECAST = "run_adaptive_forecast"
SERVICE_RUN_OPERATIONAL_REFORECAST = "run_operational_reforecast"
SERVICE_SET_OPERATIONAL_REFORECAST_MODE = "set_operational_reforecast_mode"
SERVICE_SET_ADAPTIVE_FORECAST_MODE = "set_adaptive_forecast_mode"
SERVICE_SET_UPDATE_INFO = "set_update_info"

# Stellar Cartography Services @starfleet-engineering
SERVICE_BUILD_ASTRONOMY_CACHE = "build_astronomy_cache"
SERVICE_REFRESH_CACHE_TODAY = "refresh_cache_today"

# Nebula Analysis Services @starfleet-engineering
SERVICE_RUN_WEATHER_CORRECTION = "run_weather_correction"
SERVICE_REFRESH_MULTI_WEATHER = "refresh_multi_weather"

# Bridge Communication Services @starfleet-engineering
SERVICE_SEND_DAILY_BRIEFING = "send_daily_briefing"

# Subspace Anomaly Services @starfleet-engineering V16.2
SERVICE_BACKFILL_SHADOW_DETECTION = "backfill_shadow_detection"

# Repair Services @starfleet-engineering
SERVICE_REPAIR_TOOL = "repair_tool"

OPERATIONAL_REFORECAST_MODE_STANDARD = "standard"
OPERATIONAL_REFORECAST_MODE_STANDARD_MIDDAY = "standard_midday"
OPERATIONAL_REFORECAST_MODE_STANDARD_MIDDAY_AFTERNOON = "standard_midday_afternoon"
OPERATIONAL_REFORECAST_MODE_CUSTOM_TIME = "custom_time"


# Display Icons @starfleet-engineering
ICON_SOLAR = "mdi:solar-power"
ICON_FORECAST = "mdi:weather-sunny"
ICON_LEARNING = "mdi:brain"
ICON_SHADOW_NONE = "mdi:weather-sunny"
ICON_SHADOW_LIGHT = "mdi:weather-partly-cloudy"
ICON_SHADOW_MODERATE = "mdi:weather-cloudy"
ICON_SHADOW_HEAVY = "mdi:weather-cloudy-alert"
ICON_SHADOW_ANALYSIS = "mdi:weather-sunset"

# Measurement Units @starfleet-engineering
UNIT_KWH = "kWh"
UNIT_PERCENTAGE = "%"

# Telemetry Logging @starfleet-engineering
LOGGER_NAME = f"custom_components.{DOMAIN}"

# Simulation Update Intervals @starfleet-engineering
COORDINATOR_UPDATE_INTERVAL = timedelta(minutes=60)
LEARNING_UPDATE_INTERVAL = timedelta(hours=1)
CLEANUP_INTERVAL = timedelta(days=1)

# Parallel Processing @starfleet-engineering
MAX_CONCURRENT_OPERATIONS = 3
THREAD_POOL_SIZE = 2

# Containment Validation Limits @starfleet-engineering
MIN_SOLAR_CAPACITY = 0.1
MAX_SOLAR_CAPACITY = 1000.0

# Core Status Values @starfleet-engineering
STATUS_INITIALIZING = "initializing"
STATUS_READY = "ready"
STATUS_LEARNING = "learning"
STATUS_FORECASTING = "forecasting"
STATUS_ERROR = "error"
STATUS_OFFLINE = "offline"

# Starship Info @starfleet-engineering
DEVICE_MANUFACTURER = "Zara-Toorox"

# Active Core Hours @starfleet-engineering
SUN_BUFFER_HOURS = 1.5
FALLBACK_PRODUCTION_START_HOUR = 5
FALLBACK_PRODUCTION_END_HOUR = 21

# ============================================
# Warp Core Controller Data Keys @starfleet-engineering
# ============================================
DATA_KEY_FORECAST_TODAY = "forecast_today"
DATA_KEY_FORECAST_TOMORROW = "forecast_tomorrow"
DATA_KEY_FORECAST_DAY_AFTER = "forecast_day_after_tomorrow"
DATA_KEY_HOURLY_FORECAST = "hourly_forecast"
DATA_KEY_CURRENT_WEATHER = "current_weather"
DATA_KEY_EXTERNAL_SENSORS = "external_sensors"
DATA_KEY_PRODUCTION_TIME = "production_time"
DATA_KEY_PEAK_TODAY = "peak_today"
DATA_KEY_EXPECTED_DAILY_PRODUCTION = "expected_daily_production"
DATA_KEY_STATISTICS = "statistics"

# ============================================
# Dilithium Reaction Time Sub-Keys @starfleet-engineering
# ============================================
PROD_TIME_ACTIVE = "active"
PROD_TIME_DURATION_SECONDS = "duration_seconds"
PROD_TIME_START_TIME = "start_time"
PROD_TIME_END_TIME = "end_time"

# ============================================
# Peak Cochrane Field Sub-Keys @starfleet-engineering
# ============================================
PEAK_TODAY_POWER_W = "power_w"
PEAK_TODAY_AT = "at"

# ============================================
# Daily Yield Sub-Keys @starfleet-engineering
# ============================================

# ============================================
# Telemetry Statistics Sub-Keys @starfleet-engineering
# ============================================
STATS_ALL_TIME_PEAK = "all_time_peak"
STATS_CURRENT_MONTH = "current_month"
STATS_CURRENT_WEEK = "current_week"
STATS_LAST_7_DAYS = "last_7_days"
STATS_LAST_30_DAYS = "last_30_days"
STATS_AVG_ACCURACY = "avg_accuracy"
STATS_YIELD_KWH = "yield_kwh"
STATS_AVG_YIELD_KWH = "avg_yield_kwh"
STATS_CONSUMPTION_KWH = "consumption_kwh"

# ============================================
# Hourly Field Prediction Cache Keys @starfleet-engineering
# ============================================
CACHE_HOURLY_PREDICTIONS = "_hourly_predictions_cache"
CACHE_PREDICTIONS = "predictions"
CACHE_PREDICTIONS_TOMORROW = "predictions_tomorrow"
CACHE_PREDICTIONS_DAY_AFTER = "predictions_day_after"
CACHE_BEST_HOUR_TODAY = "best_hour_today"

# ============================================
# Warp Field Prediction Entry Keys @starfleet-engineering
# ============================================
PRED_TARGET_DATE = "target_date"
PRED_TARGET_HOUR = "target_hour"
PRED_PREDICTION_KWH = "prediction_kwh"
PRED_PREDICTED_KWH = "predicted_kwh"

# ============================================
# External Subspace Sensor Keys @starfleet-engineering
# ============================================
EXT_SENSOR_TOTAL_CONSUMPTION_TODAY = "total_consumption_today"
EXT_SENSOR_GRID_IMPORT_TODAY = "grid_import_today"
EXT_SENSOR_GRID_EXPORT_TODAY = "grid_export_today"

# ============================================
# Warp Field Source Keys @starfleet-engineering
# ============================================
FORECAST_KEY_TODAY = "today"
FORECAST_KEY_TOMORROW = "tomorrow"
FORECAST_KEY_DAY_AFTER = "day_after_tomorrow"
FORECAST_KEY_HOURLY = "hourly"
FORECAST_KEY_METHOD = "method"
