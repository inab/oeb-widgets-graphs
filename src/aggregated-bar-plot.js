import { css, html, LitElement } from 'lit';
import Plotly from 'plotly.js-dist';
import { plotlyStyles } from './plotly-styles.js';
import { prepareAggregatedBarData, groupAggregatedBarData, participantColor, participantLabel, toggleTechnicalParticipant } from './aggregated-bar-data.js';
import { hideParticipantLimitTooltip, radarMetricTooltipStyles, showParticipantLimitTooltip } from './radar-interactions.js';
import { technicalPlotLogo } from './technical-metadata.js';
import { graphStyles } from './graph-styles.js';
import { groupedBarWidth } from './bar-sizing.js';

export class AggregatedBarPlot extends LitElement {
  static properties = {
    data: { type: Object },
    selectedKeys: { attribute: false },
    localSelectedKeys: { state: true },
  };

  static styles = [plotlyStyles, graphStyles, radarMetricTooltipStyles, css`
    :host { display: block; font-family: "Roboto", sans-serif; }
    .plot { padding: 10px; }
    .hint { margin: 12px 0 4px; color: #555; font-size: 13px; }
    .notice { padding: 10px; background: #fff3cd; color: #493900; border-radius: 4px; }
    #chart { width: 100%; height: 600px; }
    .table-wrap { overflow-x: auto; }
    table { margin-top: 12px; }
    caption { text-align: left; font-weight: 600; padding-bottom: 6px; }
    .tools-table th { background-color: #ddd !important; color: #212529 !important; }
  `];

  constructor() {
    super();
    this.data = null;
    this.prepared = null;
    this.selectedKeys = null;
    this.localSelectedKeys = [];
    this.onAfterPlot = () => this.resizeBars();
    this.barResizeObserver = new ResizeObserver(() => this.resizeBars());
    this.onLegendClick = event => {
      const participant = this.prepared.participants[event.curveNumber];
      const tooltip = this.shadowRoot.querySelector('#participant-limit-tooltip');
      const selectedKeys = this.selectedKeys ?? this.localSelectedKeys;
      const next = toggleTechnicalParticipant(selectedKeys, participant.key);
      if (!next) {
        showParticipantLimitTooltip(tooltip, event.event?.target ?? this.chart);
        return false;
      }
      hideParticipantLimitTooltip(tooltip);
      if (this.selectedKeys !== null) {
        this.dispatchEvent(new CustomEvent('participant-toggle', {
          detail: { key: participant.key, anchor: event.event?.target ?? this.chart }, bubbles: true, composed: true
        }));
      } else {
        this.localSelectedKeys = next;
      }
      return false;
    };
  }

  willUpdate(changedProperties) {
    if (changedProperties.has('data')) {
      this.prepared = prepareAggregatedBarData(this.data);
      this.localSelectedKeys = this.prepared.error ? [] : this.prepared.participants.map(participant => participant.key);
    }
  }

