export function limitedBarWidth(chartWidth, horizontalMargins, categories = 1) {
  return Math.min(0.8, 120 * categories / Math.max(1, chartWidth - horizontalMargins));
}

export function groupedBarWidth(axisWidth, categorySpan, visibleCount) {
  if (visibleCount < 1 || visibleCount > 2) return null;
  return Math.min(0.8 / visibleCount, limitedBarWidth(axisWidth, 0, categorySpan));
}
