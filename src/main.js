import { MazeGraph } from './graph.js';
import { analyzeGraph } from './algorithms.js';
import { sampleBranchMaze, sampleLineMaze, sampleSquareMaze } from './samples.js';

const CELL_SIZE = 64;

const elements = {
  rowsInput: document.querySelector('#rowsInput'),
  colsInput: document.querySelector('#colsInput'),
  resizeButton: document.querySelector('#resizeButton'),
  mazeGrid: document.querySelector('#mazeGrid'),
  selectedNodeSummary: document.querySelector('#selectedNodeSummary'),
  nodeLabelInput: document.querySelector('#nodeLabelInput'),
  sampleLineButton: document.querySelector('#sampleLineButton'),
  sampleBranchButton: document.querySelector('#sampleBranchButton'),
  sampleSquareButton: document.querySelector('#sampleSquareButton'),
  clearButton: document.querySelector('#clearButton'),
  startSelect: document.querySelector('#startSelect'),
  endSelect: document.querySelector('#endSelect'),
  limitInput: document.querySelector('#limitInput'),
  analyzeButton: document.querySelector('#analyzeButton'),
  summaryCards: document.querySelector('#summaryCards'),
  hamiltonianResult: document.querySelector('#hamiltonianResult'),
  eulerResult: document.querySelector('#eulerResult'),
  graphInfo: document.querySelector('#graphInfo'),
  exportButton: document.querySelector('#exportButton'),
  importButton: document.querySelector('#importButton'),
  jsonArea: document.querySelector('#jsonArea'),
};

let graph = new MazeGraph(5, 5);
let selectedNodeId = null;
let editMode = 'draw';

renderAll();
loadSample(sampleLineMaze);

function renderAll() {
  renderGrid();
  renderSelectedNode();
  renderNodeSelectors();
}

function renderGrid() {
  elements.mazeGrid.style.setProperty('--rows', graph.rows);
  elements.mazeGrid.style.setProperty('--cols', graph.cols);
  elements.mazeGrid.style.setProperty('--cell-size', `${CELL_SIZE}px`);
  elements.mazeGrid.innerHTML = '';

  const svg = createSvgLayer();
  elements.mazeGrid.append(svg);

  for (let row = 0; row < graph.rows; row += 1) {
    for (let col = 0; col < graph.cols; col += 1) {
      const cell = document.createElement('button');
      cell.type = 'button';
      cell.className = 'maze-cell';
      cell.dataset.row = String(row);
      cell.dataset.col = String(col);
      cell.style.gridRow = String(row + 1);
      cell.style.gridColumn = String(col + 1);

      const node = graph.findNodeAt(row, col);
      if (node) {
        cell.classList.add('has-node');
        if (node.id === selectedNodeId) {
          cell.classList.add('selected');
        }

        const nodeElement = document.createElement('span');
        nodeElement.className = 'node';
        nodeElement.textContent = getDisplayLabel(node);
        cell.append(nodeElement);
      }

      cell.addEventListener('click', () => handleCellClick(row, col));
      elements.mazeGrid.append(cell);
    }
  }
}

function createSvgLayer() {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.classList.add('edge-layer');
  svg.setAttribute('viewBox', `0 0 ${graph.cols * CELL_SIZE} ${graph.rows * CELL_SIZE}`);
  svg.setAttribute('aria-hidden', 'true');

  for (const { a, b } of graph.getEdgesSorted()) {
    const nodeA = graph.getNode(a);
    const nodeB = graph.getNode(b);
    if (!nodeA || !nodeB) continue;

    const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    line.setAttribute('x1', String(nodeA.col * CELL_SIZE + CELL_SIZE / 2));
    line.setAttribute('y1', String(nodeA.row * CELL_SIZE + CELL_SIZE / 2));
    line.setAttribute('x2', String(nodeB.col * CELL_SIZE + CELL_SIZE / 2));
    line.setAttribute('y2', String(nodeB.row * CELL_SIZE + CELL_SIZE / 2));
    line.classList.add('edge-line');
    svg.append(line);
  }

  return svg;
}

