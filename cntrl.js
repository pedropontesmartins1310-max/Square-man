const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const menuScreen = document.getElementById('menuScreen');
const gameWrap = document.getElementById('gameWrap');
const statusText = document.getElementById('statusText');
const mapButtonsWrap = document.getElementById('mapButtons');
const themeButtons = [...document.querySelectorAll('.theme-btn')];
const speedSlider = document.getElementById('speedSlider');
const largeMapsToggle = document.getElementById('largeMapsToggle');
const speedValue = document.getElementById('speedValue');
const scoreValue = document.getElementById('scoreValue');
const livesValue = document.getElementById('livesValue');
const mapValue = document.getElementById('mapValue');
const startButton = document.getElementById('startButton');

function makeMap(title, layout, colors) {
  return { name: title, layout, colorSet: colors };
}

const MAPS = [
  makeMap('Map 1', [
    '#################',
    '#P.............G#',
    '#.#.#.#.#.#.#.#',
    '#.#.#.#.#.#.#.#',
    '#.#.#.#.#.#.#.#',
    '#.#.#.#.#.#.#.#',
    '#.#.#.#.#.#.#.#',
    '#.#.#.#.#.#.#.#',
    '#.#.#.#.#.#.#.#',
    '#.#.#.#.#.#.#.#',
    '#.#.#.#.#.#.#.#',
    '#.#.#.#.#.#.#.#',
    '#.#.#.#.#.#.#.#',
    '#.#.#.#.#.#.#.#',
    '#.................#',
    '#G..........#',
    '#################'
  ], ['#ff5c7a', '#27d17f', '#f4b942', '#7a8cff']),
  
  makeMap('Map 2', [
    '#################',
    '#P...........G.#',
    '#.###########.#',
    '#.#.........#.#',
    '#.#.#######.#.#',
    '#.#.#.....#.#.#',
    '#.#.#.###.#.#.#',
    '#.#.#...#.#.#.#',
    '#.#.#####.#.#.#',
    '#.#.......#.#.#',
    '#.#########.#.#',
    '#...........#.#',
    '#.###########.#',
    '#.............#',
    '#G..#########.#',
    '#................#',
    '#################'
  ], ['#ff7e5f', '#00d1ff', '#7ef29a', '#ffb703']),
  
  makeMap('Map 3', [
    '#################',
    '#P.....#.......G#',
    '#.#####.#######.',
    '#.#.....#.....#.',
    '#.#.#####.###.#.',
    '#.#.#.....#.#.#.',
    '#.#.#.#####.#.#.',
    '#.#...#.....#.#.',
    '#.###.#.#####.#.',
    '#.....#.#.....#.',
    '#.#####.#.#####.',
    '#.#.....#.#.....#',
    '#.#.#####.#####.',
    '#...........#.#',
    '#G#########.#.#',
    '#................#',
    '#################'
  ], ['#ff5ea8', '#ffb703', '#00d6a6', '#7ea2ff']),
  
  makeMap('Map 4', [
    '#################',
    '#P.............G#',
    '#.#######.#####.',
    '#.#.....#.#...#.',
    '#.#.###.#.#.#.#.',
    '#.#.#.#.#.#.#.#.',
    '#.#.#.#.#.#.#.#.',
    '#...#.#...#.#.#.',
    '#.#.#.#.#.#.#.#.',
    '#.#.#.#.#.#.#.#.',
    '#.#.#.#.#.#.#.#.',
    '#.#.#.#.#...#.#',
    '#.#.#...#######.',
    '#.#...........#.',
    '#G#########.#',
    '#................#',
    '#################'
  ], ['#ff6b6b', '#4cc9f0', '#b7f97c', '#d98cff'])
];

