import { css } from 'lit';

export function canToggleRadarParticipant(traces, index) {
  const visible = trace => trace.visible !== false && trace.visible !== 'legendonly';
  return !visible(traces[index]) || traces.filter(visible).length > 1;
}

export const radarMetricTooltipStyles = css`
  .radar-metric-tooltip {
    position: fixed; z-index: 10000; max-width: min(420px, 90vw);
    max-height: 50vh; overflow: auto; padding: 8px 10px;
    background: white; border: 1px solid #777; border-radius: 4px;
    box-shadow: 0 2px 6px #0003; color: #222; font: 13px sans-serif;
    pointer-events: auto;
  }
  .radar-metric-tooltip[hidden] { display: none; }
  .radar-metric-tooltip ul { margin: 6px 0 0; padding-left: 18px; }
`;

export function showParticipantLimitTooltip(tooltip, anchor, message = 'At least one participant must remain visible.') {
  clearTimeout(tooltip.hideTimer);
  if (tooltip.anchor) {
    if (tooltip.previousDescription) tooltip.anchor.setAttribute('aria-describedby', tooltip.previousDescription);
    else tooltip.anchor.removeAttribute('aria-describedby');
  }
  tooltip.anchor = anchor;
  tooltip.previousDescription = anchor.getAttribute('aria-describedby');
  tooltip.textContent = message;
  tooltip.hidden = false;
  anchor.setAttribute('aria-describedby', [tooltip.previousDescription, tooltip.id].filter(Boolean).join(' '));
  const rect = anchor.getBoundingClientRect();
  const tooltipRect = tooltip.getBoundingClientRect();
  tooltip.style.left = `${Math.max(4, Math.min(rect.left, window.innerWidth - tooltipRect.width - 4))}px`;
  tooltip.style.top = `${Math.max(4, Math.min(rect.bottom + 5, window.innerHeight - tooltipRect.height - 4))}px`;
  tooltip.hideTimer = setTimeout(() => hideParticipantLimitTooltip(tooltip), 3000);
}

export function hideParticipantLimitTooltip(tooltip) {
  clearTimeout(tooltip.hideTimer);
  tooltip.hidden = true;
  if (tooltip.anchor) {
    if (tooltip.previousDescription) tooltip.anchor.setAttribute('aria-describedby', tooltip.previousDescription);
    else tooltip.anchor.removeAttribute('aria-describedby');
  }
  tooltip.anchor = null;
  tooltip.previousDescription = null;
}

export function attachRadarMetricTooltips(chart, tooltip, getMetric) {
  tooltip.hidden = true;
  const categories = chart._fullLayout?.polar?.angularaxis?._categories ?? [];
  let hideTimer;
  let activeText;
  chart.querySelectorAll('g.angularaxistick').forEach(tick => {
    const text = tick.querySelector('text');
    const metric = getMetric(categories[tick.__data__?.x]);
    if (!text || !metric) return;
    text.style.pointerEvents = 'all';
    text.style.cursor = 'help';
    text.setAttribute('tabindex', '0');
    text.setAttribute('aria-label', `${metric.title}. Focus or hover to see participant values.`);
    const show = () => {
      clearTimeout(hideTimer);
      if (activeText && activeText !== text) activeText.removeAttribute('aria-describedby');
      activeText = text;
      tooltip.replaceChildren();
      const heading = document.createElement('strong');
      heading.textContent = metric.title;
      const list = document.createElement('ul');
      metric.values.forEach(value => {
        const item = document.createElement('li');
        item.textContent = value;
        list.append(item);
      });
      tooltip.append(heading, list);
      tooltip.hidden = false;
      const rect = text.getBoundingClientRect();
      const tooltipRect = tooltip.getBoundingClientRect();
      tooltip.style.left = `${Math.max(4, Math.min(rect.left, window.innerWidth - tooltipRect.width - 4))}px`;
      tooltip.style.top = `${Math.max(4, Math.min(rect.bottom + 5, window.innerHeight - tooltipRect.height - 4))}px`;
      text.setAttribute('aria-describedby', tooltip.id);
      tooltip.onpointerenter = () => clearTimeout(hideTimer);
      tooltip.onpointerleave = () => { if (!text.matches(':focus')) hide(); };
    };
    const hide = () => {
      if (activeText !== text) return;
      tooltip.hidden = true;
      text.removeAttribute('aria-describedby');
      activeText = null;
    };
    text.onpointerenter = show;
    text.onpointerleave = () => {
      if (!text.matches(':focus')) hideTimer = setTimeout(hide, 150);
    };
    text.onfocus = show;
    text.onblur = () => { if (!tooltip.matches(':hover')) hide(); };
  });
}
