# Rain Radar Card

Home Assistant dashboard cards for Israel's rain: **Rain Radar** (the nowcast, below) and **[Rain Radar Map](#rain-radar-map-card)** (the live radar map in a tile).

[![ko-fi](https://ko-fi.com/img/githubbutton_sm.svg)](https://ko-fi.com/R5W72C4HNU)

The Rain Radar card shows Israel's rain nowcast. It shows when rain starts or stops at home, 6 hours of rain bars (radar solid, model hatched), dry windows to walk in, current conditions and the next hours. It follows your theme (light/dark) and switches to Hebrew right-to-left when HA's language is Hebrew.

<p>
<img src="images/card-light.png" alt="Rain Radar Card, light theme" width="360">
<img src="images/card-dark.png" alt="Rain Radar Card, dark theme" width="360">
</p>

**It needs the [Israeli Weather Radar add-on](https://github.com/Amir-Yu/israeliWeather2day)**, which creates `sensor.rain_radar_summary`. The Rain Radar card only displays that sensor; it makes no network requests of its own.

## Install (HACS)

[![Open your Home Assistant instance and open this repository in HACS](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=Amir-Yu&repository=rain-radar-card&category=plugin)

Or by hand in HACS:
1. HACS → ⋮ → **Custom repositories** → add `https://github.com/Amir-Yu/rain-radar-card`, type **Dashboard**.
2. Search for **Rain Radar Card** → **Download**.
3. Reload the browser when HACS asks. HACS registers the dashboard resource for you.

## Add the card

Edit a dashboard → **Add card** → search **Rain Radar**. Both cards show a live preview in the card picker, start with every option filled in, and have a visual editor (the code editor works too). Or paste:

```yaml
type: custom:rain-radar-card
entity: sensor.rain_radar_summary
show_bars: true
show_current: true
show_hourly: true
```

| Option | Default | What it does |
|---|---|---|
| `entity` | (required) | The add-on's summary sensor |
| `title` | "Rain radar" / "מכ״ם גשם" (follows the HA language) | Heading above the card. Leave it out to get the translated default; `false` hides it |
| `show_bars` | `true` | The 6-hour rain bars |
| `show_current` | `true` | Current conditions from the nearest IMS town |
| `show_hourly` | `true` | Next hours strip |

## Rain Radar Map card

The add-on's live radar map in a dashboard tile: the radar loop over your home, with the timeline. The ⤢ button opens the full map in the **Rain radar** sidebar panel.

<img src="images/map-card.png" alt="Rain Radar Map card: the radar map over central Israel with the playback timeline" width="480">

It loads the map through Home Assistant's own login (ingress), so it needs no open port or certificate. It works for **non-admin users** too.

**Needs:** Israeli Weather Radar add-on **1.6.0** or newer. That version puts its slug on `sensor.rain_radar_summary`, so the card finds the add-on by itself. It also makes the add-on's panel available to every user. The per-user access check needs a recent Home Assistant (the `supervisor/ingress/*` commands). On older versions the card falls back to the admin-only route.

```yaml
type: custom:rain-radar-map-card
entity: sensor.rain_radar_summary
height: 240
zoom: 8
theme: auto
play: true
timeline: true
timeline_layout: compact
time_format: relative
```

| Option | Default | What it does |
|---|---|---|
| `title` | "Rain radar" / "מכ״ם גשם" | Heading. `false` hides it (the ⤢ button then floats on the map) |
| `height` | `240` | Map height in px (masonry dashboards). In a sections dashboard, resize the card instead |
| `zoom` | `8` | Map zoom |
| `lat`, `lng` | HA's Home location | Map centre |
| `theme` | `auto` (follows HA) | `light` or `dark` to force one |
| `play` | `true` | `false` starts paused |
| `timeline` | `true` | `false` starts with the timeline collapsed (the frame time is hidden) |
| `timeline_layout` | `compact` | Timeline in small tiles: `compact` (time beside the strip, buttons below), `stacked` (time and layer tags on top), `row` (buttons, time and tags in one row), `minimal` (only ‹ ▶ ›). Needs add-on 1.6.3+ |
| `time_format` | `relative` | `relative` (Now, −10 min, +20 min), `time` (19:40) or `date` (Dec 8, 19:40). The full date is always on hover. Needs add-on 1.6.3+ |
| `entity` | `sensor.rain_radar_summary` | The sensor the add-on slug is read from |
| `addon` | from the sensor | The add-on slug (e.g. `a0d7b954_israeli_weather`), if the sensor isn't available |
| `url` | | Skip ingress and load this URL instead, e.g. the add-on's port 8443 page. Its own query parameters win |

<img src="images/map-tile.jpg" alt="A small map tile with the compact timeline layout" width="480">

*The `compact` timeline layout in a small tile, on a dark base map (the card follows the add-on's map settings).*

Layer tags show only when they fit whole. In the `row` layout, tiles under 420 px wide also drop the locate and refresh buttons. The page refreshes itself.

If the card says it can't open the map, the message shows Home Assistant's reason. For a non-admin user this usually means the add-on is older than 1.6.0.

## Notes

The screenshots use sample data for the Tel Aviv coast.

- Bars: solid = radar nowcast (next ~1 h), hatched = Open-Meteo model. Height = intensity (light < 2.5 mm/h, moderate < 10, heavy above).
- In Hebrew, the card's labels are translated. The headline and dry-window text come from the add-on: set its `language` option to `he` (add-on 1.5.2+) to get them in Hebrew too.
- If the sensor doesn't exist the card says "Entity not found"; if the add-on is stopped it says "Unavailable".

## Development

`npm test` (or `node --test tests/`) runs the model tests with Node 18+. `tests/harness.html` renders the card with a fake `hass` for a visual check. Serve the repo root and open it; add `?dark=1`, `?lang=he`. `tests/map-harness.html` does the same for the map card: its fake ingress points at a local add-on server (`python3 server.py` in israeliWeather2day, port 8002). Options are listed at the top of the file.

## Support

A free hobby project. If it keeps you dry, you can buy me a coffee:

[![ko-fi](https://ko-fi.com/img/githubbutton_sm.svg)](https://ko-fi.com/R5W72C4HNU)

Data: [Israel Meteorological Service](https://ims.gov.il), [Open-Meteo](https://open-meteo.com). License: MIT.
