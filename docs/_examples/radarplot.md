---
layout: example
title: Radar plot
widget_type: radar-plot
samples:
  - label: Standard
    file: RADARPLOT.json
    description: Raw values for metrics on similar scales.
---

Compare multiple metrics for each participant. Click a participant in the
legend to show or hide it.
At least one participant must remain visible. Hover or focus a metric label
to see all participants' original values, including hidden participants.

The standard example displays raw values without normalization, so metrics
should have similar scales. Metrics marked for minimization are plotted with
their values negated. For metrics with different units or scales, see the
[technical radar plot]({{ '/_examples/technical-radarplot.html' | relative_url }}).