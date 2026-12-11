<p align="center">
  <img src="./public/opeb_logo.gif" width="200" alt="OpenEBench logo" />
</p>

<h1 align="center">OpenEBench Graph Widgets</h1>

<p align="center">
  Interactive benchmarking charts for <a href="https://openebench.bsc.es/">OpenEBench</a>, built with <a href="https://lit.dev/">Lit</a> and Plotly.
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@inb/oeb-widgets-graphs"><img src="https://img.shields.io/npm/v/%40inb%2Foeb-widgets-graphs?label=npm%20published" alt="Published npm version" /></a>
  <a href="https://www.npmjs.com/package/@inb/oeb-widgets-graphs"><img src="https://img.shields.io/npm/dm/%40inb%2Foeb-widgets-graphs" alt="Monthly npm downloads" /></a>
  <a href="https://inab.github.io/oeb-widgets-graphs/"><img src="https://img.shields.io/badge/docs-examples-blue" alt="Documentation and examples" /></a>
  <a href="https://github.com/inab/oeb-widgets-graphs/blob/main/LICENSE"><img src="https://img.shields.io/badge/license-Apache--2.0-blue" alt="License: Apache 2.0" /></a>
  <a href="https://nodejs.org/en/about/previous-releases"><img src="https://img.shields.io/badge/Node.js-26%20LTS%20recommended-339933" alt="Node.js 26 LTS recommended" /></a>
  <img src="https://img.shields.io/github/languages/code-size/inab/oeb-widgets-graphs" alt="GitHub code size" />
</p>

<p align="center">
  <img src="./public/scatterplot-preview.gif" alt="Example scatter plot" />
</p>

## Contents

