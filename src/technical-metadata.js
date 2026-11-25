import { css, html, LitElement } from 'lit';
import { isBSC, oebIcon } from './utils.js';
import { graphStyles } from './graph-styles.js';

export function technicalPlotLogo() {
  return [{
    source: oebIcon, xref: 'paper', yref: 'paper', x: 1, y: 1.12,
    sizex: 0.12, sizey: 0.13, xanchor: 'right', yanchor: 'top',
    opacity: isBSC() ? 0 : 0.7
  }];
}

export class TechnicalMetadata extends LitElement {
  static properties = { data: { type: Object } };

  static styles = [graphStyles, css`
    :host { display: block; font-family: "Roboto", sans-serif; }
    .info-table { margin-top: 12px; overflow-x: auto; }
    @media (max-width: 640px) {
      .info-table { padding-left: 0; padding-right: 0; }
      .custom-table th, .custom-table td { font-size: 12px !important; overflow-wrap: anywhere; }
    }
  `];

  render() {
    const id = this.data?._id ?? this.data?.series_type;
    const date = this.data?.dates?.modification ?? this.data?.visualization?.dates?.modification;
    const parsedDate = date == null || date === '' ? null : new Date(date);
    const invalidDate = parsedDate && !Number.isFinite(parsedDate.getTime());
    const dateLabel = invalidDate ? `Invalid date: ${date}` : parsedDate
      ? parsedDate.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
      : 'Not provided';
    return html`
      <div class="info-table">
        <table class="custom-table" aria-label="Dataset information">
          <tbody><tr><th class="first-th" scope="row">Dataset ID</th><td>${id ?? 'Not provided'}</td>
            <th scope="row">Last Update</th><td class="last-td">${invalidDate ? html`<span role="alert">${dateLabel}</span>` : dateLabel}</td>
          </tr></tbody>
        </table>
      </div>
    `;
  }
}

customElements.define('technical-metadata', TechnicalMetadata);
