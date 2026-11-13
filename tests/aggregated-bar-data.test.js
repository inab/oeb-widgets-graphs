import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { readFileSync } from 'node:fs';
import { prepareAggregatedBarData, groupAggregatedBarData } from '../src/aggregated-bar-data.js';

const record = (label, execution_setup, measurement_source, workflow, metric_id, value) => ({
  label, execution_setup, measurement_source, workflow, run_context: `${label} workflow`, metric_id, values: [{ v: value }]
});
const dataset = records => ({
  challenge_participants: records,
  visualization: { representations: [{
    type: 'aggregated-bar-plot',
    metrics_series: [{ metric_id: 'CPU', title: 'CPU usage', unit: '%' }]
  }] }
});

test('groups only matching measurements and preserves zeros and missing combinations', () => {
  const input = dataset([
    record('FastQC', 'Galaxy FR', 'Galaxy', 'QC', 'CPU', 0),
    record('Falco', 'Nextflow + Conda', 'Nextflow trace', 'QC', 'CPU', 25),
    record('FastQC', 'Nextflow + Conda', 'Treecript', 'QC', 'CPU', 10),
    record('Falco', 'Galaxy FR', 'Galaxy', 'QC', 'RAM', 50),
  ]);
  input.visualization.representations[0].metrics_series.push({ metric_id: 'RAM', title: 'Memory', unit: 'MB' });
  const data = prepareAggregatedBarData(input);
  const grouped = groupAggregatedBarData(data, 'CPU');
  assert.equal(grouped.count, 3);
  assert.deepEqual(grouped.groups.map(group => [group.setup, group.source,
    group.measurements.map(measurement => measurement?.values[0].v ?? null)]), [
    ['Galaxy FR', 'Galaxy', [0, null]],
    ['Nextflow + Conda', 'Nextflow trace', [null, 25]],
    ['Nextflow + Conda', 'Treecript', [10, null]],
  ]);
  assert.equal(grouped.groups[2].measurements[0].run_context, 'FastQC workflow');
  assert.equal(groupAggregatedBarData(data, 'unknown').count, 0);
});

test('rejects measurements from multiple workflows rather than mixing them', () => {
  const data = dataset([
    record('FastQC', 'Galaxy FR', 'Galaxy', 'Short reads', 'CPU', 4),
    record('Falco', 'Nextflow + Conda', 'Nextflow trace', 'Long reads', 'CPU', 5),
  ]);
  assert.match(prepareAggregatedBarData(data).error, /one workflow per dataset/);
});

test('rejects duplicate, invalid, and ambiguous measurements', () => {
  const first = record('FastQC', 'Galaxy FR', 'Galaxy', 'QC', 'CPU', 4);
  assert.match(prepareAggregatedBarData(dataset([first, { ...first, run_context: 'another run' }])).error, /Repeated runs/);
  assert.match(prepareAggregatedBarData(dataset([record('FastQC', 'Galaxy FR', 'Galaxy', 'QC', 'CPU', NaN)])).error, /finite/);
  assert.match(prepareAggregatedBarData(dataset([{ ...first, values: [{ v: 1 }, { v: 2 }] }])).error, /exactly one/);
  assert.match(prepareAggregatedBarData(dataset([{ ...first, values: [{ v: 1, e: 0.5 }] }])).error, /Uncertainty/);
  assert.match(prepareAggregatedBarData(dataset([{ ...first, metric_id: 'unknown' }])).error, /declared metric/);
  assert.match(prepareAggregatedBarData(dataset([{ ...first, measurement_source: '' }])).error, /measurement source/);
  const duplicateMetric = dataset([first]);
  duplicateMetric.visualization.representations[0].metrics_series.push({ metric_id: 'CPU', title: 'Duplicate' });
  assert.match(prepareAggregatedBarData(duplicateMetric).error, /unique metric_id/);
});

test('demo keeps source-specific timings separate and includes missing Galaxy FR memory', () => {
  const example = JSON.parse(readFileSync(new URL('../src/demo/files/AGGREGATED_BARPLOT.json', import.meta.url), 'utf8'));
  const data = prepareAggregatedBarData(example);
  assert.equal(data.error, undefined);
  const realtime = groupAggregatedBarData(data, 'NEXTFLOW_REALTIME');
  assert.equal(realtime.groups.find(group => group.setup === 'Galaxy FR').measurements[0], null);
  assert.equal(realtime.groups.find(group => group.source === 'Nextflow trace' && group.setup === 'Nextflow + Conda').measurements[0].values[0].v, 9);
  const memory = groupAggregatedBarData(data, 'GALAXY_MAX_MEMORY');
  assert.equal(memory.groups.find(group => group.setup === 'Galaxy FR').measurements[0], null);
  assert.equal(memory.groups.find(group => group.setup === 'Galaxy EU').measurements[0].values[0].v, 350);
});
