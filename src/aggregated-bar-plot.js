import { css, html, LitElement } from 'lit';
import Plotly from 'plotly.js-dist';
import { plotlyStyles } from './plotly-styles.js';
import { prepareAggregatedBarData, groupAggregatedBarData } from './aggregated-bar-data.js';

const COLORS = ['#0b579f', '#e57200', '#009e73', '#cc79a7', '#7b4ab5', '#a65e2e', '#68737d'];

export class AggregatedBarPlot extends LitElement {
  static properties = {
    data: { type: Object },
    selectedMetric: { state: true },
  };

  static styles = [plotlyStyles, css`
    :host { display: block; font-family: "Roboto", sans-serif; }
    .plot { padding: 10px; }
    .controls { display: flex; flex-wrap: wrap; gap: 12px; align-items: end; }
    label { display: grid; gap: 4px; font-size: 13px; font-weight: 600; }
    select { padding: 7px 10px; border: 1px solid #adb5bd; border-radius: 4px; background: white; font: inherit; color: #222; }
    .hint { margin: 12px 0 4px; color: #555; font-size: 13px; }
    .metric-description { margin: 8px 0; font-size: 13px; }
    .notice { padding: 10px; background: #fff3cd; color: #493900; border-radius: 4px; }
    #chart { width: 100%; height: 600px; }
    .table-wrap { overflow-x: auto; }
    table { border-collapse: collapse; width: 100%; max-width: 800px; margin-top: 12px; }
    caption { text-align: left; font-weight: 600; padding-bottom: 6px; }
    th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
    th { background: #6c757d; color: white; }
  `];

  constructor() {
    super();
    this.data = null;
    this.prepared = null;
    this.selectedMetric = '';
  }

  willUpdate(changedProperties) {
    if (changedProperties.has('data')) {
      this.prepared = prepareAggregatedBarData(this.data);
      if (!this.prepared.error) {
        this.selectedMetric = this.prepared.metrics[0].metric_id;
      }
    }
  }

  updated() {
    const chart = this.shadowRoot.querySelector('#chart');
    if (!chart) {
      if (this.chart) Plotly.purge(this.chart);
      this.chart = null;
      return;
    }
    this.chart = chart;
    const metric = this.prepared.metrics.find(item => item.metric_id === this.selectedMetric);
    const grouped = groupAggregatedBarData(this.prepared, this.selectedMetric);
    const metricLabel = metric.unit ? `${metric.title} (${metric.unit})` : metric.title;
    const traces = grouped.groups.map((group, index) => ({
      type: 'bar',
      name: `${group.setup} — ${group.source}`,
      x: this.prepared.tools,
      y: group.measurements.map(measurement => measurement?.values[0].v ?? null),
      customdata: group.measurements.map(measurement => [metricLabel, measurement?.run_context ?? '']),
      marker: { color: COLORS[index] ?? `hsl(${Math.round(index * 137.508) % 360}, 65%, 40%)` },
      hovertemplate: '<b>%{x}</b><br>%{customdata[0]}: %{y}<br>Run context: %{customdata[1]}<extra>%{fullData.name}</extra>',
    }));
    const layout = {
      barmode: 'group',
      autosize: true,
      height: 600,
      margin: { l: 75, r: 25, t: 35, b: 160 },
      xaxis: { title: { text: 'Tool' }, type: 'category', categoryorder: 'array', categoryarray: this.prepared.tools },
      yaxis: { title: { text: metricLabel }, rangemode: 'tozero', zeroline: true },
      legend: { orientation: 'h', x: 0, y: -0.22, itemclick: false, itemdoubleclick: false, font: { size: 12 } },
    };
    Plotly.react(chart, traces, layout, { responsive: true, displayModeBar: false });
  }

  disconnectedCallback() {
    if (this.chart) Plotly.purge(this.chart);
    this.chart = null;
    super.disconnectedCallback();
  }

  render() {
    if (!this.prepared) return html``;
    if (this.prepared.error) return html`<p class="notice" role="alert">${this.prepared.error}</p>`;
    const grouped = groupAggregatedBarData(this.prepared, this.selectedMetric);
    const metric = this.prepared.metrics.find(item => item.metric_id === this.selectedMetric);
    return html`
      <div class="plot">
        <div class="controls">
          <label>Metric
            <select .value=${this.selectedMetric} @change=${event => { this.selectedMetric = event.target.value; }}>
              ${this.prepared.metrics.map(metric => html`<option value=${metric.metric_id}>${metric.title}${metric.unit ? ` (${metric.unit})` : ''}</option>`)}
            </select>
          </label>
        </div>
        <p class="hint">Experimental: bars show execution setups and measurement sources for one metric. Missing values are shown as --; hover over a bar for its run context.</p>
        ${metric.description ? html`<p class="metric-description">${metric.description}</p>` : ''}
        ${grouped.count
          ? html`<div id="chart"></div>`
          : html`<p class="notice" role="status">No measurements are available for this selection.</p>`}
        <div class="table-wrap">
          <table>
            <caption>Measurements by tool, execution setup and source</caption>
            <thead><tr><th>Tool</th>${grouped.groups.map(group => html`<th>${group.setup}<br>${group.source}</th>`)}</tr></thead>
            <tbody>
              ${this.prepared.tools.map((tool, index) => html`
                <tr><th scope="row">${tool}</th>${grouped.groups.map(group => html`<td title=${group.measurements[index]?.run_context ?? ''}>${group.measurements[index]?.values[0].v ?? '--'}</td>`)}</tr>
              `)}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }
}

customElements.define('aggregated-bar-plot', AggregatedBarPlot);