const state = {
  theme: 'light',
  speed: 1,
  largeMaps: true,
  unlockedMaps: 4,
  mapIndex: 0,
  running: false,
  score: 0,
  lives: 3,
  gridWidth: 12,
  gridHeight: 12,
  tileSize: 40,
  walls: new Set(),
  pellets: new Set(),
  pelletCenters: new Map(),
  player: null,
  ghosts: [],
  lastTime: 0,
  statusMessage: 'Choose your theme, speed, and map.'
};

function saveProgress() {
  localStorage.setItem('pacmn-progress', JSON.stringify({ unlockedMaps: state.unlockedMaps }));
}

function loadProgress() {
  const saved = localStorage.getItem('pacmn-progress');
  if (!saved) return;
  try {
    const data = JSON.parse(saved);
    if (typeof data.unlockedMaps === 'number') {
      state.unlockedMaps = Math.min(data.unlockedMaps, MAPS.length);
    }
  } catch (error) {
    // Ignore malformed saved data
  }
}

function keyFromCell(x, y) {
  return `${x},${y}`;
}

function updateCanvasSize() {
  const size = state.largeMaps ? 680 : 520;
  canvas.width = size;
  canvas.height = size;
  state.tileSize = size / state.gridWidth;
}

function setTheme(theme) {
  state.theme = theme;
  document.body.classList.toggle('dark', theme === 'dark');
  document.body.classList.toggle('light', theme === 'light');
  themeButtons.forEach((button) => {
    button.classList.toggle('active', button.dataset.theme === theme);
  });
}

function setLargeMaps(enabled) {
  state.largeMaps = enabled;
  largeMapsToggle.checked = enabled;
  updateCanvasSize();
  if (state.player) {
    parseMap(state.mapIndex);
  }
}

function updateSpeedLabel() {
  speedValue.textContent = `${Number(state.speed).toFixed(1)}x`;
}

function showMenu(message = 'Choose your theme, speed, and map.') {
  state.running = false;
  state.statusMessage = message;
  statusText.textContent = message;
  menuScreen.classList.remove('hidden');
  gameWrap.classList.add('hidden');
}

function hideMenu() {
  menuScreen.classList.add('hidden');
  gameWrap.classList.remove('hidden');
}

function createMapButtons() {
  mapButtonsWrap.innerHTML = '';
  MAPS.forEach((map, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'map-btn';
    button.textContent = map.name;
    const unlocked = index < state.unlockedMaps;
    button.disabled = !unlocked;
    if (index === state.mapIndex && unlocked) {
      button.classList.add('active');
    }
    button.addEventListener('click', () => {
      if (!unlocked) return;
      state.mapIndex = index;
      renderMapButtons();
    });
    mapButtonsWrap.appendChild(button);
  });
}

function renderMapButtons() {
  createMapButtons();
}

