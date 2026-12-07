# Rain Radar Card

A Home Assistant dashboard card for Israel's rain nowcast. It shows when rain starts or stops at home, 6 hours of rain bars (radar solid, model hatched), dry windows to walk in, current conditions and the next hours. It follows your theme (light/dark) and switches to Hebrew right-to-left when HA's language is Hebrew.

<p>
<img src="images/card-light.png" alt="Rain Radar Card, light theme" width="360">
<img src="images/card-dark.png" alt="Rain Radar Card, dark theme" width="360">
</p>

**It needs the [Israeli Weather Radar add-on](https://github.com/Amir-Yu/israeliWeather2day)**, which creates `sensor.rain_radar_summary`. The card only displays that sensor; it makes no network requests of its own.

## Install (HACS)

[![Open your Home Assistant instance and open this repository in HACS](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=Amir-Yu&repository=rain-radar-card&category=plugin)

Or by hand in HACS:
1. HACS → ⋮ → **Custom repositories** → add `https://github.com/Amir-Yu/rain-radar-card`, type **Dashboard**.
2. Search for **Rain Radar Card** → **Download**.
3. Reload the browser when HACS asks. HACS registers the dashboard resource for you.

## Add the card

Edit a dashboard → **Add card** → search **Rain Radar**, or paste:

```yaml
type: custom:rain-radar-card
entity: sensor.rain_radar_summary
```

| Option | Default | What it does |
|---|---|---|
| `entity` | (required) | The add-on's summary sensor |
| `title` | "Rain radar" / "מכ״ם גשם" (follows the HA language) | Heading above the card. Leave it out to get the translated default; `false` hides it |
| `show_bars` | `true` | The 6-hour rain bars |
| `show_current` | `true` | Current conditions from the nearest IMS town |
| `show_hourly` | `true` | Next hours strip |

## Notes

The screenshots use sample data for the Tel Aviv coast.

- Bars: solid = radar nowcast (next ~1 h), hatched = Open-Meteo model. Height = intensity (light < 2.5 mm/h, moderate < 10, heavy above).
- In Hebrew, the card's labels are translated; the headline and dry-window text come from the add-on and are English for now.
- If the sensor doesn't exist the card says "Entity not found"; if the add-on is stopped it says "Unavailable".

## Development

`npm test` (or `node --test tests/`) runs the model tests with Node 18+. `tests/harness.html` renders the card with a fake `hass` for a visual check. Serve the repo root and open it; add `?dark=1`, `?lang=he`.

Data: [Israel Meteorological Service](https://ims.gov.il), [Open-Meteo](https://open-meteo.com). License: MIT.
