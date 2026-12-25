# rrraiyan.github.io

Source for the portfolio of Raiyan Razi Rahman: finance, forecasting, agentic AI and research projects, with interactive charts. Plain HTML, CSS and JavaScript, with no build step and no libraries.

[![CI](https://github.com/rrraiyan/rrraiyan.github.io/actions/workflows/ci.yml/badge.svg)](https://github.com/rrraiyan/rrraiyan.github.io/actions/workflows/ci.yml)

Live site: https://rrraiyan.github.io

![The site's home section at desktop width](docs/screenshot.png)

## Run locally

You need Python 3 (any recent version) for its built-in web server. From the repo folder:

```
# Windows (PowerShell)
python -m http.server

# macOS / Linux
python3 -m http.server
```

Then open http://localhost:8000.

## Structure

- `index.html`: all page content and copy.
- `css/style.css`: colours (tokens at the top), layout, light and dark mode.
- `js/main.js`: charts and interactive pieces.
- `js/tools.js`: the Excelerator, UAT tracker, GRE, Tota and video pipeline figures. Their data, `js/tools-data.js`, comes from the example workbook in [Excelerator](https://github.com/rrraiyan/Excelerator) (`public/cafe.xlsx`) and the demo content and sample results of [uat-journey-tracker](https://github.com/rrraiyan/uat-journey-tracker). Don't hand-edit the numbers.
- `img/`: frames from a finished video made by the video pipeline.
- `js/data.js`: chart data, generated from these public repos. Don't hand-edit the numbers.
  - Smartphone forecast: [Canadian-Smartphone-Demand-Forecasting-for-2026](https://github.com/rrraiyan/Canadian-Smartphone-Demand-Forecasting-for-2026) (`canada_smartphones_VALIDATED.csv`, `forecast_2026_final.csv`)
  - Adobe errors per horizon: [Prophet-N-HITS-Comparative-Analysis](https://github.com/rrraiyan/Prophet-N-HITS-Comparative-Analysis) (summary table in the full notebook)
  - Avatar forecast (3,800-theatre scenario): [Avatar-Fire-and-Ash-Prediction](https://github.com/rrraiyan/Avatar-Fire-and-Ash-Prediction) (`final_ebm_avatar/*.json`). The model predicts first-week gross; the actual first week was $153,827,123 (The Numbers, Dec 19 to 25, 2025).
- `Raiyan_Razi_Rahman_CV.pdf`: the CV, linked from the nav and the Contact section.
- `.github/workflows/ci.yml`: checks that local files referenced by `index.html` exist and that external links resolve.

After changing CSS or JS, bump the `?v=` number on the `<link>` and `<script>` tags in `index.html` so visitors don't get a cached copy.