function handleCellClick(row, col) {
  const node = graph.findNodeAt(row, col);

  if (editMode === 'delete') {
    if (node) {
      graph.removeNode(node.id);
      if (selectedNodeId === node.id) {
        selectedNodeId = null;
      }
      clearResults();
      renderAll();
      showStatus('節点を削除しました。');
    }
    return;
  }

  if (!node) {
    const createdNode = graph.addNode(row, col);
    selectedNodeId = createdNode.id;
    clearResults();
    renderAll();
    showStatus('節点を追加しました。');
    return;
  }

  if (selectedNodeId && selectedNodeId !== node.id) {
    const result = graph.toggleEdge(selectedNodeId, node.id);
    selectedNodeId = node.id;
    clearResults();
    renderAll();
    showStatus(result.message);
    return;
  }

  selectedNodeId = node.id;
  renderAll();
}

function renderSelectedNode() {
  const selectedNode = selectedNodeId ? graph.getNode(selectedNodeId) : null;
  if (!selectedNode) {
    elements.selectedNodeSummary.textContent = '節点が選択されていません。';
    elements.nodeLabelInput.value = '';
    elements.nodeLabelInput.disabled = true;
    return;
  }

  const degree = graph.getEdgesSorted()
    .filter(({ a, b }) => a === selectedNode.id || b === selectedNode.id)
    .length;

  elements.selectedNodeSummary.textContent =
    `${getDisplayLabel(selectedNode)} / 位置: (${selectedNode.row + 1}, ${selectedNode.col + 1}) / 次数: ${degree}`;
  elements.nodeLabelInput.value = selectedNode.label;
  elements.nodeLabelInput.disabled = false;
}

function renderNodeSelectors() {
  const currentStart = elements.startSelect.value;
  const currentEnd = elements.endSelect.value;

  const options = [
    { id: '', label: '指定なし' },
    ...graph.getNodesSorted().map((node) => ({ id: node.id, label: `${getDisplayLabel(node)} (${node.id})` })),
  ];

  for (const select of [elements.startSelect, elements.endSelect]) {
    select.innerHTML = '';
    for (const optionData of options) {
      const option = document.createElement('option');
      option.value = optionData.id;
      option.textContent = optionData.label;
      select.append(option);
    }
  }

  elements.startSelect.value = graph.getNode(currentStart) ? currentStart : '';
  elements.endSelect.value = graph.getNode(currentEnd) ? currentEnd : '';
}

function clearResults() {
  elements.summaryCards.innerHTML = '';
  elements.hamiltonianResult.className = 'result-card empty';
  elements.eulerResult.className = 'result-card empty';
  elements.graphInfo.className = 'result-card empty';
  elements.hamiltonianResult.textContent = '迷路が変更されました。再判定してください。';
  elements.eulerResult.textContent = '迷路が変更されました。再判定してください。';
  elements.graphInfo.textContent = '迷路が変更されました。再判定してください。';
}

function analyzeCurrentGraph() {
  const result = analyzeGraph(graph, {
    startId: elements.startSelect.value,
    endId: elements.endSelect.value,
    limit: elements.limitInput.value,
  });

  renderSummaryCards(result);
  renderCountResult(elements.hamiltonianResult, result.hamiltonian);
  renderCountResult(elements.eulerResult, result.euler);
  renderGraphInfo(result.graphInfo);
}

function renderSummaryCards(result) {
  elements.summaryCards.innerHTML = '';

  const summary = [
    ['節点数', String(result.graphInfo.nodeCount)],
    ['辺数', String(result.graphInfo.edgeCount)],
    ['ハミルトン経路', formatCount(result.hamiltonian)],
    ['オイラー路', formatCount(result.euler)],
  ];

  for (const [label, value] of summary) {
    const card = document.createElement('div');
    card.className = 'summary-card';
    card.innerHTML = `<span>${escapeHtml(label)}</span><strong>${escapeHtml(value)}</strong>`;
    elements.summaryCards.append(card);
  }
}

function renderCountResult(container, result) {
  container.className = `result-card ${result.status}`;
  container.innerHTML = '';

  const title = document.createElement('p');
  title.className = 'result-message';
  title.textContent = result.message;
  container.append(title);

  const count = document.createElement('p');
  count.className = 'result-count';
  count.textContent = `個数: ${formatCount(result)}`;
  container.append(count);

  if (result.examples.length > 0) {
    const examplesTitle = document.createElement('p');
    examplesTitle.className = 'example-title';
    examplesTitle.textContent = '例';
    container.append(examplesTitle);

    const list = document.createElement('ol');
    for (const example of result.examples) {
      const item = document.createElement('li');
      item.textContent = example.join(' → ');
      list.append(item);
    }
    container.append(list);
  }
}

