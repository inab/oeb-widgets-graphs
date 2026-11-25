const COLORS = ['#0b579f', '#e57200', '#009e73', '#cc79a7', '#7b4ab5', '#a65e2e', '#68737d'];

export function participantColor(index) {
  return COLORS[index] ?? `hsl(${Math.round(index * 137.508) % 360}, 65%, 40%)`;
}

export function participantLabel(participant) {
  return `${participant.setup} + ${participant.label} (${participant.source})`;
}

export function toggleTechnicalParticipant(selectedKeys, key) {
  if (!selectedKeys.includes(key)) return [...selectedKeys, key];
  if (selectedKeys.length === 1) return null;
  return selectedKeys.filter(selected => selected !== key);
}

export function technicalOptimalRange(values) {
  if (!values.length) return null;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min;
  if (!Number.isFinite(span) || span === 0) return null;
  const range = [
    min >= 0 ? Math.max(0, min - span * 0.2) : min - span * 0.2,
    max <= 0 ? Math.min(0, max + span * 0.08) : max + span * 0.08
  ];
  return range.every(Number.isFinite) ? range : null;
}

export function orderTechnicalParticipants(participants, group, bestFirst) {
  if (!bestFirst) return participants;
  return [...participants].sort((a, b) => {
    const first = group.measurements[a.index]?.record.values[0].v;
    const second = group.measurements[b.index]?.record.values[0].v;
    if (first === undefined) return second === undefined ? 0 : 1;
    if (second === undefined) return -1;
    if (first === second) return 0;
    const ascending = group.metric.optimization === 'minimize';
    return (first < second) === ascending ? -1 : 1;
  });
}

export function prepareAggregatedBarData(data) {
  const records = data?.challenge_participants;
  const representations = data?.visualization?.representations;
  const representation = Array.isArray(representations)
    ? representations.find(item => item?.type === 'technical-raw-plot') ??
      representations.find(item => item?.type === 'aggregated-bar-plot')
    : undefined;
  const metrics = representation?.metrics_series;
  if (!Array.isArray(records) || !records.length || !Array.isArray(metrics) || !metrics.length) {
    return { error: 'Provide participant measurements and metric definitions for the technical plot.' };
  }

  const metricSpecs = new Map();
  for (const metric of metrics) {
    if (!metric || typeof metric.metric_id !== 'string' || !metric.metric_id.trim() ||
        typeof metric.title !== 'string' || !metric.title.trim() ||
        (metric.unit !== undefined && typeof metric.unit !== 'string') ||
        (metric.description !== undefined && typeof metric.description !== 'string') ||
        !['linear', 'log'].includes(metric.scale) ||
        !['minimize', 'maximize'].includes(metric.optimization) ||
        (metric.min !== undefined && !Number.isFinite(metric.min)) ||
        (metric.max !== undefined && !Number.isFinite(metric.max)) ||
        (metric.min !== undefined && metric.max !== undefined && metric.min >= metric.max) ||
        (metric.scale === 'log' && ((metric.min !== undefined && metric.min <= 0) ||
                                    (metric.max !== undefined && metric.max <= 0))) ||
        metricSpecs.has(metric.metric_id)) {
      return { error: 'Each metric needs a unique metric_id, title, linear or log scale, optimization, and valid optional bounds, unit and description.' };
    }
    metricSpecs.set(metric.metric_id, metric);
  }

  const participants = new Map();
  const workflows = new Set();
  const keys = new Set();
  const valuesByMetric = new Map(metrics.map(metric => [metric.metric_id, []]));
  for (const record of records) {
    if (!record || [record.label, record.execution_setup, record.measurement_source, record.run_context, record.workflow, record.metric_id]
      .some(value => typeof value !== 'string' || !value.trim()) ||
      !metricSpecs.has(record.metric_id) || !Array.isArray(record.values) ||
      record.values.length !== 1 || !Number.isFinite(record.values[0]?.v)) {
      return { error: 'Each measurement needs a tool label, execution setup, measurement source, run context, workflow, declared metric, and exactly one finite value.' };
    }
    if (record.values[0].e !== undefined && record.values[0].e !== 0) {
      return { error: 'Uncertainty values are not supported yet; provide a single value without an error or with error 0.' };
    }
    if (metricSpecs.get(record.metric_id).scale === 'log' && record.values[0].v <= 0) {
      return { error: `Log-scale metric ${record.metric_id} requires positive values.` };
    }
    const participantKey = JSON.stringify([record.label, record.execution_setup, record.measurement_source]);
    const key = JSON.stringify([participantKey, record.metric_id]);
    if (keys.has(key)) {
      return { error: 'Repeated runs or workflow variants for the same tool, setup, source and metric are not supported in one dataset.' };
    }
    keys.add(key);
    participants.set(participantKey, {
      key: participantKey, label: record.label, setup: record.execution_setup, source: record.measurement_source
    });
    workflows.add(record.workflow);
    valuesByMetric.get(record.metric_id).push(record.values[0].v);
  }
  if (workflows.size > 1) {
    return { error: 'Provide measurements for one workflow per dataset; multiple workflows cannot be compared in this view.' };
  }

  const bounds = new Map();
  for (const metric of metrics) {
    const values = valuesByMetric.get(metric.metric_id);
    if (!values.length) continue;
    const observedMin = Math.min(...values);
    const observedMax = Math.max(...values);
    const min = metric.min ?? (metric.scale === 'log' ? 10 ** Math.floor(Math.log10(observedMin)) : Math.min(0, observedMin));
    const max = metric.max ?? (metric.scale === 'log' ? 10 ** Math.ceil(Math.log10(observedMax)) : observedMax);
    if (!Number.isFinite(min) || !Number.isFinite(max) || min > max || (metric.scale === 'log' && min <= 0)) {
      return { error: `Invalid normalization bounds for metric ${metric.metric_id}.` };
    }
    bounds.set(metric.metric_id, { min, max });
  }
  return { records, metrics, participants: [...participants.values()], bounds };
}

export function groupAggregatedBarData(data) {
  const values = new Map(data.records.map(record => [
    JSON.stringify([JSON.stringify([record.label, record.execution_setup, record.measurement_source]), record.metric_id]), record
  ]));
  return data.metrics.map(metric => {
    const range = data.bounds.get(metric.metric_id);
    const transform = metric.scale === 'log' ? Math.log10 : value => value;
    return {
      metric, range,
      measurements: data.participants.map(participant => {
        const record = values.get(JSON.stringify([participant.key, metric.metric_id]));
        if (!record) return null;
        const value = record.values[0].v;
        const span = transform(range.max) - transform(range.min);
        const ratio = span > 0 ? Math.min(1, Math.max(0, (transform(Math.max(value, range.min)) - transform(range.min)) / span)) : 0.5;
        return { record, score: metric.optimization === 'minimize' ? 1 - ratio : ratio };
      })
    };
  });
}
