# Changelog

Notable changes are recorded here. Entries for releases before 1.2.0 are not
included; see the [GitHub history](https://github.com/inab/oeb-widgets-graphs/commits/main/)
and [releases](https://github.com/inab/oeb-widgets-graphs/releases).

## 1.3.3

- Fixed the npm publishing workflow to package the built entry points and
  omit development instructions from the published README.

## 1.3.2

- Disabled scatter plot classification and the Optimal view when no optimal
  corner is defined, with an explanation and a demo example.
- Updated the transitive DOMPurify dependency to address security advisories
  and updated Vite.

## 1.3.1

- Fixed preview images in the npm package README.
- Pinned the README's CDN usage example to the npm package version.

## 1.3.0

- Updated Plotly.js and Vite dependencies.
- Expanded npm keywords and updated README badges.
- Preserve package description, keywords, repository, homepage, issue tracker
  and author metadata in the distributable package.
- Added standalone aggregated and per-metric technical bar widgets and a
  technical demo combining them with the normalized radar.
- Added participant filtering, metadata, ordering and per-chart axis controls
  to the technical views.
- Improved radar metric tooltips and participant selection, bar sizing and
  labels, and scatter legend responsiveness.
- Updated package usage examples, preview animations and synthetic demo data.

## 1.2.0

- Added per-metric scale and bounds information to normalized radar plots,
  with linear and logarithmic scales and original values on hover.
- Improved scatter plot responsiveness, classification views and participant
  selection.
- Improved box plots with sorting, visibility controls and clearer table
  values.
- Improved bar plots with negative-value support, sorting and quartile
  classification.
- Improved line plots with shared-range AUC comparisons, visibility controls
  and configurable random-classifier baselines.
- Updated the demo, examples, documentation and package build.

[1.2.0 tag](https://github.com/inab/oeb-widgets-graphs/tree/v1.2.0)
