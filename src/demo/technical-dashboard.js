import { css, html, LitElement } from 'lit';
import Plotly from 'plotly.js-dist';
import { plotlyStyles } from '../plotly-styles.js';
import { prepareAggregatedBarData, groupAggregatedBarData, participantColor, participantLabel, toggleTechnicalParticipant } from '../aggregated-bar-data.js';
import { attachRadarMetricTooltips, hideParticipantLimitTooltip, radarMetricTooltipStyles, showParticipantLimitTooltip } from '../radar-interactions.js';
import { technicalPlotLogo } from '../technical-metadata.js';
import '../aggregated-bar-plot.js';
import '../technical-small-multiples.js';
import '../technical-metadata.js';

export class TechnicalDashboard extends LitElement {
  static properties = {
    data: { type: Object },
    view: { state: true },
    selectedKeys: { state: true },
    zoomedMetrics: { state: true },
    orderedMetrics: { state: true },
  };

  static styles = [plotlyStyles, radarMetricTooltipStyles, css`
    :host { display: block; font-family: "Roboto", sans-serif; }
    .dashboard { padding: 10px; }
    .controls { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin: 8px 0; }
    button { padding: 5px 12px; border: 1px solid #0b7285; border-radius: 999px; background: white; color: #0b7285; cursor: pointer; font: inherit; }
    button[aria-pressed="true"] { background: #0b7285; color: white; }
    .hint { margin: 8px 0; font-size: 13px; color: #555; }
    .notice { padding: 10px; background: #fff3cd; color: #493900; border-radius: 4px; }
    #radar { width: 100%; height: 600px; }
  `];

  constructor() {
    super();
    this.data = null;
    this.prepared = null;
    this.view = 'radar';
    this.selectedKeys = [];
    this.zoomedMetrics = [];
    this.orderedMetrics = [];
    this.radar = null;
    this.onRadarLegendClick = event => {
      this.toggleParticipant(this.prepared.participants[event.curveNumber].key, event.event?.target ?? this.radar);
      return false;
    };
    this.onRadarAfterPlot = () => this.updateRadarTooltips();
  }

  willUpdate(changedProperties) {
    if (changedProperties.has('data')) {
      this.prepared = prepareAggregatedBarData(this.data);
      this.selectedKeys = this.prepared.error ? [] : this.prepared.participants.map(participant => participant.key);
      this.zoomedMetrics = [];
      this.orderedMetrics = [];
    }
  }

  toggleParticipant(key, anchor) {
    const tooltip = this.shadowRoot.querySelector('#participant-limit-tooltip');
    const next = toggleTechnicalParticipant(this.selectedKeys, key);
    if (!next) {
      showParticipantLimitTooltip(tooltip, anchor);
      return;
    }
    this.selectedKeys = next;
    hideParticipantLimitTooltip(tooltip);
  }

  updateRadarTooltips() {
    const tooltip = this.shadowRoot.querySelector('#technical-radar-tooltip');
    if (!this.radar || !tooltip) return;
    const groups = groupAggregatedBarData(this.prepared);
    attachRadarMetricTooltips(this.radar, tooltip, metricId => {
      const group = groups.find(item => item.metric.metric_id === metricId);
      if (!group) return null;
      return {
        title: group.metric.title,
        values: this.prepared.participants.map((participant, index) => {
          const measurement = group.measurements[index];
          const value = measurement ? `${measurement.record.values[0].v}${group.metric.unit ? ` ${group.metric.unit}` : ''}` : '--';
          return `${participantLabel(participant)}${this.selectedKeys.includes(participant.key) ? '' : ' (hidden)'}: ${value}`;
        }),
      };
    });
  }

