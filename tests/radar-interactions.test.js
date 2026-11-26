import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { canToggleRadarParticipant, hideParticipantLimitTooltip, showParticipantLimitTooltip } from '../src/radar-interactions.js';

test('radar legend allows restoring hidden traces but cannot hide the last visible participant', () => {
  const traces = [{ visible: 'legendonly' }, {}, { visible: false }];
  assert.equal(canToggleRadarParticipant(traces, 1), false);
  assert.equal(canToggleRadarParticipant(traces, 0), true);
  assert.equal(canToggleRadarParticipant(traces, 2), true);
  traces[0].visible = true;
  assert.equal(canToggleRadarParticipant(traces, 1), true);
});

test('participant-limit feedback is positioned near the target and restores its description', () => {
  const previousWindow = globalThis.window;
  globalThis.window = { innerWidth: 200, innerHeight: 100 };
  const attributes = new Map([['aria-describedby', 'existing']]);
  const anchor = {
    getAttribute: name => attributes.get(name) ?? null,
    setAttribute: (name, value) => attributes.set(name, value),
    removeAttribute: name => attributes.delete(name),
    getBoundingClientRect: () => ({ left: 180, bottom: 90 })
  };
  const tooltip = {
    id: 'limit', hidden: true, style: {},
    getBoundingClientRect: () => ({ width: 80, height: 30 })
  };
  try {
    showParticipantLimitTooltip(tooltip, anchor, 'Keep four participants visible.');
    assert.equal(tooltip.hidden, false);
    assert.equal(tooltip.textContent, 'Keep four participants visible.');
    assert.equal(attributes.get('aria-describedby'), 'existing limit');
    assert.equal(tooltip.style.left, '116px');
    assert.equal(tooltip.style.top, '66px');
    hideParticipantLimitTooltip(tooltip);
    assert.equal(tooltip.hidden, true);
    assert.equal(attributes.get('aria-describedby'), 'existing');
  } finally {
    hideParticipantLimitTooltip(tooltip);
    if (previousWindow === undefined) delete globalThis.window;
    else globalThis.window = previousWindow;
  }
});
