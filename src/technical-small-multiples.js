import { css, html, LitElement } from 'lit';
import Plotly from 'plotly.js-dist';
import { plotlyStyles } from './plotly-styles.js';
import { prepareAggregatedBarData, groupAggregatedBarData, orderTechnicalParticipants, participantColor, participantLabel, technicalOptimalRange, toggleTechnicalParticipant } from './aggregated-bar-data.js';
import { hideParticipantLimitTooltip, radarMetricTooltipStyles, showParticipantLimitTooltip } from './radar-interactions.js';
import { technicalPlotLogo } from './technical-metadata.js';
import { graphStyles } from './graph-styles.js';
import { limitedBarWidth } from './bar-sizing.js';

export class TechnicalSmallMultiples extends LitElement {
  static properties = {
    data: { type: Object }, selectedKeys: { attribute: false }, zoomedMetrics: { attribute: false }, orderedMetrics: { attribute: false },
    localSelectedKeys: { state: true }, localZoomedMetrics: { state: true }, localOrderedMetrics: { state: true },
  };

  static styles = [plotlyStyles, graphStyles, radarMetricTooltipStyles, css`
    :host { display: block; font-family: "Roboto", sans-serif; }
    .plots { padding: 10px; }
    .hint { margin: 12px 0; color: #555; font-size: 13px; }
    .notice { padding: 10px; background: #fff3cd; color: #493900; border-radius: 4px; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 450px), 1fr)); gap: 16px; }
    section { min-width: 0; border: 1px solid #ddd; border-radius: 4px; padding: 10px; }
    h3 { margin: 0; font-size: 16px; }
    .direction { margin: 4px 0; color: #555; font-size: 13px; }
    .chart { width: 100%; height: 300px; }
    .controls { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 4px; margin: 8px 0; }
    .view-switch { border-radius: 8px; }
    .view-option:disabled { opacity: .5; cursor: not-allowed; }
    .participants { display: flex; flex-wrap: wrap; gap: 4px 12px; margin: 12px 0; }
    .participant { display: inline-flex; align-items: center; gap: 5px; border: 0; background: none; padding: 4px; cursor: pointer; font: 12px "Roboto", sans-serif; text-align: left; }
    .participant[aria-pressed="false"] { opacity: .45; }
    .participant:focus-visible { outline: 2px solid #0b579f; outline-offset: 2px; }
    .swatch { width: 12px; height: 12px; flex: none; }
  `];

  constructor() {
    super();
    this.data = null;
    this.prepared = null;
    this.charts = [];
    this.selectedKeys = null;
    this.zoomedMetrics = null;
    this.orderedMetrics = null;
    this.localSelectedKeys = [];
    this.localZoomedMetrics = [];
    this.localOrderedMetrics = [];
    this.barResizeObserver = new ResizeObserver(entries => {
      entries.forEach(({ target }) => {
        const trace = target.data?.[0];
        if (!trace || trace.y.filter(value => value != null).length > 2) return;
        const width = limitedBarWidth(target.clientWidth, 95, trace.x.length);
        if (trace.width !== width) Plotly.restyle(target, { width }, [0]);
      });
    });
  }

  willUpdate(changedProperties) {
    if (changedProperties.has('data')) {
      this.prepared = prepareAggregatedBarData(this.data);
      this.localSelectedKeys = this.prepared.error ? [] : this.prepared.participants.map(participant => participant.key);
      this.localZoomedMetrics = [];
      this.localOrderedMetrics = [];
    }
  }

  toggleParticipant(key, anchor) {
    const tooltip = this.shadowRoot.querySelector('#participant-limit-tooltip');
    const selectedKeys = this.selectedKeys ?? this.localSelectedKeys;
    const next = toggleTechnicalParticipant(selectedKeys, key);
    if (!next) {
      showParticipantLimitTooltip(tooltip, anchor);
      return;
    }
    hideParticipantLimitTooltip(tooltip);
    if (this.selectedKeys !== null) {
      this.dispatchEvent(new CustomEvent('participant-toggle', {
        detail: { key, anchor }, bubbles: true, composed: true
      }));
    } else {
      this.localSelectedKeys = next;
    }
  }