function parseMap(index) {
  const level = MAPS[index];
  const width = level.layout[0].length;
  const height = level.layout.length;
  state.gridWidth = width;
  state.gridHeight = height;
  updateCanvasSize();
  state.walls = new Set();
  state.pellets = new Set();
  state.pelletCenters = new Map();

  let playerStart = { x: 1.5, y: 1.5 };
  const ghostStarts = [];

  level.layout.forEach((row, y) => {
    for (let x = 0; x < row.length; x += 1) {
      const cell = row[x];
      if (cell === '#') {
        state.walls.add(keyFromCell(x, y));
      } else {
        const pelletKey = keyFromCell(x, y);
        state.pellets.add(pelletKey);
        state.pelletCenters.set(pelletKey, { x: x + 0.5, y: y + 0.5 });
      }
      if (cell === 'P') {
        playerStart = { x: x + 0.5, y: y + 0.5 };
      }
      if (cell === 'G') {
        ghostStarts.push({ x: x + 0.5, y: y + 0.5 });
      }
    }
  });

  const safeGhostSpawns = [
    { x: 2.5, y: 2.5 },
    { x: width - 3.5, y: 2.5 },
    { x: 2.5, y: height - 3.5 },
    { x: width - 3.5, y: height - 3.5 }
  ].filter((point) => !isWall(point.x, point.y));

  const finalGhostStarts = [...(ghostStarts.length ? ghostStarts : [])];
  const usedGhostKeys = new Set(finalGhostStarts.map((point) => `${Math.round(point.x)},${Math.round(point.y)}`));

  for (const spawn of safeGhostSpawns) {
    if (finalGhostStarts.length >= 2) break;
    const key = `${Math.round(spawn.x)},${Math.round(spawn.y)}`;
    if (usedGhostKeys.has(key)) continue;
    finalGhostStarts.push(spawn);
    usedGhostKeys.add(key);
  }

  state.player = {
    x: playerStart.x,
    y: playerStart.y,
    dir: { x: 1, y: 0 },
    desired: { x: 1, y: 0 },
    timer: 0,
    mouthPhase: 0,
    color: state.theme === 'light' ? '#5bff7a' : '#ffd44d'
  };

  if (ghostStarts.length === 0) {
    ghostStarts.push({ x: 1.5, y: 1.5 }, { x: 2.5, y: 2.5 }, { x: 3.5, y: 3.5 }, { x: 4.5, y: 4.5 });
  }

  const ghostProfiles = [
    { name: 'Hunter', difficulty: 1.2, targetOffset: { x: 0, y: 0 }, expression: '^_^' },
    { name: 'Ambusher', difficulty: 1.35, targetOffset: { x: -2, y: -2 }, expression: 'o_o' },
    { name: 'Shadow', difficulty: 1.5, targetOffset: { x: 2, y: 2 }, expression: 'v_v' },
    { name: 'Random', difficulty: 1.7, targetOffset: { x: 0, y: 0 }, expression: 'x_x' }
  ];

  state.ghosts = finalGhostStarts.map((start, idx) => ({
    x: start.x,
    y: start.y,
    dir: randomAvailableDirection(start.x, start.y),
    desired: randomAvailableDirection(start.x, start.y),
    timer: 0,
    color: level.colorSet[idx % level.colorSet.length],
    profile: ghostProfiles[idx % ghostProfiles.length],
    expression: ghostProfiles[idx % ghostProfiles.length].expression,
    speedMultiplier: ghostProfiles[idx % ghostProfiles.length].difficulty
  }));

  state.score = 0;
  mapValue.textContent = `${index + 1}`;
  scoreValue.textContent = String(state.score);
  livesValue.textContent = String(state.lives);
}

function isWall(x, y) {
  const cellX = Math.floor(x);
  const cellY = Math.floor(y);
  return !insideBoard(cellX, cellY) || state.walls.has(keyFromCell(cellX, cellY));
}

function insideBoard(x, y) {
  return x >= 0 && x < state.gridWidth && y >= 0 && y < state.gridHeight;
}

function randomAvailableDirection(x, y) {
  const options = [
    { x: 1, y: 0 },
    { x: -1, y: 0 },
    { x: 0, y: 1 },
    { x: 0, y: -1 }
  ].filter((dir) => !isWall(x + dir.x * 0.35, y + dir.y * 0.35));
  return options[Math.floor(Math.random() * options.length)] || { x: 1, y: 0 };
}

function startGame() {
  const selectedMap = state.mapIndex;
  if (selectedMap >= state.unlockedMaps) {
    showMenu('That map is still locked. Complete earlier maps first.');
    return;
  }

  state.lives = 3;
  parseMap(selectedMap);
  hideMenu();
  state.running = true;
  state.lastTime = 0;
  statusText.textContent = 'Collect all pellets and avoid the ghosts.';
}

function handleInput(key) {
  if (!state.running || !state.player) return;

  const directionMap = {
    ArrowLeft: { x: -1, y: 0 },
    ArrowRight: { x: 1, y: 0 },
    ArrowUp: { x: 0, y: -1 },
    ArrowDown: { x: 0, y: 1 },
    a: { x: -1, y: 0 },
    d: { x: 1, y: 0 },
    w: { x: 0, y: -1 },
    s: { x: 0, y: 1 }
  };

  const normalizedKey = key.toLowerCase ? key.toLowerCase() : key;
  const dir = directionMap[normalizedKey] || directionMap[key];
  if (!dir) return;

  state.player.desired = dir;
}

