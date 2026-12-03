# Chrono Heatmap Card

[![Open your Home Assistant instance and open a repository in the Marketplace.](https://my.home-assistant.io/badges/marketplace_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=SanielDous&repository=chrono-heatmap-card&category=plugin)

A Home Assistant dashboard card that shows the history of one entity as a heatmap, with free choice of what a
row is: an **hour, day, week, month or year**. Columns are the matching subdivision (5 minutes, hours, days,
weeks, months).

| Rows (`row_unit`) | Columns (`column_unit`, **default** first) |
| ----------------- | ------------------------------------------ |
| `hour`            | **`5minute`**, `minute`                    |
| `day`             | **`hour`**                                 |
| `week`            | **`day`**, `hour`                          |
| `month`           | **`day`**                                  |
| `year`            | **`month`**, `week`                        |

Works with numeric sensors (mean / min / max / sum / last / change) and on/off entities (share of time "on").
Data comes from long-term statistics where possible and from the recorder history otherwise.

The card and its visual editor are available in English, German, French, Dutch, Spanish, Italian, Polish and
Swedish; the language follows your HA profile, other languages fall back to English.

**[▶ Try the interactive demo](https://sanieldous.github.io/chrono-heatmap-card/)** with mock data, no installation needed.

<p>
  <img src="https://raw.githubusercontent.com/SanielDous/chrono-heatmap-card/main/docs/images/month-day-temperature.png" alt="Months × days temperature heatmap" width="480">
  <img src="https://raw.githubusercontent.com/SanielDous/chrono-heatmap-card/main/docs/images/day-hour-door-dark.png" alt="Days × hours share of time a door was open, dark theme, German" width="480">
  <img src="https://raw.githubusercontent.com/SanielDous/chrono-heatmap-card/main/docs/images/hour-5min-power.png" alt="Hours × 5 minutes power heatmap" width="480">
</p>

## Installation

Requires Home Assistant 2024.8 or newer (tested with the version in [`e2e-ha/compose.yaml`](https://github.com/SanielDous/chrono-heatmap-card/blob/main/e2e-ha/compose.yaml)).

### Marketplace / HACS

1. Click the **Open in Marketplace** button above, or open the Marketplace (HACS) and search for
   **Chrono Heatmap Card**.
2. Install it and reload the browser. The dashboard resource is added automatically (with YAML-managed resources, add `/local/community/chrono-heatmap-card/chrono-heatmap-card.js` yourself).

After an update, dashboards that are already open (e.g. the companion app in the background) still run the old
version. The card notices this and offers a **Reload** in a notification; reloading the page or restarting the app
does the same.

### Manual

1. Download `chrono-heatmap-card.js` from the latest [release](https://github.com/SanielDous/chrono-heatmap-card/releases).
2. Copy it to `config/www/` and add `/local/chrono-heatmap-card.js` as a dashboard resource (type _JavaScript module_).

## Configuration

Minimal:

```yaml
type: custom:chrono-heatmap-card
entity: sensor.outdoor_temperature
```

All options (also available in the visual editor, except `scale.steps`):

| Option              | Default                                                                                                | Description                                                                                                                                                    |
| ------------------- | ------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `entity`            | –                                                                                                      | Entity to show (required)                                                                                                                                      |
| `title`             | entity name                                                                                            | Card title; click opens the more-info dialog                                                                                                                   |
| `row_unit`          | `day`                                                                                                  | `hour` · `day` · `week` · `month` · `year`                                                                                                                     |
| `column_unit`       | depends on `row_unit`                                                                                  | see table above                                                                                                                                                |
| `rows`              | hour 12, day 14, week 8, month 6, year 2                                                               | Number of rows; the current period is the last row (first with `newest_first`)                                                                                 |
| `cell_spacing`      | `normal`                                                                                               | `small` (1 px) or `none` (cells touch, square corners)                                                                                                         |
| `orientation`       | `horizontal`                                                                                           | `vertical` swaps rows and columns                                                                                                                              |
| `source`            | `auto`                                                                                                 | `auto` · `statistics` · `history`                                                                                                                              |
| `aggregation`       | auto                                                                                                   | `mean` · `min` · `max` · `sum` · `last` · `change` · `on_ratio` (auto: meters → `change`, numeric → `mean`, others → `on_ratio`)                               |
| `on_states`         | by domain                                                                                              | States counted as "on" for `on_ratio` (default `on`; person/device_tracker `home`, cover `open`, media_player `playing`, …)                                    |
| `scale.preset`      | from device class: temperature, humidity, CO₂, PM2.5, battery (reversed traffic light); else `viridis` | `temperature` · `temperature_cold` · `temperature_hot` · `indoor_temperature` · `humidity` · `co2` · `pm25` · `traffic` · `viridis` · `mono`                   |
| `scale.reverse`     | `false`                                                                                                | `true` flips the colors of the scale (e.g. `traffic` for "high is good")                                                                                       |
| `scale.type`        | from preset                                                                                            | `absolute`: step values in entity units · `relative`: step positions 0–1 spread over min..max                                                                  |
| `scale.min`/`max`   | from data                                                                                              | Fixed range for relative scales                                                                                                                                |
| `scale.steps`       | –                                                                                                      | Custom color steps (`value`, `color`) – YAML only                                                                                                              |
| `show_legend`       | `true`                                                                                                 |                                                                                                                                                                |
| `legend_ticks`      | `none`                                                                                                 | Ticks on the legend bar: `auto` (round values) · `steps` (the color steps of the scale, e.g. the CO₂ thresholds; meant for threshold presets and custom steps) |
| `legend_values`     | `all`                                                                                                  | Values at the ticks: `all` · `alternate` (every second tick) · `none` (ticks only); labels that would overlap are left out                                     |
| `legend_tick_count` | fitted to the width                                                                                    | Rough number of `auto` ticks (2–20)                                                                                                                            |
| `show_labels`       | `true`                                                                                                 |                                                                                                                                                                |
| `newest_first`      | `false`                                                                                                | `true` puts the current period at the top (vertical: left) instead of the bottom (right)                                                                       |

Example with custom steps:

```yaml
type: custom:chrono-heatmap-card
entity: sensor.office_co2
row_unit: week
column_unit: hour
scale:
  steps:
    - { value: 400, color: '#1a9850' }
    - { value: 800, color: '#fee08b' }
    - { value: 1200, color: '#d73027' }
```

Notes:

- Times follow your HA profile (time zone _server/local_, first weekday, language). DST days keep hours under their wall-clock column; the repeated autumn hour gets an extra column at the end.
- In time zones with a :30/:45 offset the card always uses history, because statistics are aligned to whole UTC hours.
- Raw history and 5-minute statistics are kept only as long as the recorder keeps them (default 10 days);
  hourly statistics are kept forever. `minute` columns and on/off entities always use history.
- Gaps in the statistics (e.g. HA was down, or the sensor got a `state_class` recently) are filled from history
  while the recorder still has it.
- Units and decimals follow the entity settings in HA: change the _display unit_ (e.g. Wh → kWh for an energy
  sensor) and the _display precision_ there. Statistics are converted to the display unit; values outside the
  statistics (the last hour, gaps) come from history as they were recorded. For sensors HA can't convert (no
  matching device class), use a template helper.
- `change` follows HA: for `total_increasing` meters a drop of more than 10 % is a meter reset, smaller drops count
  as negative change; `total` meters (e.g. net import/export) may go down.
- Automatic color scales by device class (only for mean/min/max/last): `temperature` (°C/°F, -10 to 35 °C, a new
  hue every 4 °C from indigo over blue, cyan, green, yellow, orange and red to violet), `humidity` (%, yellow-green
  to cyan at 40–60 %), `co2` (ppm, green below 800, red above 1400), `pm25` (µg/m³, European Air Quality Index
  bands), battery as reversed `traffic` from 0 to 100 %. With an unexpected unit the preset is spread over the
  data range instead. Choosing a preset yourself (e.g. `traffic` for a battery) uses it as is, without the
  automatic reverse and range.
- `temperature_cold` (°C/°F, -25 to 25 °C) and `temperature_hot` (°C/°F, 0 to 45 °C) use the colors of `temperature` for colder
  and hotter climates. Choose them yourself; the automatic choice is always `temperature`.
- `indoor_temperature` (°C/°F) uses the same hues between 14 and 28 °C, green at the ideal 21 °C and one hue per °C
  up to 25 °C (yellow-green, yellow, orange, red), for rooms, where the outdoor-oriented `temperature` scale shows
  little contrast. Device classes can't tell indoor from outdoor, so
  choose it yourself (`scale.preset: indoor_temperature`).
- `sum` adds up the per-period means (e.g. hourly averages of a power sensor); for meters use `change`.
- `year` × `week` columns are labelled with calendar weeks (ISO weeks when the week starts on Monday) of the
  current year; a week belongs to the year it starts in.
- Interaction: hover (mouse) or tap (touch) shows a tooltip; click (mouse) or a second tap opens more-info.

## Development

Requirements: Node.js LTS and pnpm (works in WSL2, no Docker needed).

Dependencies are pinned to exact versions, and `pnpm-workspace.yaml` sets `minimumReleaseAge` plus a few
overrides. This keeps installs working behind npm proxies that only serve versions they have already cached.
Remove a pin once your registry serves newer versions.

[Dependabot](https://docs.github.com/code-security/dependabot) opens update PRs on Mondays
(`.github/dependabot.yml`): only versions at least 30 days old (same as `minimumReleaseAge`; Playwright is exempt,
the Home Assistant image waits 3 days), small devDependency updates and GitHub Actions grouped, Playwright separately
(it needs a matching local browser: `pnpm exec playwright install chromium`).

```bash
pnpm install
pnpm dev          # dev page with mock data + hot reload → http://localhost:5173/dev/index.html
pnpm test         # unit tests (Vitest)
pnpm screenshots  # Playwright screenshots of the dev page → screenshots/
pnpm build        # dist/chrono-heatmap-card.js
pnpm build:demo   # static dev page → dist-demo/ (deployed to GitHub Pages on every push to main)
```

The dev page renders a playground (the card's own editor form, kept in sync with YAML) and a gallery of
configurations, with a mock `hass` that answers the
recorder/history WebSocket calls from deterministic fake sensors. URL parameters: `now`, `theme=dark`, `lang=de` (any card language),
`only=<gallery id>`, `playground=0`.

The visual editor (`getConfigForm`) is rendered by Home Assistant itself and can only be seen in a real HA
instance: copy `dist/chrono-heatmap-card.js` to `config/www/`.

### End-to-end test against a real Home Assistant

The CI job _Home Assistant E2E_ runs on every pull request. It starts the official Home Assistant container
(version pinned in `e2e-ha/compose.yaml`, updated by Dependabot) with the minimal `e2e-ha/config/`, then
`e2e-ha/setup.ts` (plain Node ≥ 22.18 for type stripping and the global `WebSocket`, no extra dependencies):

- completes onboarding through the REST API (user, time zone Europe/Berlin, analytics, integration step),
- imports 40 days of hourly long-term statistics (`recorder/import_statistics`) for a template temperature sensor
  and a `total_increasing` energy meter, and toggles a door sensor a few times so there is recorder history,
- installs the freshly built card as dashboard resource and creates a dashboard with a few heatmap cards.

The Playwright tests in `e2e-ha/` (`playwright.ha.config.ts`, separate from the dev-page screenshots) log in
through HA's login page, check that every card renders a filled grid without warnings, hover a cell, open
more-info and find the card in the card picker with a working visual editor. Screenshots (light and dark) and
the Playwright report are uploaded as artifact `ha-e2e-screenshots` and linked in a PR comment; on failure the
HA logs are uploaded as `ha-e2e-logs`.

Locally (needs Docker):

```bash
pnpm build
rm -rf e2e-ha-run && mkdir e2e-ha-run && cp -r e2e-ha/config e2e-ha-run/config
docker compose -f e2e-ha/compose.yaml up -d
pnpm e2e:ha:setup  # → http://localhost:8123, user e2e / e2e-password-1234
pnpm e2e:ha        # screenshots → e2e-ha-run/screenshots/
docker compose -f e2e-ha/compose.yaml down
```

### Commits & releases

PR titles follow [Conventional Commits](https://www.conventionalcommits.org/) (squash merge). Every merge to `main`
runs semantic-release, which picks the next version, creates the tag and a GitHub release with the bundle.