function renderGraphInfo(info) {
  elements.graphInfo.className = 'result-card';
  const oddLabels = info.oddDegreeNodeIndexes.map((index) => {
    const node = graph.getNodesSorted()[index];
    return node ? getDisplayLabel(node) : `#${index}`;
  });

  elements.graphInfo.innerHTML = `
    <ul class="plain-list">
      <li>全節点で見た連結性: ${info.connectedAllNodes ? '連結' : '非連結'}</li>
      <li>辺を持つ部分の連結性: ${info.connectedEdgeComponent ? '連結' : '非連結'}</li>
      <li>奇数次数の節点数: ${info.oddDegreeNodeIndexes.length}</li>
      <li>奇数次数の節点: ${oddLabels.length > 0 ? escapeHtml(oddLabels.join(', ')) : 'なし'}</li>
      <li>次数列: ${escapeHtml(info.degrees.join(', '))}</li>
    </ul>
  `;
}

function formatCount(result) {
  if (result.count === null) {
    return '未計算';
  }
  if (!result.exact) {
    return `${result.count}以上`;
  }
  return String(result.count);
}

function loadSample(sample) {
  graph = MazeGraph.fromSerializable(sample);
  selectedNodeId = null;
  elements.rowsInput.value = String(graph.rows);
  elements.colsInput.value = String(graph.cols);
  elements.jsonArea.value = JSON.stringify(graph.toSerializable(), null, 2);
  clearResults();
  renderAll();
}

function exportJson() {
  elements.jsonArea.value = JSON.stringify(graph.toSerializable(), null, 2);
  showStatus('JSONを書き出しました。');
}

function importJson() {
  try {
    const data = JSON.parse(elements.jsonArea.value);
    graph = MazeGraph.fromSerializable(data);
    selectedNodeId = null;
    elements.rowsInput.value = String(graph.rows);
    elements.colsInput.value = String(graph.cols);
    clearResults();
    renderAll();
    showStatus('JSONを読み込みました。');
  } catch (error) {
    showStatus(error instanceof Error ? error.message : 'JSONを読み込めませんでした。');
  }
}

function showStatus(message) {
  elements.selectedNodeSummary.dataset.status = message;
}

function getEditMode() {
  const checked = document.querySelector('input[name="editMode"]:checked');
  return checked ? checked.value : 'draw';
}

function getDisplayLabel(node) {
  return node.label.trim() === '' ? node.id : node.label;
}

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

elements.resizeButton.addEventListener('click', () => {
  const rows = Number(elements.rowsInput.value);
  const cols = Number(elements.colsInput.value);
  if (!Number.isInteger(rows) || !Number.isInteger(cols) || rows < 2 || rows > 12 || cols < 2 || cols > 12) {
    showStatus('行数・列数は2〜12の整数で指定してください。');
    return;
  }

  graph = graph.resize(rows, cols);
  if (selectedNodeId && !graph.getNode(selectedNodeId)) {
    selectedNodeId = null;
  }
  clearResults();
  renderAll();
});

elements.nodeLabelInput.addEventListener('input', () => {
  if (!selectedNodeId) {
    return;
  }

  graph.renameNode(selectedNodeId, elements.nodeLabelInput.value);
  clearResults();
  renderAll();
});

document.querySelectorAll('input[name="editMode"]').forEach((input) => {
  input.addEventListener('change', () => {
    editMode = getEditMode();
  });
});

elements.sampleLineButton.addEventListener('click', () => loadSample(sampleLineMaze));
elements.sampleBranchButton.addEventListener('click', () => loadSample(sampleBranchMaze));
elements.sampleSquareButton.addEventListener('click', () => loadSample(sampleSquareMaze));

elements.clearButton.addEventListener('click', () => {
  graph = new MazeGraph(Number(elements.rowsInput.value), Number(elements.colsInput.value));
  selectedNodeId = null;
  clearResults();
  renderAll();
});

elements.analyzeButton.addEventListener('click', analyzeCurrentGraph);
elements.exportButton.addEventListener('click', exportJson);
elements.importButton.addEventListener('click', importJson);
