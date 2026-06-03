const MAX_HAMILTONIAN_NODES = 22;
const MAX_EULER_EDGES = 26;
const DEFAULT_SAMPLE_LIMIT = 5;

export function analyzeGraph(graph, options = {}) {
  const limit = normalizeLimit(options.limit);
  const startId = normalizeOptionalNodeId(options.startId);
  const endId = normalizeOptionalNodeId(options.endId);

  const indexed = buildIndexedGraph(graph);
  const graphInfo = getGraphInfo(indexed);

  return {
    graphInfo,
    hamiltonian: countHamiltonianPaths(indexed, { startId, endId, limit }),
    euler: countEulerTrails(indexed, { startId, endId, limit }),
  };
}

function buildIndexedGraph(graph) {
  const nodes = graph.getNodesSorted();
  const idToIndex = new Map(nodes.map((node, index) => [node.id, index]));
  const adjacency = Array.from({ length: nodes.length }, () => []);
  const edges = [];

  for (const { a, b } of graph.getEdgesSorted()) {
    const from = idToIndex.get(a);
    const to = idToIndex.get(b);
    if (from === undefined || to === undefined) {
      continue;
    }

    const edgeIndex = edges.length;
    edges.push({ from, to, key: `${a}--${b}` });
    adjacency[from].push({ to, edgeIndex });
    adjacency[to].push({ to: from, edgeIndex });
  }

  return { nodes, idToIndex, adjacency, edges };
}

function getGraphInfo(indexed) {
  const degrees = indexed.adjacency.map((neighbors) => neighbors.length);
  const oddDegreeNodeIndexes = degrees
    .map((degree, index) => ({ degree, index }))
    .filter(({ degree }) => degree % 2 === 1)
    .map(({ index }) => index);

  const connectedAllNodes = isConnectedConsideringAllNodes(indexed);
  const connectedEdgeComponent = isConnectedConsideringOnlyEdges(indexed);

  return {
    nodeCount: indexed.nodes.length,
    edgeCount: indexed.edges.length,
    degrees,
    oddDegreeNodeIndexes,
    connectedAllNodes,
    connectedEdgeComponent,
  };
}

function countHamiltonianPaths(indexed, { startId, endId, limit }) {
  const nodeCount = indexed.nodes.length;

  if (nodeCount === 0) {
    return makeCountResult({
      count: 0,
      exact: true,
      status: 'none',
      message: '節点がありません。',
      examples: [],
    });
  }

  if (nodeCount === 1) {
    const only = indexed.nodes[0];
    if ((startId && startId !== only.id) || (endId && endId !== only.id)) {
      return makeCountResult({
        count: 0,
        exact: true,
        status: 'none',
        message: '指定された始点または終点が存在しません。',
        examples: [],
      });
    }

    return makeCountResult({
      count: 1,
      exact: true,
      status: 'unique',
      message: '節点が1つだけなので、ハミルトン経路は1個です。',
      examples: [[labelOf(only)]],
    });
  }

  if (nodeCount > MAX_HAMILTONIAN_NODES) {
    return makeCountResult({
      count: null,
      exact: false,
      status: 'skipped',
      message: `ハミルトン経路の厳密列挙は指数時間です。このツールでは安全のため ${MAX_HAMILTONIAN_NODES} 節点までに制限しています。`,
      examples: [],
    });
  }

  if (!isConnectedConsideringAllNodes(indexed)) {
    return makeCountResult({
      count: 0,
      exact: true,
      status: 'none',
      message: 'グラフが連結でないため、全節点を1回ずつ通る経路は存在しません。',
      examples: [],
    });
  }

  const startIndex = getOptionalIndex(indexed, startId);
  const endIndex = getOptionalIndex(indexed, endId);
  if (startIndex === null || endIndex === null) {
    return makeCountResult({
      count: 0,
      exact: true,
      status: 'none',
      message: '指定された始点または終点が存在しません。',
      examples: [],
    });
  }

  const startCandidates = startIndex === undefined
    ? indexed.nodes.map((_, index) => index)
    : [startIndex];

  const visited = Array(nodeCount).fill(false);
  const path = [];
  const canonicalPaths = new Set();
  const examples = [];
  let count = 0;
  let capped = false;

  const addPath = () => {
    if (endIndex !== undefined && path[path.length - 1] !== endIndex) {
      return;
    }

    const canonical = startIndex === undefined && endIndex === undefined
      ? canonicalOpenPath(path)
      : path.join('>');
    if (canonicalPaths.has(canonical)) {
      return;
    }

    canonicalPaths.add(canonical);
    count += 1;
    if (examples.length < DEFAULT_SAMPLE_LIMIT) {
      examples.push(path.map((index) => labelOf(indexed.nodes[index])));
    }
    if (count >= limit) {
      capped = true;
    }
  };

  const dfs = (currentIndex, depth) => {
    if (capped) {
      return;
    }

    if (depth === nodeCount) {
      addPath();
      return;
    }

    for (const { to } of indexed.adjacency[currentIndex]) {
      if (visited[to]) {
        continue;
      }
      visited[to] = true;
      path.push(to);
      dfs(to, depth + 1);
      path.pop();
      visited[to] = false;

      if (capped) {
        return;
      }
    }
  };

  for (const start of startCandidates) {
    visited[start] = true;
    path.push(start);
    dfs(start, 1);
    path.pop();
    visited[start] = false;

    if (capped) {
      break;
    }
  }

  return makeCountResult({
    count,
    exact: !capped,
    status: capped ? 'many' : classifyCount(count),
    message: makeHamiltonianMessage(count, capped, startId, endId),
    examples,
  });
}