  updated() {
    const chart = this.shadowRoot.querySelector('#chart');
    if (!chart) {
      if (this.chart) {
        this.barResizeObserver.unobserve(this.chart);
        Plotly.purge(this.chart);
      }
      this.chart = null;
      return;
    }
    this.chart = chart;
    const grouped = groupAggregatedBarData(this.prepared);
    const selectedKeys = this.selectedKeys ?? this.localSelectedKeys;
    const traces = this.prepared.participants.map((participant, index) => ({
      type: 'bar',
      name: participantLabel(participant),
      visible: selectedKeys.includes(participant.key) ? true : 'legendonly',
      x: grouped.map(group => group.metric.metric_id),
      y: grouped.map(group => group.measurements[index]?.score ?? null),
      text: grouped.map(group => {
        const measurement = group.measurements[index];
        return measurement ? `${measurement.record.values[0].v}` : '';
      }),
      textposition: 'outside',
      textfont: { size: 10 },
      cliponaxis: false,
      customdata: grouped.map(group => [
        group.metric.title,
        group.measurements[index]?.record.values[0].v ?? '',
        group.metric.unit ?? '',
        group.measurements[index]?.record.run_context ?? ''
      ]),
      marker: { color: participantColor(index) },
      hovertemplate: '<b>%{customdata[0]}</b><br>Original: %{customdata[1]} %{customdata[2]}<br>Normalized score: %{y:.3f}<br>Run context: %{customdata[3]}<extra>%{fullData.name}</extra>',
    }));
    const layout = {
      barmode: 'group',
      autosize: true,
      height: 600,
      margin: { l: 35, r: 25, t: 100, b: 120 },
      xaxis: {
        title: { text: 'Metric' }, type: 'category',
        categoryorder: 'array', categoryarray: grouped.map(group => group.metric.metric_id),
        tickvals: grouped.map(group => group.metric.metric_id),
        ticktext: grouped.map(group => `${group.metric.title}${group.metric.unit ? ` (${group.metric.unit})` : ''}`),
        ...(grouped.length === 1 ? { range: [-0.5, 0.5] } : {}),
        automargin: true,
      },
      yaxis: { range: [0, 1.15], visible: false },
      images: technicalPlotLogo(),
      legend: { orientation: 'h', x: 0, y: 1.18, font: { size: 12 }, itemdoubleclick: false },
    };
    Plotly.react(chart, traces, layout, { responsive: true, displayModeBar: false }).then(() => {
      if (this.chart === chart) {
        chart.removeAllListeners('plotly_legendclick');
        chart.on('plotly_legendclick', this.onLegendClick);
        chart.removeListener('plotly_afterplot', this.onAfterPlot);
        chart.on('plotly_afterplot', this.onAfterPlot);
        this.resizeBars();
        this.barResizeObserver.observe(chart);
      }
    });
  }

  resizeBars() {
    const chart = this.chart;
    const axis = chart?._fullLayout?.xaxis;
    if (!axis?._length || !chart.data?.length) return;
    const visible = chart.data.filter(trace => trace.visible !== 'legendonly' && trace.visible !== false).length;
    const width = groupedBarWidth(axis._length, Math.abs(axis.range[1] - axis.range[0]), visible);
    if (chart.data.some(trace => (trace.width ?? null) !== width)) {
      Plotly.restyle(chart, { width });
    }
  }

  disconnectedCallback() {
    this.barResizeObserver.disconnect();
    if (this.chart) Plotly.purge(this.chart);
    this.chart = null;
    super.disconnectedCallback();
  }

  render() {
    if (!this.prepared) return html``;
    if (this.prepared.error) return html`<p class="notice" role="alert">${this.prepared.error}</p>`;
    const grouped = groupAggregatedBarData(this.prepared);
    const selectedKeys = this.selectedKeys ?? this.localSelectedKeys;
    return html`
      <div class="plot">
        <p class="hint">Bars are grouped by metric and labeled with original values. Heights are normalized separately for each metric; higher means better, not necessarily a larger original value. Compare participants within the same metric, not heights across metrics. Click the legend to filter participants. Hover for values and run context; missing values are shown as -- below.</p>
        <div id="chart"></div>
        <div id="participant-limit-tooltip" class="radar-metric-tooltip" role="tooltip" aria-live="polite" hidden>At least one participant must remain visible.</div>
        <div class="table-wrap">
          <table class="tools-table">
            <caption>Original measurements by participant and metric</caption>
            <thead><tr><th>Participant</th>${grouped.map(group => html`<th title=${group.metric.description ?? ''}>${group.metric.title}${group.metric.unit ? ` (${group.metric.unit})` : ''}</th>`)}</tr></thead>
            <tbody>
              ${this.prepared.participants.map((participant, index) => selectedKeys.includes(participant.key) ? html`
                <tr><th scope="row">${participant.setup} + ${participant.label}<br>${participant.source}</th>${grouped.map(group => html`<td title=${group.measurements[index]?.record.run_context ?? ''}>${group.measurements[index]?.record.values[0].v ?? '--'}</td>`)}</tr>
              ` : '')}
            </tbody>
          </table>
        </div>
        <p class="hint">Normalization ranges (before minimization inversion): ${grouped.map(group => group.range
          ? `${group.metric.title}: ${group.range.min}–${group.range.max}${group.metric.unit ? ` ${group.metric.unit}` : ''} (${group.metric.scale}, ${group.metric.optimization})`
          : `${group.metric.title}: no measurements`).join('; ')}.</p>
        <technical-metadata .data=${this.data}></technical-metadata>
      </div>
    `;
  }
}

customElements.define('aggregated-bar-plot', AggregatedBarPlot);
