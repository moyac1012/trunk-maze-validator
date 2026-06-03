import assert from 'node:assert/strict';
import { MazeGraph } from '../src/graph.js';
import { analyzeGraph } from '../src/algorithms.js';
import { sampleLineMaze, sampleSquareMaze } from '../src/samples.js';

function load(data) {
  return MazeGraph.fromSerializable(data);
}

{
  const result = analyzeGraph(load(sampleLineMaze), { limit: 1000 });
  assert.equal(result.hamiltonian.count, 1);
  assert.equal(result.euler.count, 1);
}

{
  const result = analyzeGraph(load(sampleSquareMaze), { limit: 1000 });
  assert.equal(result.hamiltonian.count, 4);
  assert.equal(result.euler.count, 1);
}

{
  const result = analyzeGraph(load(sampleSquareMaze), {
    startId: 'n1',
    endId: 'n4',
    limit: 1000,
  });
  assert.equal(result.hamiltonian.count, 1);
}


{
  const graph = new MazeGraph(2, 2);
  const node = graph.addNode(0, 0);
  graph.renameNode(node.id, '');
  assert.equal(graph.getNode(node.id).label, '');

  const reloaded = MazeGraph.fromSerializable(graph.toSerializable());
  assert.equal(reloaded.getNode(node.id).label, '');
}

console.log('All algorithm tests passed.');
