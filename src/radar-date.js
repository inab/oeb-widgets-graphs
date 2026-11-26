export function radarDate(data) {
  const dates = [data?.visualization?.dates?.modification, data?.dates?.modification];
  return dates.find(date => date != null && date !== '') ?? null;
}

export function formatRadarDate(value) {
  if (value == null || value === '') return { label: 'Not provided', invalid: false };
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return { label: `Invalid date: ${String(value)}`, invalid: true };
  return {
    label: date.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }),
    invalid: false,
  };
}
