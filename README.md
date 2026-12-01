# Portfolio Website

Raiyan Razi Rahman's interactive portfolio. Plain HTML, CSS and JavaScript: no build step, no libraries.

## Files
- `index.html`: all page content and copy. Edit text here.
- `css/style.css`: colours (tokens at the top), layout, dark mode.
- `js/main.js`: charts and interactive pieces.
- `Raiyan_Razi_Rahman_CV.pdf`: the CV, linked from the nav and the Contact section. Not in the repo yet: add it at the site root with this exact name.
- `js/data.js`: chart data, generated from these public repos. Don't hand-edit the numbers. The unused `val` key was removed:
  - Smartphone forecast: `rrraiyan/Canadian-Smartphone-Demand-Forecasting-for-2026` (`canada_smartphones_VALIDATED.csv`, `forecast_2026_final.csv`)
  - Adobe errors per horizon: `rrraiyan/Prophet-N-HITS-Comparative-Analysis` (summary table in the full notebook)
  - Avatar forecast (3,800-theatre scenario): `rrraiyan/Avatar-Fire-and-Ash-Prediction` (`final_ebm_avatar/*.json`). The model predicts first-week gross; actual first week $153,827,123 (The Numbers, Dec 19 to 25, 2025)

## Sections
Top nav with area links (a Menu button below 1100px), no side rail. Then:
- Hero and Numbers.
- Finance.
- Forecasting, with project tabs (an accordion below 700px). Project hash links open that tab, for example `/#avatar`, `/#tripmate` or `/#research-c` opens the tab, scrolls to its area and draws its chart.
- Agentic AI, with project tabs.
- Ventures (Parrot).
- Tools I built (UAT tracker, GRE Practice Centre).
- Research, with tabs, the framework stepper, policy phases and methods matrix.
- Experience.
- Toolkit.
- Outside work.
- Contact, on a dark green band: one main action (open the forecasting dashboard), two quieter live demos (travel agent, GRE practice tests), and four rows: email (with a Copy button), CV, LinkedIn and GitHub. The email address also appears in the hero.

## Run locally
```
python -m http.server 5173
```
Then open http://localhost:5173.

## Publish on GitHub Pages
1. Create a public repo named `rrraiyan.github.io`.
2. Push these files to its `main` branch.
3. The site goes live at https://rrraiyan.github.io within a minute or two.

After changing CSS or JS, bump the `?v=` number on the three links in `index.html` so visitors don't get a cached copy.

## Palette
Palette A: deep green main `#0F4A3A` · sage secondary `#4E6F62` · marigold accent `#E3A72F`, with light and dark modes.
Chart colors pass color-blind separation and 3:1 contrast checks in light and dark mode.
