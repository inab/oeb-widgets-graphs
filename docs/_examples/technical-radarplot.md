---
layout: example
title: Technical radar plot
widget_type: radar-plot
technical_plot: true
samples:
  - label: Synthetic technical metrics
    file: RADARPLOT_TECHNICAL.json
    description: Synthetic technical metrics with per-axis normalization.
---

Each metric uses its own raw range and linear or logarithmic scale. The widget
maps each range independently onto a shared 0–1 radial axis: the outer edge is
preferred, so minimized metrics are inverted. Hover or focus a metric label
to see all participants' original values, including hidden participants.
Click the legend to filter participants; at least one must remain visible.
Positions on different axes do not make different units directly comparable.

The synthetic sample uses these ranges:

| Metric | Scale | Raw range | Preferred direction |
| --- | --- | --- | --- |
| Peak RAM usage | Logarithmic | 10–100,000 MB | Lower |
| Mean CPU usage | Linear | 0–800% | Lower |
| Wall-clock runtime | Logarithmic | 10–10,000 s | Lower |
| Disk I/O | Logarithmic | 100–100,000 MB | Lower |
| Accuracy | Linear | 0–1 | Higher |
| Throughput | Logarithmic | 1,000–1,000,000 reads/s | Higher |

CPU and accuracy specify their bounds in the sample JSON. The other ranges
are derived from the sample values and rounded outward to powers of ten.
Verify measurement definitions and units before comparing real data.
