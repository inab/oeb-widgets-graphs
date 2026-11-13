export function prepareAggregatedBarData(data) {
  const records = data?.challenge_participants;
  const representations = data?.visualization?.representations;
  const representation = Array.isArray(representations)
    ? representations.find(item => item?.type === 'aggregated-bar-plot')
    : undefined;
  const metrics = representation?.metrics_series;
  if (!Array.isArray(records) || !records.length || !Array.isArray(metrics) || !metrics.length) {
    return { error: 'Provide participant measurements and metric definitions for the aggregated bar plot.' };
  }

  const metricIds = new Set();
  for (const metric of metrics) {
    if (!metric || typeof metric.metric_id !== 'string' || !metric.metric_id.trim() ||
        typeof metric.title !== 'string' || !metric.title.trim() ||
        (metric.unit !== undefined && typeof metric.unit !== 'string') ||
        (metric.description !== undefined && typeof metric.description !== 'string') ||
        metricIds.has(metric.metric_id)) {
      return { error: 'Each metric needs a unique metric_id, a title, and optional text unit and description.' };
    }
    metricIds.add(metric.metric_id);
  }

  const tools = new Set();
  const setups = new Map();
  const workflows = new Set();
  const keys = new Set();
  for (const record of records) {
    if (!record || [record.label, record.execution_setup, record.measurement_source, record.run_context, record.workflow, record.metric_id]
      .some(value => typeof value !== 'string' || !value.trim()) ||
      !metricIds.has(record.metric_id) || !Array.isArray(record.values) ||
      record.values.length !== 1 || !Number.isFinite(record.values[0]?.v)) {
      return { error: 'Each measurement needs a tool label, execution setup, measurement source, run context, workflow, declared metric, and exactly one finite value.' };
    }
    if (record.values[0].e !== undefined && record.values[0].e !== 0) {
      return { error: 'Uncertainty values are not supported yet; provide a single value without an error or with error 0.' };
    }
    const setupKey = JSON.stringify([record.execution_setup, record.measurement_source]);
    const key = JSON.stringify([record.label, record.execution_setup, record.measurement_source, record.metric_id]);
    if (keys.has(key)) {
      return { error: 'Repeated runs or workflow variants for the same tool, setup, source and metric are not supported in one dataset.' };
    }
    keys.add(key);
    tools.add(record.label);
    setups.set(setupKey, { setup: record.execution_setup, source: record.measurement_source });
    workflows.add(record.workflow);
  }
  if (workflows.size > 1) {
    return { error: 'Provide measurements for one workflow per dataset; multiple workflows cannot be compared in this view.' };
  }
  return {
    records, metrics,
    tools: [...tools], setups: [...setups.values()]
  };
}

export function groupAggregatedBarData(data, metricId) {
  const selected = data.records.filter(record => record.metric_id === metricId);
  const values = new Map(selected.map(record =>
    [JSON.stringify([record.label, record.execution_setup, record.measurement_source]), record]));
  return {
    count: selected.length,
    groups: data.setups.map(({ setup, source }) => ({
      setup, source,
      measurements: data.tools.map(tool =>
        values.get(JSON.stringify([tool, setup, source])) ?? null)
    }))
  };
}
