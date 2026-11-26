import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { readFileSync } from 'node:fs';
import { prepareAggregatedBarData, groupAggregatedBarData, orderTechnicalParticipants, technicalOptimalRange, toggleTechnicalParticipant } from '../src/aggregated-bar-data.js';

const record = (label, execution_setup, measurement_source, workflow, metric_id, value) => ({
  label, execution_setup, measurement_source, workflow, run_context: `${label} workflow`, metric_id, values: [{ v: value }]
});
const dataset = records => ({
  challenge_participants: records,
  visualization: { representations: [{
    type: 'aggregated-bar-plot',
    metrics_series: [
      { metric_id: 'CPU', title: 'CPU usage', unit: '%', scale: 'linear', optimization: 'minimize', min: 0, max: 100 },
      { metric_id: 'RAM', title: 'Memory', unit: 'MB', scale: 'log', optimization: 'maximize' }
    ]
  }] }
});

test('technical participant selection can hide and restore participants but not the last one', () => {
  const selected = ['a', 'b'];
  assert.deepEqual(toggleTechnicalParticipant(selected, 'a'), ['b']);
  assert.deepEqual(selected, ['a', 'b']);
  assert.equal(toggleTechnicalParticipant(['b'], 'b'), null);
  assert.deepEqual(toggleTechnicalParticipant(['b'], 'a'), ['b', 'a']);
});

test('groups by metric and participant, normalizes independently, and preserves missing values', () => {
  const data = prepareAggregatedBarData(dataset([
    record('FastQC', 'Galaxy FR', 'Galaxy', 'QC', 'CPU', 0),
    record('Falco', 'Nextflow', 'Nextflow trace', 'QC', 'CPU', 25),
    record('FastQC', 'Galaxy FR', 'Galaxy', 'QC', 'RAM', 10),
    record('Falco', 'Nextflow', 'Nextflow trace', 'QC', 'RAM', 1000),
    record('FastQC', 'Galaxy FR', 'Other source', 'QC', 'CPU', 100)
  ]));
  const [cpu, ram] = groupAggregatedBarData(data);
  assert.equal(data.participants.length, 3);
  assert.deepEqual(cpu.measurements.map(item => item?.score ?? null), [1, 0.75, 0]);
  assert.deepEqual(ram.measurements.map(item => item?.score ?? null), [0, 1, null]);
  assert.deepEqual(ram.range, { min: 10, max: 1000 });
  assert.equal(cpu.measurements[0].record.values[0].v, 0);
  assert.equal(cpu.measurements[0].record.run_context, 'FastQC workflow');
});

test('clamps fixed bounds and handles equal observed logarithmic bounds', () => {
  const input = dataset([
    record('FastQC', 'Galaxy', 'Galaxy', 'QC', 'CPU', 150),
    record('FastQC', 'Galaxy', 'Galaxy', 'QC', 'RAM', 100)
  ]);
  const [cpu, ram] = groupAggregatedBarData(prepareAggregatedBarData(input));
  assert.equal(cpu.measurements[0].score, 0);
  assert.equal(ram.measurements[0].score, 0.5);
});

test('accepts the public representation and prefers it over the legacy representation', () => {
  const input = dataset([record('FastQC', 'Galaxy', 'Galaxy', 'QC', 'CPU', 20)]);
  const legacy = input.visualization.representations[0];
  const current = {
    type: 'technical-raw-plot',
    metrics_series: [{ ...legacy.metrics_series[0], title: 'Current metric' }]
  };
  input.visualization.representations.push(current);
  assert.equal(prepareAggregatedBarData(input).metrics[0].title, 'Current metric');
  input.visualization.representations.pop();
  assert.equal(prepareAggregatedBarData(input).metrics[0].title, 'CPU usage');
  input.visualization.representations = [current];
  assert.equal(prepareAggregatedBarData(input).metrics[0].title, 'Current metric');
});

test('zoom ranges fit visible raw measurements and retain the original view for flat or empty data', () => {
  assert.deepEqual(technicalOptimalRange([10, 20]), [8, 20.8]);
  assert.deepEqual(technicalOptimalRange([-20, -10]), [-22, -9.2]);
  assert.deepEqual(technicalOptimalRange([-1, 1]), [-1.4, 1.16]);
  assert.equal(technicalOptimalRange([5]), null);
  assert.equal(technicalOptimalRange([5, 5]), null);
  assert.equal(technicalOptimalRange([]), null);
  assert.equal(technicalOptimalRange([-1.79e308, -1.7e308]), null);
});

