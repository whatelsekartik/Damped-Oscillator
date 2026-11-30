# The Damped Oscillator — a mathematical notebook

One equation, `m y'' + c y' + k y = 0`, presented as a **mass–spring–damper** and as a **series RLC circuit**,
inside an interactive, paper-and-ink research notebook.

The mathematics is done entirely by the Python engine (`oscillator/`). The front end never solves anything:
it requests `POST /api/solve`, typesets what comes back, and draws it.

## Architecture

```
app.py                     Flask: /api/solve, /api/health, serves dist/index.html
oscillator/                Python solver and walkthrough generation
  analysis.py              structured checks and RK4 comparison built from existing solver functions
  steps.py                 backend walkthrough; roots/discriminants use a consistent decimal display
tests/                     unittest suite (backend + API extensions)
scripts/export_archive.py  records real backend responses for the offline archive
src/
  App.tsx / NotebookApp.jsx   entry, notebook shell, central state
  services/api.js             the only code that talks to the backend
  state/ClockContext.jsx      ONE playback clock; everything reads t from it
  state/useSolution.js        debounced solving, model construction
  utils/format.js             number formatting (fixed, sig, fractions, TeX)
  utils/texify.js             backend plain text -> TeX (never alters values)
  utils/trajectory.js         cubic-Hermite interpolation of backend samples
  utils/presets.js            parameter vocabulary + the four experimental conditions
  components/                 NotebookCover, NotebookNavigation, NotebookPage, EquationBlock,
                              SystemSelector, ParameterEntry, ParameterSlider, ExperimentalPreset,
                              MechanicalDiagram, CircuitDiagram, SimulationStage, Readouts,
                              PlaybackControls, ResponseGraph (Plotly), DerivationPage,
                              DerivationSection, MatrixVisualization, VerificationSection,
                              PhysicalInterpretation, MarginalNote, Tex (KaTeX), BackendText
  sections/                   pages 01-04
  styles/                     self-hosted fonts (woff2) and a woff2-only KaTeX stylesheet
```

### Backend additions (additive, backward compatible)

`POST /api/solve` still returns `steps` and `plot.points[].{t,y}`. It also returns the derivatives and structured verification data:

* `plot.points[].v`, `.a` — `y'` and `y''` from the existing `solve()` (used for velocity/current and interpolation).
* `analysis` — damping case, discriminant, roots, natural frequency, damping ratio, state matrix, eigenvalues,
  Wronskian and initial-condition checks, residual rows, and an independent RK4 comparison/trajectory.
  Its status is `verified | comparison | skipped | error`; step-count limits explain any partial or skipped RK4 work.
* `oscillator/steps.py` keeps the walkthrough output, with roots and discriminants formatted as consistent decimals.

`GET /` serves `dist/index.html` when it exists. See [the 15-minute walkthrough](docs/15-minute-walkthrough.md) for the source tour and backend file-by-file notes.

## Run and rebuild

```bash
pip install -r requirements.txt
npm install
npm run build          # writes the single-file dist/index.html
python app.py          # http://127.0.0.1:5000 — notebook + API on one origin
python -m unittest discover
```

Node.js 20.19+ or 22.12+ is needed **only to rebuild the front end**. A prebuilt `dist/index.html` can be served by Flask or opened as a static copy; Node is not part of runtime. To serve arbitrary parameter values, run the local Python solver with `python app.py`.

Development with hot reload: run `python app.py` and `npm run dev`, then open the Vite URL with
`?api=http://127.0.0.1:5000` or set `VITE_API_URL`.

### Offline archive

If the page is opened without a server (for example `dist/index.html` from disk), the four preset experiments
fall back to **recorded backend responses** in `src/data/archive.json`. The header then reads
*Archive · solver offline*. A note beside the preset cards explains that custom values need the local solver;
if a slider or field is moved off a recorded preset, the page says the diagnostics and plot still show the last
solved case rather than presenting stale values as a new result. Regenerate the archive with `python scripts/export_archive.py`.

## Honesty rules the interface follows

* Presets are drawn from real solver output, never from hand-made curves.
* Matrices and row operations in step 06 are the backend's trace, rendered verbatim.
* Verification status comes from `analysis.status`; without it the page never says "verified".
* The mass, the circuit carriers, the graph cursor, the readouts and the timeline all read one clock.
  Circuit carriers move by the charge that has flowed, `q(t) - q(0)`.

## Accessibility

Semantic landmarks and headings, a skip link, labelled controls, native range inputs (arrow keys scrub),
radio groups with arrow-key navigation for systems and presets, `aria-current` in the index, visible focus,
`prefers-reduced-motion` support (no auto-play, no page movement), and no horizontal scrolling down to 390 px.
