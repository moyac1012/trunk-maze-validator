export const sampleLineMaze = {
  version: 1,
  rows: 3,
  cols: 5,
  nodes: [
    { id: 'n1', row: 1, col: 0, label: 'A' },
    { id: 'n2', row: 1, col: 1, label: 'B' },
    { id: 'n3', row: 1, col: 2, label: 'C' },
    { id: 'n4', row: 1, col: 3, label: 'D' },
    { id: 'n5', row: 1, col: 4, label: 'E' },
  ],
  edges: [
    ['n1', 'n2'],
    ['n2', 'n3'],
    ['n3', 'n4'],
    ['n4', 'n5'],
  ],
};

export const sampleBranchMaze = {
  version: 1,
  rows: 4,
  cols: 4,
  nodes: [
    { id: 'n1', row: 1, col: 0, label: 'A' },
    { id: 'n2', row: 1, col: 1, label: 'B' },
    { id: 'n3', row: 1, col: 2, label: 'C' },
    { id: 'n4', row: 0, col: 2, label: 'D' },
    { id: 'n5', row: 2, col: 2, label: 'E' },
  ],
  edges: [
    ['n1', 'n2'],
    ['n2', 'n3'],
    ['n3', 'n4'],
    ['n3', 'n5'],
  ],
};

export const sampleSquareMaze = {
  version: 1,
  rows: 4,
  cols: 4,
  nodes: [
    { id: 'n1', row: 1, col: 1, label: 'A' },
    { id: 'n2', row: 1, col: 2, label: 'B' },
    { id: 'n3', row: 2, col: 2, label: 'C' },
    { id: 'n4', row: 2, col: 1, label: 'D' },
  ],
  edges: [
    ['n1', 'n2'],
    ['n2', 'n3'],
    ['n3', 'n4'],
    ['n4', 'n1'],
  ],
};