function canMove(entity, dir) {
  const nextX = entity.x + dir.x * 0.35;
  const nextY = entity.y + dir.y * 0.35;
  return !isWall(nextX, nextY);
}

function moveEntity(entity, dir, step) {
  const nextX = entity.x + dir.x * step;
  const nextY = entity.y + dir.y * step;
  if (!isWall(nextX, nextY)) {
    entity.x = nextX;
    entity.y = nextY;
    entity.dir = dir;
    return true;
  }
  return false;
}

function consumePellets() {
  const player = state.player;
  for (const pelletKey of Array.from(state.pellets)) {
    const pellet = state.pelletCenters.get(pelletKey);
    if (!pellet) continue;

    const dx = Math.abs(player.x - pellet.x);
    const dy = Math.abs(player.y - pellet.y);
    if (dx < 0.38 && dy < 0.38) {
      state.pellets.delete(pelletKey);
      state.pelletCenters.delete(pelletKey);
      state.score += 10;
      scoreValue.textContent = String(state.score);
    }
  }

  if (state.pellets.size === 0) {
    completeLevel();
  }
}

function stepPlayer() {
  const desired = state.player.desired;
  const current = state.player.dir;
  const speedStep = (2.1 * state.speed) / 60;

  if (desired && canMove(state.player, desired)) {
    state.player.dir = desired;
  } else if (current && canMove(state.player, current)) {
    state.player.dir = current;
  }

  moveEntity(state.player, state.player.dir, speedStep);
  consumePellets();
}

function getGhostTarget(ghost) {
  const player = state.player;
  const playerCell = { x: Math.floor(player.x), y: Math.floor(player.y) };
  const dir = player.dir || { x: 1, y: 0 };

  if (ghost.profile.name === 'Hunter') {
    return playerCell;
  }

  if (ghost.profile.name === 'Ambusher') {
    return {
      x: playerCell.x + dir.x * 3,
      y: playerCell.y + dir.y * 3
    };
  }

  if (ghost.profile.name === 'Shadow') {
    return {
      x: playerCell.x + (playerCell.x - Math.floor(ghost.x)),
      y: playerCell.y + (playerCell.y - Math.floor(ghost.y))
    };
  }

  return {
    x: Math.floor(Math.random() * state.gridWidth),
    y: Math.floor(Math.random() * state.gridHeight)
  };
}

function chooseGhostDirection(ghost) {
  const start = { x: Math.floor(ghost.x), y: Math.floor(ghost.y) };
  const target = getGhostTarget(ghost);

  if (!insideBoard(target.x, target.y) || state.walls.has(keyFromCell(target.x, target.y))) {
    return ghost.dir || { x: 1, y: 0 };
  }

  const queue = [start];
  const visited = new Set([keyFromCell(start.x, start.y)]);
  const previous = new Map();

  let found = false;
  while (queue.length) {
    const current = queue.shift();
    if (current.x === target.x && current.y === target.y) {
      found = true;
      break;
    }

    const neighbors = [
      { x: current.x + 1, y: current.y },
      { x: current.x - 1, y: current.y },
      { x: current.x, y: current.y + 1 },
      { x: current.x, y: current.y - 1 }
    ].filter((next) => {
      if (!insideBoard(next.x, next.y)) return false;
      const key = keyFromCell(next.x, next.y);
      if (visited.has(key)) return false;
      if (state.walls.has(key)) return false;
      visited.add(key);
      previous.set(key, current);
      return true;
    });

    queue.push(...neighbors);
  }

  if (!found) {
    return ghost.dir || { x: 1, y: 0 };
  }

  let current = target;
  while (previous.has(keyFromCell(current.x, current.y))) {
    const prev = previous.get(keyFromCell(current.x, current.y));
    if (prev.x === start.x && prev.y === start.y) {
      break;
    }
    current = prev;
  }

  const step = {
    x: current.x - start.x,
    y: current.y - start.y
  };

  if (Math.abs(step.x) + Math.abs(step.y) === 0) {
    return ghost.dir || { x: 1, y: 0 };
  }

  return step;
}

