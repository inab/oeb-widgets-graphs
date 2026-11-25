import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const source = (await readFile(new URL('../src/scatter-plot.js', import.meta.url), 'utf8'))
  .replace(/^import .*$/gm, '')
  .replace('export class ScatterPlot', 'class ScatterPlot');

test('resizing updates the wrapped axis title and legend layout together', () => {
  let ScatterPlot;
  const updates = [];
  vm.runInNewContext(source, {
    LitElement: class {},
    Plotly: { relayout: (_plot, update) => updates.push(update) },
    document: {
      createElement: () => ({
        getContext: () => ({ measureText: text => ({ width: text.length * 10 }) })
      })
    },
    window: { customElements: { define(_name, component) { ScatterPlot = component; } } },
  });
  const plot = Object.create(ScatterPlot.prototype);
  plot.graphDiv = { clientWidth: 300, _fullLayout: {} };
  plot.visualizationData = { x_axis: 'A long metric title for the horizontal axis' };
  plot.layout = {};

  plot.resizeChart();
  assert.match(updates[0]['xaxis.title.text'], /<br>/);
  assert.equal(updates[0].legend.yref, 'container');

  plot.graphDiv.clientWidth = 1000;
  plot.resizeChart();
  assert.doesNotMatch(updates[1]['xaxis.title.text'], /<br>/);
  assert.equal(updates[1].legend.yref, 'paper');
  assert.equal(plot.layout.legend.yref, 'paper');
});
