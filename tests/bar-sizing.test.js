import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { groupedBarWidth, limitedBarWidth } from '../src/bar-sizing.js';

test('bars stay bounded as the chart or category count changes', () => {
  assert.equal(limitedBarWidth(1300, 100), 0.1);
  assert.equal(limitedBarWidth(700, 100), 0.2);
  assert.equal(limitedBarWidth(300, 100), 0.6);
  assert.equal(limitedBarWidth(200, 100), 0.8);
  assert.equal(limitedBarWidth(1300, 100, 2), 0.2);
  assert.equal(limitedBarWidth(1300, 100, 4), 0.4);
});

test('grouped bars remain bounded without overlapping and restore default sizing', () => {
  assert.equal(groupedBarWidth(1800, 6, 1), 0.4);
  assert.equal(groupedBarWidth(1800, 6, 2), 0.4);
  assert.equal(groupedBarWidth(600, 6, 2), 0.4);
  assert.equal(groupedBarWidth(1800, 1, 1), 120 / 1800);
  assert.equal(groupedBarWidth(1800, 6, 3), null);
  assert.equal(groupedBarWidth(1800, 6, 0), null);
});
