"""Show a seasonal greeting once per installation and local calendar year."""

from homeassistant.components import persistent_notification
from homeassistant.helpers.event import async_track_time_change
from homeassistant.helpers.storage import Store
from homeassistant.util import dt as dt_util

from ..const import DOMAIN


async def async_setup_christmas(hass, entry):
    store = Store(hass, 1, f"{DOMAIN}.christmas")

    async def check(_now=None):
        today = dt_util.now().date()
        if today.month != 12 or not 24 <= today.day <= 26:
            return
        if await store.async_load() == today.year:
            return
        if hass.config.language.lower().startswith("de"):
            title = "Frohe Weihnachten!"
            message = "Danke, dass du Solar Forecast ML in diesem Jahr begleitet hast. Ich wünsche dir und deinen Lieben frohe Weihnachten und ruhige Feiertage.\n\nZara"
        else:
            title = "Merry Christmas!"
            message = "Thank you for being part of Solar Forecast ML this year. I wish you and your loved ones a merry Christmas and a peaceful holiday.\n\nZara"
        await store.async_save(today.year)
        persistent_notification.async_create(hass, message, title, f"{DOMAIN}_christmas")

    await check()
    entry.async_on_unload(async_track_time_change(hass, check, hour=0, minute=0, second=0))