  updated() {
    const radar = this.shadowRoot.querySelector('#radar');
    if (!radar) {
      if (this.radar) Plotly.purge(this.radar);
      this.radar = null;
      return;
    }
    this.radar = radar;
    const groups = groupAggregatedBarData(this.prepared);
    const traces = this.prepared.participants.map((participant, index) => {
      const measurements = groups.map(group => group.measurements[index]);
      const theta = groups.map(group => group.metric.metric_id);
      const scores = measurements.map(measurement => measurement?.score ?? null);
      const hover = groups.map((group, i) => [
        group.metric.title, measurements[i]?.record.values[0].v ?? '',
        group.metric.unit ?? '', measurements[i]?.record.run_context ?? ''
      ]);
      return {
        type: 'scatterpolar', mode: 'lines+markers',
        name: participantLabel(participant),
        visible: this.selectedKeys.includes(participant.key) ? true : 'legendonly',
        r: [...scores, scores[0]], theta: [...theta, theta[0]], customdata: [...hover, hover[0]],
        connectgaps: false, fill: measurements.every(Boolean) ? 'toself' : 'none',
        opacity: 0.75, line: { color: participantColor(index) },
        marker: { color: participantColor(index) },
        hovertemplate: '<b>%{customdata[0]}</b><br>Original: %{customdata[1]} %{customdata[2]}<br>Normalized score: %{r:.3f}<br>Run context: %{customdata[3]}<extra>%{fullData.name}</extra>',
      };
    });
    Plotly.react(radar, traces, {
      height: 600, autosize: true, showlegend: true,
      margin: { l: 90, r: 90, t: 60, b: 130 },
      images: technicalPlotLogo(),
      legend: { orientation: 'h', x: 0, y: -0.22, font: { size: 12 }, itemdoubleclick: false },
      polar: {
        bgcolor: '#E5ECF6',
        radialaxis: { range: [0, 1], tickvals: [0, 0.25, 0.5, 0.75, 1], ticktext: ['worst', '', '', '', 'best'], gridcolor: 'white' },
        angularaxis: {
          categoryorder: 'array', categoryarray: groups.map(group => group.metric.metric_id),
          tickvals: groups.map(group => group.metric.metric_id),
          ticktext: groups.map(group => group.metric.title),
          gridcolor: 'white',
        },
      },
    }, { responsive: true, displayModeBar: false }).then(chart => {
      if (this.radar !== chart) return;
      chart.removeListener('plotly_legendclick', this.onRadarLegendClick);
      chart.removeListener('plotly_afterplot', this.onRadarAfterPlot);
      chart.on('plotly_legendclick', this.onRadarLegendClick);
      chart.on('plotly_afterplot', this.onRadarAfterPlot);
      this.updateRadarTooltips();
    });
  }

  disconnectedCallback() {
    if (this.radar) Plotly.purge(this.radar);
    this.radar = null;
    super.disconnectedCallback();
  }

  render() {
    if (!this.prepared) return html``;
    if (this.prepared.error) return html`<p class="notice" role="alert">${this.prepared.error}</p>`;
    return html`
      <div class="dashboard" @participant-toggle=${event => this.toggleParticipant(event.detail.key, event.detail.anchor)}>
        <div class="controls" role="group" aria-label="Technical view">
          ${[['radar', 'Radar plot'], ['normalized', 'Aggregated bar plot'], ['raw', 'Metric bar plots']].map(([value, title]) => html`
            <button type="button" aria-pressed=${this.view === value} @click=${() => { this.view = value; }}>${title}</button>
          `)}
        </div>
        <div id="participant-limit-tooltip" class="radar-metric-tooltip" role="tooltip" aria-live="polite" hidden>At least one participant must remain visible.</div>
        ${this.view === 'radar' ? html`
          <p class="hint">Normalized per metric; higher scores are better. Click a legend entry to show or hide a participant. Hover or focus a metric label to see every participant's original value, including hidden participants. Hover a point for its run context. Scores and colors match the normalized bar view.</p>
          <div id="radar" aria-label="Technical radar plot"></div>
          <div id="technical-radar-tooltip" class="radar-metric-tooltip" role="tooltip" hidden></div>
          <technical-metadata .data=${this.data}></technical-metadata>
        ` : this.view === 'normalized' ? html`
          <aggregated-bar-plot .data=${this.data} .selectedKeys=${this.selectedKeys}></aggregated-bar-plot>
        ` : html`
          <technical-small-multiples .data=${this.data} .selectedKeys=${this.selectedKeys} .zoomedMetrics=${this.zoomedMetrics} .orderedMetrics=${this.orderedMetrics}
            @metric-zoom-change=${event => {
              const { metricId, zoomed } = event.detail;
              this.zoomedMetrics = zoomed
                ? [...this.zoomedMetrics.filter(id => id !== metricId), metricId]
                : this.zoomedMetrics.filter(id => id !== metricId);
            }}
            @metric-order-change=${event => {
              const { metricId, bestFirst } = event.detail;
              this.orderedMetrics = bestFirst
                ? [...this.orderedMetrics.filter(id => id !== metricId), metricId]
                : this.orderedMetrics.filter(id => id !== metricId);
            }}></technical-small-multiples>
        `}
      </div>
    `;
  }
}

customElements.define('technical-dashboard', TechnicalDashboard);