- [Contents](#contents)
- [Documentation and examples](#documentation-and-examples)
- [Requirements and dependencies](#requirements-and-dependencies)
- [Development](#development)
- [Usage](#usage)
- [Plot types](#plot-types)
  - [Bar plot](#bar-plot)
  - [Scatter plot](#scatter-plot)
  - [Box plot](#box-plot)
  - [Radar plot](#radar-plot)
  - [Line plot](#line-plot)
- [Technical plots](#technical-plots)
  - [Technical radar plot](#technical-radar-plot)
  - [Aggregated bar plot](#aggregated-bar-plot)
  - [Metric bar plots](#metric-bar-plots)
  - [Technical bar data format](#technical-bar-data-format)
- [Documentation and GitHub Pages](#documentation-and-github-pages)
- [Project structure](#project-structure)

## Documentation and examples

- [Documentation and interactive examples](https://inab.github.io/oeb-widgets-graphs/)
- [npm package](https://www.npmjs.com/package/@inb/oeb-widgets-graphs)
- [Example applications](https://github.com/inab/demo_oeb-widgets-graphs)
- [Changelog](https://github.com/inab/oeb-widgets-graphs/blob/main/CHANGELOG.md)
- [Contributing](https://github.com/inab/oeb-widgets-graphs/blob/main/CONTRIBUTING.md)
- [Citation](https://github.com/inab/oeb-widgets-graphs/blob/main/CITATION.cff)
- [Related poster (2025)](https://doi.org/10.7490/f1000research.1120180.1)

## Requirements and dependencies

For development and builds, use a supported Node.js LTS release. Node.js
**26 LTS** is recommended and pinned in `.nvmrc`; the build has also been
tested with Node.js 24.

| Dependency | Version range | Purpose |
| --- | --- | --- |
| [Lit](https://lit.dev/) | `^3.3.3` | Web components |
| [Plotly.js](https://plotly.com/javascript/) | `^4.3.1` | Chart rendering |
| [D3](https://d3js.org/) | `^7.9.2` | Data visualization utilities |
| [Bootstrap](https://getbootstrap.com/) | `^5.3.9` | UI styles |
| [jsPDF](https://github.com/parallax/jsPDF) | `^4.2.1` | PDF export |
| [jsPDF-AutoTable](https://github.com/simonbengtsson/jsPDF-AutoTable) | `^5.0.9` | Tables in PDF exports |
| [html2canvas](https://html2canvas.hertzen.com/) | `^1.4.1` | HTML capture for exports |
| [simple-statistics](https://simple-statistics.github.io/) | `^8.0.0` | Statistical calculations |
| [pareto-frontier](https://www.npmjs.com/package/pareto-frontier) | `^1.1.1` | Pareto frontier calculations |
| [Vite](https://vite.dev/) | `^8.4.2` | Development server and build tool |

These are declared ranges; see `package-lock.json` for locked versions.

## Development

Use the Node.js version in `.nvmrc`, then install and run the demo:

```sh
nvm install
nvm use
npm ci
npm run dev
```

The demo opens at `/src/demo/index.html`. Its plot and sample selectors cover
the examples listed below. Run the focused statistics tests with
`node --test tests/line-statistics.test.js`.

```sh
npm run build
```

The build writes the package to `dist/` and copies this README into it without
the development section, using version-specific npm CDN URLs for its images.
See the [demo source](https://github.com/inab/oeb-widgets-graphs/tree/main/src/demo)
for sample data and local development examples.
To explore the technical widgets, open the local demo, select **Technical
plots**, and choose a view using the chips.
Changing the source version does not publish a new npm release.

## Usage

Install the package:

```sh
npm install @inb/oeb-widgets-graphs
```

In an application using a bundler, import the package and provide the data:

```html
<widget-element id="benchmark"></widget-element>

<script type="module">
  import '@inb/oeb-widgets-graphs';

  const response = await fetch('/path/to/BARPLOT.json');
  if (!response.ok) throw new Error('Failed to load benchmark data');
  const graphData = await response.json();
  const widget = document.getElementById('benchmark');
  widget.type = 'bar-plot';
  widget.data = JSON.stringify(graphData);
</script>
```

The supported types are `bar-plot`, `2D-plot` (scatter), `box-plot`,
`radar-plot`, `line-plot`, `aggregated-bar-plot` and `technical-raw-plot`.
Each type expects its corresponding data structure; examples are linked below.

Alternatively, a built UMD bundle can be loaded directly:

```html
<script src="https://cdn.jsdelivr.net/npm/@inb/oeb-widgets-graphs@1.3.2/oeb-widgets-graphs.umd.js"></script>
```

## Plot types

### Bar plot

Compares participants using one metric. Results can be sorted and classified
into quartiles, shown alongside the chart in a table. Negative values are
supported; the original view includes the zero baseline. Results are ranked
highest first by default; set `visualization.optimization` to `"minimize"` to
rank lowest first (and make the lowest quartile the best one). Once sorted,
a "Reverse Order" button lets the user invert the display order; quartile
classification is not affected. The view selector shows whether the original
or optimal axis range is active. One or two participants are displayed with
bounded bar widths rather than filling the chart. Long participant labels are
shortened on the axis; hover the label or bar for the full name. When there
are many participants, scroll the chart horizontally to see every label.

Samples: [default](https://github.com/inab/oeb-widgets-graphs/blob/main/src/demo/files/BARPLOT.json),
[one participant](https://github.com/inab/oeb-widgets-graphs/blob/main/src/demo/files/BARPLOT_SINGLE.json),
[many participants](https://github.com/inab/oeb-widgets-graphs/blob/main/src/demo/files/BARPLOT_MANY.json),
[mixed signs](https://github.com/inab/oeb-widgets-graphs/blob/main/src/demo/files/BARPLOT_NEGATIVE_MIXED.json),
[all negative](https://github.com/inab/oeb-widgets-graphs/blob/main/src/demo/files/BARPLOT_NEGATIVE_ALL.json),
[minimize](https://github.com/inab/oeb-widgets-graphs/blob/main/src/demo/files/BARPLOT_MINIMIZE.json).

[Live demo](https://inab.github.io/oeb-widgets-graphs/_examples/barplot.html)

<img width="320" height="240" alt="Bar plot example" src="./public/barplot-preview.gif" />

### Scatter plot

Compares participants on two metrics. Available classifications include square
quartiles, diagonal quartiles based on distance from the optimal corner, and
K-means clustering. The view selector shows the active axis range; changing
views preserves the selected participants. Classification and the Optimal view
require `visualization.optimization` to define an optimal corner. If it is
missing, those options are disabled and explain why on hover.
At least one participant must remain visible; K-means needs at least four
participants. A message explains when a selection reaches the limit.
On narrow screens or in narrow containers, the classification table moves
below the chart. The legend is scrollable so it remains inside the plot.

Samples: [top-right](https://github.com/inab/oeb-widgets-graphs/blob/main/src/demo/files/SCATTERPLOT.json),
[top-left](https://github.com/inab/oeb-widgets-graphs/blob/main/src/demo/files/SCATTERPLOT_TOP_LEFT.json),
[bottom-right](https://github.com/inab/oeb-widgets-graphs/blob/main/src/demo/files/SCATTERPLOT_BOTTOM_RIGHT.json),
[bottom-left](https://github.com/inab/oeb-widgets-graphs/blob/main/src/demo/files/SCATTERPLOT_BOTTOM_LEFT.json),
[negative values](https://github.com/inab/oeb-widgets-graphs/blob/main/src/demo/files/SCATTERPLOT_NEGATIVE.json),
[no optimal corner](https://github.com/inab/oeb-widgets-graphs/blob/main/src/demo/files/SCATTERPLOT_NO_OPTIMIZATION.json).

[Live demo](https://inab.github.io/oeb-widgets-graphs/_examples/scatterplot.html)

<img width="320" height="240" alt="Scatter plot example" src="./public/scatterplot-preview.gif" />

### Box plot

Compare distributions and sort participants by median. Change orientation and
graph style, or select participants in the legend or table. Hidden rows show
`--`; at least one participant must remain visible. Table and hover values use
five decimal places.

Samples: [minimum](https://github.com/inab/oeb-widgets-graphs/blob/main/src/demo/files/BOXPLOT.json),
[maximum](https://github.com/inab/oeb-widgets-graphs/blob/main/src/demo/files/BOXPLOT_MAXIMIZE.json),
[no optimization](https://github.com/inab/oeb-widgets-graphs/blob/main/src/demo/files/BOXPLOT_NO_OPTIMIZATION.json),
[negative values](https://github.com/inab/oeb-widgets-graphs/blob/main/src/demo/files/BOXPLOT_NEGATIVE.json).

[Live demo](https://inab.github.io/oeb-widgets-graphs/_examples/boxplot.html)

<img width="320" height="240" alt="Box plot example" src="./public/boxplot-preview.gif" />

### Radar plot

Compares multiple metrics on axes radiating from a common center, with one
trace per tool. It has two modes, chosen by the metric definitions in
`metrics_series`. Click a participant in the legend to show or hide it; at
least one participant remains visible. Hover or focus a metric label to see
the original values of all participants, including those hidden in the legend.
The last-update date comes from `visualization.dates.modification` or, if
absent, `dates.modification`; missing dates are shown as "Not provided" and
malformed dates are identified explicitly. The example dates are synthetic.

**Standard mode** (default). Values are plotted as they are, without
normalization, so it is only reliable when all metrics share a similar scale.
Metrics marked for minimization are plotted with their values negated.

**Normalized mode** uses the same widget for metrics with different scales.
See [Technical radar plot](#technical-radar-plot) for configuration and usage.

The normalized widget displays a table of the scales, bounds and directions
used.

[Live demo](https://inab.github.io/oeb-widgets-graphs/_examples/radarplot.html) |
Samples: [standard](https://github.com/inab/oeb-widgets-graphs/blob/main/src/demo/files/RADARPLOT.json),
[normalized](https://github.com/inab/oeb-widgets-graphs/blob/main/src/demo/files/RADARPLOT_TECHNICAL.json)

**Standard radar**

<img width="320" height="240" alt="Standard radar plot example" src="./public/radarplot-standard.gif" />

### Line plot

Displays relationships between numerical variables with connected data points,
allowing trends and multiple datasets to be compared. By default, a diagonal
random-classifier reference line is shown. For ROC curves it represents chance:
the true positive rate equals the false positive rate, with AUC 0.5 over [0, 1].
Set `inline_data.visualization.show_random_classifier` to `false` for other
plots, such as precision-recall curves. The line is excluded from
classification and statistical calculations. No precision-recall baseline is
calculated automatically. Click a legend entry to show or hide a curve; at
least one participant must remain visible. Statistics continue to use all
participants, regardless of visibility.

The Quartiles (AUC) and Average (AUC) views compare the area under each curve
over the X range shared by all participants, using linear interpolation at the
range boundaries. The Y-axis optimization determines whether a higher or lower
area is better. These comparisons require finite points, monotonic X values,
and a nonzero shared X range. In these views, the legend labels identify each
curve's classification, and the table lists its shared-range AUC with a
tooltip explaining the calculation. The plot
shows the shared X range and, in Average view, the mean AUC across all
participants. This mean is a number, not a participant curve. Outside these
comparison views, AUC annotations use each curve's full input range.
The interquartile-range table instead pools all participant points on each axis.

[Live demo](https://inab.github.io/oeb-widgets-graphs/_examples/lineplot.html) |
Example data: [ROC](https://github.com/inab/oeb-widgets-graphs/blob/main/src/demo/files/LINEPLOT.json),
[precision-recall](https://github.com/inab/oeb-widgets-graphs/blob/main/src/demo/files/LINEPLOT_PRECISION_RECALL.json)

<img width="320" height="240"  alt="Line plot example" src="./public/lineplot-preview.gif" />

## Technical plots

The technical plot examples use synthetic values, not the measurements in the
[technical-metrics mapping spreadsheet](https://docs.google.com/spreadsheets/d/1EeeKs3kOX0G0Xedxuu6kp9YFeAJzOyXpN2ZhRIiwCEE/edit?gid=996761434#gid=996761434).
Technical plots use the same `<widget-element>` interface described in
[Usage](#usage):

| View | Widget type | Data format |
| --- | --- | --- |
| Technical radar | `radar-plot` | [Normalized radar example](https://github.com/inab/oeb-widgets-graphs/blob/main/src/demo/files/RADARPLOT_TECHNICAL.json) |
| Aggregated bar plot | `aggregated-bar-plot` | [Technical bar example](https://github.com/inab/oeb-widgets-graphs/blob/main/src/demo/files/AGGREGATED_BARPLOT.json) |
| Metric bar plots | `technical-raw-plot` | [Technical bar example](https://github.com/inab/oeb-widgets-graphs/blob/main/src/demo/files/AGGREGATED_BARPLOT.json) |

These examples describe the current build; an older published package may not
include the technical bar widget types yet. The combined dashboard is demo-only;
standalone widgets manage participant selection independently.

To explore all three demo views, select **Technical plots** in the local demo
and choose a view using the chips.
The standalone examples are also available on GitHub Pages:
[radar](https://inab.github.io/oeb-widgets-graphs/_examples/technical-radarplot.html),
[aggregated bars](https://inab.github.io/oeb-widgets-graphs/_examples/aggregated-barplot.html),
and [metric bars](https://inab.github.io/oeb-widgets-graphs/_examples/metric-barplots.html).

The tab offers radar, aggregated bars and metric bars, using the same
synthetic dataset and participant colors. Each view has a clickable participant
legend; at least one participant must remain selected. The selection persists
when switching views.
Each technical view shows its dataset metadata below the plot and an OpenEBench
logo in its chart.
Normalization ranges are calculated from the full dataset, not recalculated
when participants are hidden, so scores remain stable.

### Technical radar plot

The technical radar (synthetic demo) normalizes metrics with different units.
Hover or focus a metric label to list the original values of all participants,
including hidden ones. Hover a point for its run context.
The table below the chart shows each metric's scale, raw bounds and preferred
direction.

Normalized mode is enabled when any metric declares `"scale": "linear"` or
`"log"`, optionally with `unit`, `min` and `max`. Each axis is normalized to
0–1 with the best result on the outside (minimized metrics are inverted).
Use `"log"` for values spanning orders of magnitude, and explicit bounds for
fixed ranges such as 0–1 or 0–100. Hover shows the original value and unit.

```json
{ "metric_id": "PEAK_RAM", "title": "Peak RAM usage", "optimization": "minimize",
  "scale": "log", "unit": "MB" }
```

**Package usage:** use `radar-plot` with the
[normalized radar data format](https://github.com/inab/oeb-widgets-graphs/blob/main/src/demo/files/RADARPLOT_TECHNICAL.json).
Copy that example to your application and serve it at the path below:

```html
<widget-element id="technical-radar"></widget-element>
<script type="module">
  import '@inb/oeb-widgets-graphs';

  const response = await fetch('/data/RADARPLOT_TECHNICAL.json');
  if (!response.ok) throw new Error('Failed to load radar data');
  const widget = document.querySelector('#technical-radar');
  widget.setAttribute('type', 'radar-plot');
  widget.setAttribute('data', JSON.stringify(await response.json()));
</script>
```

In this format, `challenge_participants` contains one record per participant
and metric with a `label`, `metric_id` and `values[0].v`. Define the axes in
`visualization.representations[0].metrics_series`, including `scale` for
normalized mode.
The technical dashboard data uses a different representation and cannot be
passed directly to `radar-plot`.

<img width="320" height="240"  alt="Technical radar plot with participant filtering" src="./public/technical-radar.gif" />

### Aggregated bar plot

**Package usage:** use `aggregated-bar-plot` with the same
[technical bar data format](https://github.com/inab/oeb-widgets-graphs/blob/main/src/demo/files/AGGREGATED_BARPLOT.json)
as the metric bar plots. Copy that example to your application and serve it
at the path below:

```html
<widget-element id="aggregated-bars"></widget-element>
<script type="module">
  import '@inb/oeb-widgets-graphs';

  const response = await fetch('/data/AGGREGATED_BARPLOT.json');
  if (!response.ok) throw new Error('Failed to load technical metric data');
  const widget = document.querySelector('#aggregated-bars');
  widget.setAttribute('type', 'aggregated-bar-plot');
  widget.setAttribute('data', JSON.stringify(await response.json()));
</script>
```

Click the legend to filter participants; at least one must remain visible.
The table follows the selection, while normalization ranges use the complete
dataset. Dataset information appears below the table.

Metrics are grouped on the X axis. Each colored bar represents a participant
(tool, execution setup and measurement source), identified in the legend.
Bar heights are normalized independently per metric to 0-1 using the same
linear or logarithmic approach as the technical radar; the Y-axis numbers are
hidden because the metrics have different units. Higher scores are better,
including for minimized metrics, so a taller bar can mean a lower original
value. Compare participants within a metric; equal heights across different
metrics do not imply equivalent performance. Bar labels show original values,
with units on the metric labels. Hover shows original values and units, the
normalized score and run context. The table shows original values, with
missing measurements as `--`, never zero.
The chart lists the normalization ranges below the table.
Bars remain width-limited when one or two participants are selected.

<img width="320" height="240"  alt="Aggregated bar plot with participant filtering" src="./public/aggregated-bars.gif" />

### Metric bar plots

**Package usage:** use `technical-raw-plot` with the
[metric bar data format](https://github.com/inab/oeb-widgets-graphs/blob/main/src/demo/files/AGGREGATED_BARPLOT.json).
Copy that example to your application and serve it at the path below:

```html
<widget-element id="technical-metrics"></widget-element>
<script type="module">
  import '@inb/oeb-widgets-graphs';

  const response = await fetch('/data/AGGREGATED_BARPLOT.json');
  if (!response.ok) throw new Error('Failed to load technical metric data');
  const widget = document.querySelector('#technical-metrics');
  widget.setAttribute('type', 'technical-raw-plot');
  widget.setAttribute('data', JSON.stringify(await response.json()));
</script>
```

The widget includes its own participant legend below the description; click
participants to show or hide them across charts. At least one must remain
visible. The dataset ID uses `_id` or `series_type`; the optional last-update
date is read from `dates.modification` or `visualization.dates.modification`.
Missing dates are shown as "Not provided"; the example date is synthetic.
The OpenEBench logo follows the same host-specific visibility as other plots.

Select **Metric bar plots** in the same tab for a complementary
small-multiples view: each metric has its own chart with a linear,
zero-inclusive axis in its original unit. Participant colors and the P1, P2,
etc. key are shared across charts. Labels show raw measurements, and each
chart states whether lower or higher is better. Taller bars always mean larger
raw values, not necessarily better results. Axis ranges differ between charts,
so compare participants within each chart, not bar heights across charts.
The normalized bars and radar give a compact relative overview; these individual
charts make the original measurements easier to interpret. Each chart has its
own **Original** and **Optimal** controls. Optimal fits that metric's
axis to its selected measurements, as in the regular bar plot.
This can exclude zero and exaggerate differences between bar lengths; the
default **Original** view includes zero. Optimal is unavailable for fewer
than two distinct values, and the axis remains zero-inclusive. The independent
**Order: Original** and **Best first** controls order each chart's participants:
lower values first for minimized metrics, higher values first for maximized
metrics, and missing values last. Ties keep their original order. Filtering
and zooming do not change the selected ordering.
The charts adapt to the available width, wrapping into fewer columns on smaller
screens. Bars are width-limited when one or two measurements are visible.

<img width="320" height="240"  alt="Metric bar plots with independent ordering and axis controls" src="./public/metric-bars.gif" />

The sample uses invented values for the same illustrative metrics as the
technical radar, including accuracy. It does not establish that FastQC and
Falco, or Galaxy and Nextflow measurements, actually provide equivalent
measurements. The sample CPU percentage uses 100% per core. For real data,
verify meaning, scope and units before assigning a shared metric ID; the
widget does not convert units or establish equivalence. In particular, keep
Galaxy runtime, Nextflow realtime and Nextflow duration separate unless their
measurement intervals are verified; allocated memory is not peak memory, and
Galaxy maximum memory and Nextflow peak RSS need scope verification. Nextflow
CPU conventions, rchar and wchar definitions, and Treecript mappings also
need verification. Do not assume rchar/wchar are physical disk I/O. Setup
time, cached environments, hardware, software versions, input data and the
measured task can affect results. Compare like-for-like runs.

### Technical bar data format

Both technical bar widgets accept the same input. The data object has a top-level `challenge_participants` array and
`visualization.representations` array. Each [synthetic example record](https://github.com/inab/oeb-widgets-graphs/blob/main/src/demo/files/AGGREGATED_BARPLOT.json)
in `challenge_participants` contains a tool `label`, `execution_setup`, `measurement_source`, `workflow`,
`run_context`, `metric_id` and one finite `values[0].v`. The workflow identifies
the analysis or workload, not its execution platform. There is no workflow
selector: one dataset must describe one workflow. The `run_context` identifies
the specific workflow variant or run and is shown on hover.

For now, only one value per tool, setup, source and metric is accepted.
Repeated runs or variants of a shared step must be separated into datasets;
they are not silently combined. This widget does not compute summaries or
display uncertainty: provide no `e` value (or `e: 0`). Metric definitions
need a unique `metric_id`, `title`, `scale` (`linear` or `log`) and
`optimization` (`minimize` or `maximize`), under a representation of type
`technical-raw-plot` (the legacy `aggregated-bar-plot` representation is also
accepted), with optional `unit`, `description`,
`min` and `max`. Logarithmic values and bounds must be positive. Unless
provided, linear bounds use zero or the observed minimum (whichever is lower)
and the observed maximum; log bounds round the observed extremes outward to
powers of ten. Normalized scores for values outside explicit bounds are clipped;
raw measurements are unchanged. An equal-bound
range gives a neutral score of 0.5. Scores based on observed ranges may
change when participants change; specify fixed bounds for stable comparisons.

## Documentation and GitHub Pages

The Jekyll site is in the `docs` folder on the `docs` branch. Preview it
locally with Ruby and Bundler:

```sh
cd docs
bundle install
bundle exec jekyll serve
```

The interactive examples load the widget bundle and sample JSON from the
public GitHub revision pinned as `demo_revision` in `docs/_config.yml`.
Each example provides a runnable HTML snippet and a sample JSON link. Update
the revision after its bundle and samples are available on GitHub. The
examples do not depend on the npm release, but browsers need jsDelivr access.

For branch-based deployment, configure **Settings → Pages** to deploy from
the `docs` branch and `/docs` folder. Pushing committed changes triggers a
build; check the Pages deployment in the repository's **Actions** tab.

## Project structure

- `src/`: widget components and shared styles.
- `src/demo/`: local demo and example JSON data.
- `dist/`: built distributable package.
- `docs/`: documentation site on the `docs` branch.

## License

[Apache License 2.0](LICENSE).
