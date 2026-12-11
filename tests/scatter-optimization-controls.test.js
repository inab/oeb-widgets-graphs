import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const source = (await readFile(new URL('../src/scatter-plot.js', import.meta.url), 'utf8'))
  .replace(/^import .*$/gm, '')
  .replace('export class ScatterPlot', 'class ScatterPlot');

function loadScatterPlot(redraws) {
  let ScatterPlot;
  vm.runInNewContext(source, {
    LitElement: class {},
    Plotly: { redraw: () => redraws.push('redraw') },
    document: {
      createElement: () => ({
        getContext: () => ({ measureText: text => ({ width: text.length * 10 }) })
      })
    },
    window: { customElements: { define(_name, component) { ScatterPlot = component; } } },
  });
  return ScatterPlot;
}

test('scatter classification and optimal view do nothing without an optimal corner', () => {
  const redraws = [];
  const ScatterPlot = loadScatterPlot(redraws);
  const plot = Object.create(ScatterPlot.prototype);
  plot.optimalview = null;
  plot.dataPoints = [[1, 2], [3, 4], [5, 6], [7, 8]];
  plot.isOptimal = false;
  plot.optimal = 'no';

  plot.setClassificationView('toggleQuartilesVisibility');
  plot.setClassificationView('toggleDiagonalQuartile');
  plot.setClassificationView('toggleKmeansVisibility');
  plot.toggleView();

  assert.deepEqual(redraws, []);
  assert.equal(plot.isOptimal, false);
  assert.equal(plot.optimal, 'no');
});