function countEulerTrails(indexed, { startId, endId, limit }) {
  const edgeCount = indexed.edges.length;
  const nodeCount = indexed.nodes.length;

  if (nodeCount === 0) {
    return makeCountResult({
      count: 0,
      exact: true,
      status: 'none',
      message: '節点がありません。',
      examples: [],
    });
  }

  if (edgeCount === 0) {
    return makeCountResult({
      count: 0,
      exact: true,
      status: 'none',
      message: '道がありません。このツールでは、辺が0本の空の歩道は謎解き用の答えとして数えません。',
      examples: [],
    });
  }

  if (edgeCount > MAX_EULER_EDGES) {
    return makeCountResult({
      count: null,
      exact: false,
      status: 'skipped',
      message: `オイラー路の列挙は分岐数が大きくなります。このツールでは安全のため ${MAX_EULER_EDGES} 辺までに制限しています。`,
      examples: [],
    });
  }

  if (!isConnectedConsideringOnlyEdges(indexed)) {
    return makeCountResult({
      count: 0,
      exact: true,
      status: 'none',
      message: '辺を持つ部分が連結でないため、すべての道を1回ずつ通るオイラー路は存在しません。',
      examples: [],
    });
  }

  const oddIndexes = indexed.adjacency
    .map((neighbors, index) => ({ degree: neighbors.length, index }))
    .filter(({ degree }) => degree % 2 === 1)
    .map(({ index }) => index);

  if (!(oddIndexes.length === 0 || oddIndexes.length === 2)) {
    return makeCountResult({
      count: 0,
      exact: true,
      status: 'none',
      message: `奇数次数の節点が ${oddIndexes.length} 個あります。無向グラフのオイラー路は奇数次数の節点が0個または2個のときだけ存在します。`,
      examples: [],
    });
  }

  const startIndex = getOptionalIndex(indexed, startId);
  const endIndex = getOptionalIndex(indexed, endId);
  if (startIndex === null || endIndex === null) {
    return makeCountResult({
      count: 0,
      exact: true,
      status: 'none',
      message: '指定された始点または終点が存在しません。',
      examples: [],
    });
  }

  const naturalStartCandidates = oddIndexes.length === 2
    ? oddIndexes
    : indexed.nodes.map((_, index) => index).filter((index) => indexed.adjacency[index].length > 0);

  const startCandidates = startIndex === undefined
    ? naturalStartCandidates
    : naturalStartCandidates.includes(startIndex)
      ? [startIndex]
      : [];

  if (startCandidates.length === 0) {
    return makeCountResult({
      count: 0,
      exact: true,
      status: 'none',
      message: '指定された始点からはオイラー路を開始できません。',
      examples: [],
    });
  }

  const usedEdges = Array(edgeCount).fill(false);
  const path = [];
  const canonicalTrails = new Set();
  const examples = [];
  let count = 0;
  let capped = false;

  const addTrail = () => {
    if (endIndex !== undefined && path[path.length - 1] !== endIndex) {
      return;
    }

    const canonical = startIndex === undefined && endIndex === undefined
      ? canonicalEulerTrail(path)
      : path.join('>');

    if (canonicalTrails.has(canonical)) {
      return;
    }

    canonicalTrails.add(canonical);
    count += 1;
    if (examples.length < DEFAULT_SAMPLE_LIMIT) {
      examples.push(path.map((index) => labelOf(indexed.nodes[index])));
    }
    if (count >= limit) {
      capped = true;
    }
  };

  const dfs = (currentIndex, usedEdgeCount) => {
    if (capped) {
      return;
    }

    if (usedEdgeCount === edgeCount) {
      addTrail();
      return;
    }

    for (const { to, edgeIndex } of indexed.adjacency[currentIndex]) {
      if (usedEdges[edgeIndex]) {
        continue;
      }

      usedEdges[edgeIndex] = true;
      path.push(to);
      dfs(to, usedEdgeCount + 1);
      path.pop();
      usedEdges[edgeIndex] = false;

      if (capped) {
        return;
      }
    }
  };

  for (const start of startCandidates) {
    path.push(start);
    dfs(start, 0);
    path.pop();

    if (capped) {
      break;
    }
  }

  return makeCountResult({
    count,
    exact: !capped,
    status: capped ? 'many' : classifyCount(count),
    message: makeEulerMessage(count, capped, startId, endId),
    examples,
  });
}

