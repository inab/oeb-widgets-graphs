import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { formatRadarDate, radarDate } from '../src/radar-date.js';

test('radar date prefers a provided visualization date and falls back to the dataset date', () => {
  const data = { dates: { modification: '2024-01-01T12:00:00Z' }, visualization: { dates: { modification: '2024-02-01T12:00:00Z' } } };
  assert.equal(radarDate(data), '2024-02-01T12:00:00Z');
  data.visualization.dates.modification = '';
  assert.equal(radarDate(data), '2024-01-01T12:00:00Z');
  assert.equal(radarDate({}), null);
});

test('radar dates distinguish valid, missing and malformed inputs', () => {
  const valid = formatRadarDate('2024-01-01T12:00:00Z');
  assert.match(valid.label, /^January [12], 2024$/);
  assert.equal(valid.invalid, false);
  assert.deepEqual(formatRadarDate(null), { label: 'Not provided', invalid: false });
  assert.deepEqual(formatRadarDate('not-a-date'), { label: 'Invalid date: not-a-date', invalid: true });
});