function stepGhost(ghost) {
  const dir = chooseGhostDirection(ghost);
  const speedStep = (1.7 * ghost.speedMultiplier * state.speed) / 60;
  moveEntity(ghost, dir, speedStep);
}

function handleCollision() {
  const player = state.player;
  for (const ghost of state.ghosts) {
    if (Math.abs(ghost.x - player.x) < 0.45 && Math.abs(ghost.y - player.y) < 0.45) {
      state.lives -= 1;
      livesValue.textContent = String(state.lives);

      if (state.lives <= 0) {
        showMenu('Game over. Try again from the first unlocked map.');
        state.lives = 3;
        state.unlockedMaps = Math.max(1, Math.min(state.unlockedMaps, MAPS.length));
        state.mapIndex = 0;
        createMapButtons();
        return;
      }

      parseMap(state.mapIndex);
      state.running = true;
      return;
    }
  }
}

function completeLevel() {
  const nextMapIndex = state.mapIndex + 1;
  if (nextMapIndex < MAPS.length) {
    state.unlockedMaps = Math.max(state.unlockedMaps, nextMapIndex + 1);
    saveProgress();
    renderMapButtons();
    showMenu(`Map cleared! ${MAPS[nextMapIndex].name} is unlocked.`);
    state.mapIndex = nextMapIndex;
  } else {
    showMenu('You beat all four maps! Press Start to play again.');
    state.mapIndex = 0;
    state.unlockedMaps = MAPS.length;
    saveProgress();
    renderMapButtons();
  }
  state.running = false;
}

function update(dt) {
  if (!state.running || !state.player) return;

  state.player.mouthPhase += dt * 0.012;

  const seconds = dt / 1000;
  const moveSpeed = 2.7 * state.speed * seconds;

  if (state.player.desired && canMove(state.player, state.player.desired)) {
    state.player.dir = state.player.desired;
  }

  if (state.player.dir && canMove(state.player, state.player.dir)) {
    moveEntity(state.player, state.player.dir, moveSpeed);
  }

  consumePellets();

  state.ghosts.forEach((ghost) => {
    const dir = chooseGhostDirection(ghost);
    if (dir) {
      const ghostSpeed = 1.8 * ghost.speedMultiplier * state.speed * seconds;
      moveEntity(ghost, dir, ghostSpeed);
      ghost.dir = dir;
    }
  });

  handleCollision();
}