  selectOrder(metricId, bestFirst) {
    if (this.orderedMetrics === null) {
      this.localOrderedMetrics = bestFirst
        ? [...this.localOrderedMetrics.filter(id => id !== metricId), metricId]
        : this.localOrderedMetrics.filter(id => id !== metricId);
    } else {
      this.dispatchEvent(new CustomEvent('metric-order-change', {
        detail: { metricId, bestFirst }, bubbles: true, composed: true
      }));
    }
  }

  selectView(metricId, zoomed) {
    if (this.zoomedMetrics === null) {
      this.localZoomedMetrics = zoomed
        ? [...this.localZoomedMetrics.filter(id => id !== metricId), metricId]
        : this.localZoomedMetrics.filter(id => id !== metricId);
    } else {
      this.dispatchEvent(new CustomEvent('metric-zoom-change', {
        detail: { metricId, zoomed }, bubbles: true, composed: true
      }));
    }
  }

  updated() {
    const charts = [...this.shadowRoot.querySelectorAll('.chart')];
    this.charts.filter(chart => !charts.includes(chart)).forEach(chart => {
      this.barResizeObserver.unobserve(chart);
      Plotly.purge(chart);
    });
    this.charts = charts;
    if (!this.prepared || this.prepared.error) return;
    const grouped = groupAggregatedBarData(this.prepared);
    const selectedKeys = this.selectedKeys ?? this.localSelectedKeys;
    const zoomedMetrics = this.zoomedMetrics ?? this.localZoomedMetrics;
    const orderedMetrics = this.orderedMetrics ?? this.localOrderedMetrics;
    const selected = this.prepared.participants.map((participant, index) => ({ participant, index }))
      .filter(({ participant }) => selectedKeys.includes(participant.key));
    charts.forEach(chart => {
      const group = grouped[Number(chart.dataset.index)];
      const chartParticipants = orderTechnicalParticipants(selected, group, orderedMetrics.includes(group.metric.metric_id));
      const measurements = chartParticipants.map(({ index }) => group.measurements[index]);
      const values = measurements.filter(Boolean).map(measurement => measurement.record.values[0].v);
      const range = zoomedMetrics.includes(group.metric.metric_id) ? technicalOptimalRange(values) : null;
      const trace = {
        type: 'bar',
        x: chartParticipants.map(({ participant }) => participant.key),
        y: measurements.map(measurement => measurement?.record.values[0].v ?? null),
        text: measurements.map(measurement => measurement ? `${measurement.record.values[0].v}` : ''),
        textposition: 'outside',
        cliponaxis: false,
        marker: { color: chartParticipants.map(({ index }) => participantColor(index)) },
        customdata: chartParticipants.map(({ participant, index }) => [
          participantLabel(participant),
          group.measurements[index]?.record.run_context ?? ''
        ]),
        hovertemplate: `<b>%{customdata[0]}</b><br>Value: %{y}${group.metric.unit ? ` ${group.metric.unit}` : ''}<br>Run context: %{customdata[1]}<extra></extra>`,
      };
      if (values.length <= 2) trace.width = limitedBarWidth(chart.clientWidth, 95, chartParticipants.length);
      const layout = {
        autosize: true, height: 300, showlegend: false,
        margin: { l: 75, r: 20, t: 40, b: 55 },
        images: technicalPlotLogo(),
        xaxis: {
          type: 'category', categoryorder: 'array',
          categoryarray: chartParticipants.map(({ participant }) => participant.key),
          tickvals: chartParticipants.map(({ participant }) => participant.key),
          ticktext: chartParticipants.map(({ index }) => `P${index + 1}`),
          title: { text: 'Participant' },
          ...(chartParticipants.length === 1 ? { range: [-0.5, 0.5] } : {}),
        },
        yaxis: {
          type: 'linear', title: { text: `${group.metric.title}${group.metric.unit ? ` (${group.metric.unit === 's' ? 'seconds' : group.metric.unit})` : ''}` }, automargin: true,
          ...(range ? { range } : { autorange: true, rangemode: 'tozero' }),
        },
      };
      Plotly.react(chart, [trace], layout, { responsive: true, displayModeBar: false });
      this.barResizeObserver.observe(chart);
    });
  }