function isConnectedConsideringAllNodes(indexed) {
  if (indexed.nodes.length <= 1) {
    return true;
  }

  return countReachableNodes(indexed, 0, () => true) === indexed.nodes.length;
}

function isConnectedConsideringOnlyEdges(indexed) {
  const start = indexed.adjacency.findIndex((neighbors) => neighbors.length > 0);
  if (start === -1) {
    return true;
  }

  const targetCount = indexed.adjacency.filter((neighbors) => neighbors.length > 0).length;
  return countReachableNodes(indexed, start, (index) => indexed.adjacency[index].length > 0) === targetCount;
}

function countReachableNodes(indexed, start, shouldCount) {
  const visited = Array(indexed.nodes.length).fill(false);
  const stack = [start];
  visited[start] = true;
  let count = shouldCount(start) ? 1 : 0;

  while (stack.length > 0) {
    const current = stack.pop();
    for (const { to } of indexed.adjacency[current]) {
      if (visited[to]) {
        continue;
      }
      visited[to] = true;
      if (shouldCount(to)) {
        count += 1;
      }
      stack.push(to);
    }
  }

  return count;
}

function canonicalOpenPath(path) {
  const forward = path.join('>');
  const backward = [...path].reverse().join('>');
  return forward < backward ? forward : backward;
}

function canonicalEulerTrail(path) {
  const first = path[0];
  const last = path[path.length - 1];

  if (first !== last) {
    return canonicalOpenPath(path);
  }

  const cycle = path.slice(0, -1);
  const reversed = [...cycle].reverse();
  const candidates = [
    ...rotations(cycle),
    ...rotations(reversed),
  ].map((candidate) => candidate.join('>'));

  return candidates.reduce((best, current) => current < best ? current : best, candidates[0]);
}

function rotations(items) {
  return items.map((_, index) => [...items.slice(index), ...items.slice(0, index)]);
}

function getOptionalIndex(indexed, nodeId) {
  if (nodeId === undefined) {
    return undefined;
  }

  return indexed.idToIndex.has(nodeId) ? indexed.idToIndex.get(nodeId) : null;
}

function normalizeOptionalNodeId(value) {
  if (typeof value !== 'string' || value.trim() === '') {
    return undefined;
  }

  return value;
}

function normalizeLimit(value) {
  const number = Number(value);
  if (!Number.isFinite(number)) {
    return 100000;
  }

  return Math.max(2, Math.min(1000000, Math.floor(number)));
}

function classifyCount(count) {
  if (count === 0) return 'none';
  if (count === 1) return 'unique';
  return 'many';
}

function makeCountResult({ count, exact, status, message, examples }) {
  return { count, exact, status, message, examples };
}

function makeHamiltonianMessage(count, capped, startId, endId) {
  const condition = makeConditionMessage(startId, endId);
  if (capped) {
    return `${condition}ハミルトン経路は探索上限以上あります。`;
  }
  if (count === 0) {
    return `${condition}ハミルトン経路は存在しません。`;
  }
  if (count === 1) {
    return `${condition}ハミルトン経路は1個です。答えは一意です。`;
  }
  return `${condition}ハミルトン経路は ${count} 個あります。答えは一意ではありません。`;
}

function makeEulerMessage(count, capped, startId, endId) {
  const condition = makeConditionMessage(startId, endId);
  if (capped) {
    return `${condition}オイラー路は探索上限以上あります。`;
  }
  if (count === 0) {
    return `${condition}オイラー路は存在しません。`;
  }
  if (count === 1) {
    return `${condition}オイラー路は1個です。答えは一意です。`;
  }
  return `${condition}オイラー路は ${count} 個あります。答えは一意ではありません。`;
}

function makeConditionMessage(startId, endId) {
  if (!startId && !endId) {
    return '始点・終点未指定では、';
  }
  if (startId && endId) {
    return '指定した始点・終点では、';
  }
  if (startId) {
    return '指定した始点では、';
  }
  return '指定した終点では、';
}

function labelOf(node) {
  return node.label || node.id;
}
