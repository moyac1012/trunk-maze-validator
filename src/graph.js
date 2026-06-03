export class MazeGraph {
  constructor(rows = 5, cols = 5) {
    this.rows = rows;
    this.cols = cols;
    this.nodes = new Map();
    this.edges = new Set();
    this.nextNodeNumber = 1;
  }

  clone() {
    const graph = new MazeGraph(this.rows, this.cols);
    graph.nodes = new Map([...this.nodes.entries()].map(([id, node]) => [id, { ...node }]));
    graph.edges = new Set(this.edges);
    graph.nextNodeNumber = this.nextNodeNumber;
    return graph;
  }

  resize(rows, cols) {
    const nextGraph = new MazeGraph(rows, cols);
    for (const node of this.nodes.values()) {
      if (node.row < rows && node.col < cols) {
        nextGraph.nodes.set(node.id, { ...node });
      }
    }

    for (const edgeKey of this.edges) {
      const [a, b] = edgeKey.split('--');
      if (nextGraph.nodes.has(a) && nextGraph.nodes.has(b)) {
        nextGraph.edges.add(edgeKey);
      }
    }

    nextGraph.nextNodeNumber = this.nextNodeNumber;
    return nextGraph;
  }

  addNode(row, col) {
    if (!this.isInside(row, col)) {
      throw new Error('グリッド外には節点を追加できません。');
    }

    const existing = this.findNodeAt(row, col);
    if (existing) {
      return existing;
    }

    const id = `n${this.nextNodeNumber}`;
    this.nextNodeNumber += 1;
    const label = this.makeDefaultLabel();
    const node = { id, row, col, label };
    this.nodes.set(id, node);
    return node;
  }

  removeNode(id) {
    if (!this.nodes.has(id)) {
      return;
    }

    this.nodes.delete(id);
    for (const edgeKey of [...this.edges]) {
      const [a, b] = edgeKey.split('--');
      if (a === id || b === id) {
        this.edges.delete(edgeKey);
      }
    }
  }

  renameNode(id, label) {
    const node = this.nodes.get(id);
    if (!node) {
      return;
    }

    node.label = label;
  }

  findNodeAt(row, col) {
    return [...this.nodes.values()].find((node) => node.row === row && node.col === col) ?? null;
  }

  getNode(id) {
    return this.nodes.get(id) ?? null;
  }

  getNodesSorted() {
    return [...this.nodes.values()].sort((a, b) => {
      if (a.row !== b.row) return a.row - b.row;
      if (a.col !== b.col) return a.col - b.col;
      return a.id.localeCompare(b.id, 'ja');
    });
  }

  getEdgesSorted() {
    return [...this.edges].sort().map((edgeKey) => {
      const [a, b] = edgeKey.split('--');
      return { a, b, key: edgeKey };
    });
  }

  toggleEdge(a, b) {
    if (a === b) {
      return { changed: false, message: '同じ節点には辺を作れません。' };
    }
    if (!this.nodes.has(a) || !this.nodes.has(b)) {
      return { changed: false, message: '存在しない節点が含まれています。' };
    }
    if (!this.areAdjacentNodes(a, b)) {
      return { changed: false, message: '道は上下左右に隣接する節点間だけに作れます。' };
    }

    const key = makeEdgeKey(a, b);
    if (this.edges.has(key)) {
      this.edges.delete(key);
      return { changed: true, message: '道を削除しました。' };
    }

    this.edges.add(key);
    return { changed: true, message: '道を追加しました。' };
  }

  areAdjacentNodes(a, b) {
    const nodeA = this.nodes.get(a);
    const nodeB = this.nodes.get(b);
    if (!nodeA || !nodeB) {
      return false;
    }

    return Math.abs(nodeA.row - nodeB.row) + Math.abs(nodeA.col - nodeB.col) === 1;
  }

  hasEdge(a, b) {
    return this.edges.has(makeEdgeKey(a, b));
  }

  isInside(row, col) {
    return row >= 0 && row < this.rows && col >= 0 && col < this.cols;
  }

  makeDefaultLabel() {
    return `v${this.nextNodeNumber}`;
  }

  toSerializable() {
    return {
      version: 1,
      rows: this.rows,
      cols: this.cols,
      nodes: this.getNodesSorted().map((node) => ({ ...node })),
      edges: this.getEdgesSorted().map(({ a, b }) => [a, b]),
    };
  }

  static fromSerializable(data) {
    validateMazeData(data);
    const graph = new MazeGraph(data.rows, data.cols);

    let maxNumber = 0;
    for (const node of data.nodes) {
      graph.nodes.set(node.id, {
        id: node.id,
        row: node.row,
        col: node.col,
        label: typeof node.label === 'string' ? node.label : node.id,
      });

      const match = /^n(\d+)$/.exec(node.id);
      if (match) {
        maxNumber = Math.max(maxNumber, Number(match[1]));
      }
    }

    for (const [a, b] of data.edges) {
      if (!graph.nodes.has(a) || !graph.nodes.has(b)) {
        continue;
      }
      if (graph.areAdjacentNodes(a, b)) {
        graph.edges.add(makeEdgeKey(a, b));
      }
    }

    graph.nextNodeNumber = Math.max(maxNumber + 1, data.nodes.length + 1);
    return graph;
  }
}

export function makeEdgeKey(a, b) {
  return [a, b].sort().join('--');
}

export function validateMazeData(data) {
  if (!data || typeof data !== 'object') {
    throw new Error('JSONの形式が正しくありません。');
  }

  if (!Number.isInteger(data.rows) || !Number.isInteger(data.cols)) {
    throw new Error('rows と cols は整数で指定してください。');
  }

  if (data.rows < 2 || data.rows > 12 || data.cols < 2 || data.cols > 12) {
    throw new Error('行数・列数は2〜12の範囲で指定してください。');
  }

  if (!Array.isArray(data.nodes) || !Array.isArray(data.edges)) {
    throw new Error('nodes と edges は配列で指定してください。');
  }

  const occupied = new Set();
  const ids = new Set();
  for (const node of data.nodes) {
    if (!node || typeof node.id !== 'string') {
      throw new Error('各節点には文字列の id が必要です。');
    }
    if (ids.has(node.id)) {
      throw new Error(`節点ID ${node.id} が重複しています。`);
    }
    if (!Number.isInteger(node.row) || !Number.isInteger(node.col)) {
      throw new Error(`節点 ${node.id} の row / col が整数ではありません。`);
    }
    if (node.row < 0 || node.row >= data.rows || node.col < 0 || node.col >= data.cols) {
      throw new Error(`節点 ${node.id} がグリッド外にあります。`);
    }

    const cellKey = `${node.row},${node.col}`;
    if (occupied.has(cellKey)) {
      throw new Error(`同じセルに複数の節点があります: ${cellKey}`);
    }

    ids.add(node.id);
    occupied.add(cellKey);
  }

  for (const edge of data.edges) {
    if (!Array.isArray(edge) || edge.length !== 2) {
      throw new Error('各辺は [id1, id2] の形式で指定してください。');
    }
    const [a, b] = edge;
    if (!ids.has(a) || !ids.has(b)) {
      throw new Error(`存在しない節点を含む辺があります: ${a}, ${b}`);
    }
  }
}