  disconnectedCallback() {
    this.barResizeObserver.disconnect();
    this.charts.forEach(chart => Plotly.purge(chart));
    this.charts = [];
    super.disconnectedCallback();
  }

  render() {
    if (!this.prepared) return html``;
    if (this.prepared.error) return html`<p class="notice" role="alert">${this.prepared.error}</p>`;
    const grouped = groupAggregatedBarData(this.prepared);
    const selectedKeys = this.selectedKeys ?? this.localSelectedKeys;
    const zoomedMetrics = this.zoomedMetrics ?? this.localZoomedMetrics;
    const orderedMetrics = this.orderedMetrics ?? this.localOrderedMetrics;
    return html`
      <div class="plots">
        <p class="hint">Each chart has its own linear axis in the original unit: taller bars mean larger values, not necessarily better results. Compare participants within each metric, not bar heights between charts. Click the legend to filter participants. Hover for run context. Missing measurements are not plotted.</p>
        <p class="hint">Each chart has its own axis and order controls. Optimal requires at least two distinct values.</p>
        <div class="participants" role="group" aria-label="Participants">
          ${this.prepared.participants.map((participant, index) => html`
            <button type="button" class="participant" aria-pressed=${selectedKeys.includes(participant.key)}
              @click=${event => this.toggleParticipant(participant.key, event.currentTarget)}>
              <span class="swatch" style=${`background: ${participantColor(index)}`}></span>
              <strong>P${index + 1}</strong> ${participantLabel(participant)}
            </button>
          `)}
        </div>
        <div id="participant-limit-tooltip" class="radar-metric-tooltip" role="tooltip" aria-live="polite" hidden>At least one participant must remain visible.</div>
        <div class="grid">
          ${grouped.map((group, index) => {
            const zoomed = zoomedMetrics.includes(group.metric.metric_id);
            const bestFirst = orderedMetrics.includes(group.metric.metric_id);
            const values = group.measurements.filter((measurement, i) => measurement && selectedKeys.includes(this.prepared.participants[i].key))
              .map(measurement => measurement.record.values[0].v);
            const range = technicalOptimalRange(values);
            return html`
            <section>
              <h3>${group.metric.title}${group.metric.unit ? ` (${group.metric.unit})` : ''}</h3>
              <p class="direction">${group.metric.optimization === 'minimize' ? 'Lower' : 'Higher'} is better</p>
              <div class="controls btn-group btn-graphs">
                <div class="view-switch" role="group" aria-label=${`${group.metric.title} axis view`}>
                  <span class="view-switch-label">View</span>
                  <button type="button" class="btn view-option" aria-pressed=${!zoomed || !range} @click=${() => this.selectView(group.metric.metric_id, false)}>Original</button>
                  <button type="button" class="btn view-option" aria-pressed=${zoomed && !!range} ?disabled=${!range}
                    title=${range ? 'Zoom to the selected values' : 'Optimal requires at least two distinct values'}
                    @click=${() => this.selectView(group.metric.metric_id, true)}>Optimal</button>
                </div>
                <div class="view-switch" role="group" aria-label=${`${group.metric.title} participant order`}>
                  <span class="view-switch-label">Order</span>
                  <button type="button" class="btn view-option" aria-pressed=${!bestFirst} @click=${() => this.selectOrder(group.metric.metric_id, false)}>Original</button>
                  <button type="button" class="btn view-option" aria-pressed=${bestFirst} @click=${() => this.selectOrder(group.metric.metric_id, true)}>Best first</button>
                </div>
              </div>
              ${values.length
                ? html`<div class="chart" data-index=${index} aria-label=${`${group.metric.title} by participant`}></div>`
                : html`<p class="notice" role="status">No measurements for selected participants.</p>`}
            </section>
          `; })}
        </div>
        <technical-metadata .data=${this.data}></technical-metadata>
      </div>
    `;
  }
}

customElements.define('technical-small-multiples', TechnicalSmallMultiples);
