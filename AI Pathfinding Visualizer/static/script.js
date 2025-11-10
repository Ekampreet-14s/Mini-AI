

const gridContainer = document.getElementById("grid");
const createBtn = document.getElementById("generateGrid");
const runBtn = document.getElementById("runBtn");
const stopBtn = document.getElementById("stopBtn");
const clearBtn = document.getElementById("clearBtn");
const randomWallsBtn = document.getElementById("randomWalls");
const resetWallsBtn = document.getElementById("resetWalls");

const algorithmSel = document.getElementById("algorithm");
const speedInput = document.getElementById("speed");
const rowsInput = document.getElementById("rows");
const colsInput = document.getElementById("cols");

const startInfo = document.getElementById("startPos");
const endInfo = document.getElementById("endPos");
const visitedCountEl = document.getElementById("visitedCount");
const pathLenEl = document.getElementById("pathLen");
const algoInfoEl = document.getElementById("algoInfo");

let rows = 10, cols = 20;
let grid = [];
let start = null;
let end = null;
let walls = new Set();
let running = false;
let stopRequested = false;

// === GRID CREATION ===
function createGrid(r, c) {
  gridContainer.innerHTML = '';
  grid = [];

  const maxSize = 600;
  const cellSize = Math.min(maxSize / c, maxSize / r);
  gridContainer.style.gridTemplateColumns = `repeat(${c}, ${cellSize}px)`;
  gridContainer.style.gridTemplateRows = `repeat(${r}, ${cellSize}px)`;

  for (let i = 0; i < r; i++) {
    const row = [];
    for (let j = 0; j < c; j++) {
      const cell = document.createElement('div');
      cell.className = 'cell';
      cell.dataset.row = i;
      cell.dataset.col = j;
      cell.style.width = `${cellSize}px`;
      cell.style.height = `${cellSize}px`;
      cell.addEventListener('click', handleLeftClick);
      cell.addEventListener('contextmenu', handleRightClick);
      gridContainer.appendChild(cell);
      row.push(cell);
    }
    grid.push(row);
  }
  walls.clear();
  start = null;
  end = null;
  updateInfo();
}

function handleLeftClick(e) {
  const cell = e.target;
  const r = parseInt(cell.dataset.row);
  const c = parseInt(cell.dataset.col);
  if (!start) {
    start = [r, c];
    cell.classList.add('start');
  } else if (!end && !isSame([r, c], start)) {
    end = [r, c];
    cell.classList.add('end');
  }
  updateInfo();
}

function handleRightClick(e) {
  e.preventDefault();
  const cell = e.target;
  const r = parseInt(cell.dataset.row);
  const c = parseInt(cell.dataset.col);
  const key = `${r},${c}`;
  if (cell.classList.contains('wall')) {
    cell.classList.remove('wall');
    walls.delete(key);
  } else if (!cell.classList.contains('start') && !cell.classList.contains('end')) {
    cell.classList.add('wall');
    walls.add(key);
  }
}

function isSame(a, b) {
  return a[0] === b[0] && a[1] === b[1];
}

function updateInfo() {
  startInfo.textContent = start ? `${start[0]},${start[1]}` : '—';
  endInfo.textContent = end ? `${end[0]},${end[1]}` : '—';
}

createBtn.addEventListener('click', () => {
  rows = parseInt(rowsInput.value);
  cols = parseInt(colsInput.value);
  createGrid(rows, cols);
});

clearBtn.addEventListener('click', () => {
  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < cols; j++) {
      grid[i][j].classList.remove('visited', 'path', 'start', 'end', 'wall');
    }
  }
  start = null; end = null; walls.clear();
  updateInfo();
});

randomWallsBtn.addEventListener('click', () => {
  walls.clear();
  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < cols; j++) {
      const cell = grid[i][j];
      if (Math.random() < 0.25 && !cell.classList.contains('start') && !cell.classList.contains('end')) {
        cell.classList.add('wall');
        walls.add(`${i},${j}`);
      } else {
        cell.classList.remove('wall');
      }
    }
  }
});

resetWallsBtn.addEventListener('click', () => {
  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < cols; j++) {
      grid[i][j].classList.remove('wall');
    }
  }
  walls.clear();
});

stopBtn.addEventListener('click', () => stopRequested = true);

runBtn.addEventListener('click', async () => {
  const algo = algorithmSel.value;
  if (!start || !end) return alert('Please set Start and End.');
  if (running) return;
  running = true; stopRequested = false;
  visitedCountEl.textContent = '0';
  pathLenEl.textContent = '0';
  clearStates();

  const payload = {
    algorithm: algo,
    start: start,
    end: end,
    walls: Array.from(walls).map(s => s.split(',').map(Number)),
    rows: rows,
    cols: cols,
    speed: parseInt(speedInput.value)
  };

  try {
    const res = await fetch('/run', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    visitedCountEl.textContent = data.visited_count || 0;
    pathLenEl.textContent = (data.path && data.path.length) || 0;
    algoInfoEl.textContent = algo;
    await animate(data.order || [], data.path || []);
  } catch (err) {
    console.error(err);
    alert('Server error or network issue.');
  } finally {
    running = false;
    stopRequested = false;
  }
});

async function animate(order, path) {
  const speed = parseInt(speedInput.value);
  for (let [r, c] of order) {
    if (stopRequested) break;
    const cell = grid[r][c];
    if (!cell.classList.contains('start') && !cell.classList.contains('end')) {
      cell.classList.add('visited');
    }
    await sleep(speed);
  }
  for (const [r, c] of path) {
    if (stopRequested) break;
    const cell = grid[r][c];
    if (!cell.classList.contains('start') && !cell.classList.contains('end')) {
      cell.classList.add('path');
    }
    await sleep(speed);
  }
}

function clearStates() {
  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < cols; j++) {
      grid[i][j].classList.remove('visited', 'path');
    }
  }
}

function sleep(ms) {
  return new Promise(r => setTimeout(r, ms));
}

createGrid(rows, cols);