test('orders each metric best first without losing ties, missing values or original order', () => {
  const data = prepareAggregatedBarData(dataset([
    record('A', 'Galaxy', 'Galaxy', 'QC', 'CPU', 25),
    record('B', 'Galaxy', 'Galaxy', 'QC', 'CPU', 0),
    record('C', 'Galaxy', 'Galaxy', 'QC', 'CPU', 25),
    record('D', 'Galaxy', 'Galaxy', 'QC', 'RAM', 50),
    record('A', 'Galaxy', 'Galaxy', 'QC', 'RAM', 10),
    record('B', 'Galaxy', 'Galaxy', 'QC', 'RAM', 100)
  ]));
  const participants = data.participants.map((participant, index) => ({ participant, index }));
  const [cpu, ram] = groupAggregatedBarData(data);
  const names = items => items.map(item => item.participant.label);
  assert.deepEqual(names(orderTechnicalParticipants(participants, cpu, true)), ['B', 'A', 'C', 'D']);
  assert.deepEqual(names(orderTechnicalParticipants(participants, ram, true)), ['B', 'D', 'A', 'C']);
  assert.deepEqual(names(orderTechnicalParticipants(participants, cpu, false)), ['A', 'B', 'C', 'D']);
  assert.deepEqual(names(orderTechnicalParticipants(participants.filter(item => item.index !== 1), cpu, true)), ['A', 'C', 'D']);
});

test('rejects invalid and ambiguous measurements and normalization definitions', () => {
  const first = record('FastQC', 'Galaxy FR', 'Galaxy', 'QC', 'CPU', 4);
  assert.match(prepareAggregatedBarData(dataset([first, { ...first, run_context: 'another run' }])).error, /Repeated runs/);
  assert.match(prepareAggregatedBarData(dataset([first, record('Falco', 'Galaxy', 'Galaxy', 'Other', 'CPU', 5)])).error, /one workflow/);
  assert.match(prepareAggregatedBarData(dataset([{ ...first, values: [{ v: NaN }] }])).error, /finite/);
  assert.match(prepareAggregatedBarData(dataset([{ ...first, values: [{ v: 1 }, { v: 2 }] }])).error, /exactly one/);
  assert.match(prepareAggregatedBarData(dataset([{ ...first, values: [{ v: 1, e: 0.5 }] }])).error, /Uncertainty/);
  assert.match(prepareAggregatedBarData(dataset([{ ...first, metric_id: 'unknown' }])).error, /declared metric/);
  assert.match(prepareAggregatedBarData(dataset([{ ...first, measurement_source: '' }])).error, /measurement source/);
  assert.match(prepareAggregatedBarData(dataset([record('Falco', 'Galaxy', 'Galaxy', 'QC', 'RAM', 0)])).error, /positive values/);
  const invalid = dataset([first]);
  invalid.visualization.representations[0].metrics_series[0].scale = 'invalid';
  assert.match(prepareAggregatedBarData(invalid).error, /linear or log/);
  invalid.visualization.representations[0].metrics_series[0].scale = 'linear';
  invalid.visualization.representations[0].metrics_series[0].min = 101;
  assert.match(prepareAggregatedBarData(invalid).error, /valid optional bounds/);
});

test('synthetic demo has setup-and-tool participants and radar metrics', () => {
  const example = JSON.parse(readFileSync(new URL('../src/demo/files/AGGREGATED_BARPLOT.json', import.meta.url), 'utf8'));
  const radar = JSON.parse(readFileSync(new URL('../src/demo/files/RADARPLOT_TECHNICAL.json', import.meta.url), 'utf8'));
  const data = prepareAggregatedBarData(example);
  assert.equal(data.error, undefined);
  assert.equal(data.participants.length, 4);
  assert.deepEqual(data.metrics.map(metric => metric.metric_id),
    radar.visualization.representations[0].metrics_series.map(metric => metric.metric_id));
  assert.ok(groupAggregatedBarData(data).every(group =>
    group.measurements.every(item => item && Number.isFinite(item.score) && item.score >= 0 && item.score <= 1)));
});