function drawGrid() {
  const width = state.gridWidth;
  const height = state.gridHeight;
  const tileSize = canvas.width / width;

  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const px = x * tileSize;
      const py = y * tileSize;
      const key = keyFromCell(x, y);

      if (state.walls.has(key)) {
        ctx.fillStyle = state.theme === 'light' ? '#1b1b1b' : '#1f2d3d';
        ctx.fillRect(px + 1, py + 1, tileSize - 2, tileSize - 2);
      }

      if (state.pellets.has(key)) {
        ctx.fillStyle = state.theme === 'light' ? '#d3ffd7' : '#def3ff';
        ctx.beginPath();
        ctx.arc(px + tileSize / 2, py + tileSize / 2, Math.max(2, tileSize * 0.12), 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}

function drawPlayer() {
  const tileSize = state.tileSize;
  const size = tileSize * 0.8;
  const x = state.player.x * tileSize - size / 2;
  const y = state.player.y * tileSize - size / 2;
  const color = state.theme === 'light' ? '#5bff7a' : '#ffd44d';
  const mouthOpen = 0.35 + (Math.sin(state.player.mouthPhase) + 1) * 0.45;
  const cx = x + size / 2;
  const cy = y + size / 2;

  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(size), Math.round(size));

  ctx.fillStyle = '#000';
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.arc(cx, cy, size * 0.4, -Math.PI / 2 + mouthOpen, Math.PI / 2 - mouthOpen, false);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#000';
  ctx.fillRect(Math.round(cx - 1), Math.round(cy - 4), 2, 2);
}

function drawGhost(ghost) {
  const tileSize = state.tileSize;
  const x = ghost.x * tileSize - tileSize / 2;
  const y = ghost.y * tileSize - tileSize / 2;
  const bodyX = Math.round(x + 4);
  const bodyY = Math.round(y + 4);
  const bodyW = Math.round(tileSize - 8);
  const bodyH = Math.round(tileSize - 8);

  ctx.fillStyle = ghost.color;
  ctx.beginPath();
  ctx.moveTo(bodyX, bodyY + bodyH);
  ctx.lineTo(bodyX, bodyY + bodyH - 10);
  ctx.quadraticCurveTo(bodyX, bodyY - 4, bodyX + bodyW / 2, bodyY - 4);
  ctx.quadraticCurveTo(bodyX + bodyW, bodyY - 4, bodyX + bodyW, bodyY + bodyH - 10);
  ctx.lineTo(bodyX + bodyW, bodyY + bodyH);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(bodyX + 7, bodyY + 9, 8, 8);
  ctx.fillRect(bodyX + bodyW - 15, bodyY + 9, 8, 8);
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(bodyX + 10, bodyY + 12, 3, 3);
  ctx.fillRect(bodyX + bodyW - 13, bodyY + 12, 3, 3);

  ctx.fillStyle = ghost.color;
  ctx.fillRect(bodyX + 5, bodyY + bodyH - 6, bodyW - 10, 5);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 10px Arial';
  ctx.textAlign = 'center';
  ctx.fillText(ghost.expression, bodyX + bodyW / 2, bodyY + bodyH - 10);
}

function render() {
  drawGrid();

  if (state.player) {
    drawPlayer();
  }

  if (state.ghosts.length) {
    state.ghosts.forEach(drawGhost);
  }
}

function gameLoop(timestamp) {
  const dt = state.lastTime ? timestamp - state.lastTime : 16;
  state.lastTime = timestamp;
  update(dt);
  render();
  requestAnimationFrame(gameLoop);
}

window.addEventListener('keydown', (event) => {
  const key = event.key;
  if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'a', 'd', 'w', 's', 'A', 'D', 'W', 'S'].includes(key)) {
    event.preventDefault();
    handleInput(key);
  }
});

speedSlider.addEventListener('input', () => {
  state.speed = Number(speedSlider.value);
  updateSpeedLabel();
});

largeMapsToggle.addEventListener('change', (event) => {
  setLargeMaps(event.target.checked);
});

startButton.addEventListener('click', startGame);

themeButtons.forEach((button) => {
  button.addEventListener('click', () => {
    const nextTheme = button.dataset.theme;
    setTheme(nextTheme);
  });
});

loadProgress();
setTheme('light');
largeMapsToggle.checked = state.largeMaps;
updateSpeedLabel();
state.mapIndex = 0;
updateCanvasSize();
parseMap(state.mapIndex);
renderMapButtons();
showMenu();
requestAnimationFrame(gameLoop);
// Check if Pac-Man has collected all the pellets
if (pellets.length === 0) {
    gameRunning = false;

    // Stop the game
    clearInterval(gameLoop);

    // Show the win message
    alert("🎉 You Win! Pac-Man collected all the pellets!");
}
if (pelletsCollected === totalPellets) {
    gameRunning = false;
    clearInterval(gameLoop);

    alert("🎉 YOU WIN! You collected all the pellets!");
}