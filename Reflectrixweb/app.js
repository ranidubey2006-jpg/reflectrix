// Main game logic for the browser version of Reflectrix

// --- Setup & state ---
const canvas = document.getElementById('board');
const ctx = canvas.getContext('2d');

let levelIndex = 0;
let score = 100;
let resets = 0;
let gridState = null; // 2D array of cell objects
let tileSize = 64; // computed from canvas / level size
let currentTool = 'mirror'; // mirror | eraser | rotate

const buttons = {
  mirror: document.getElementById('tool-mirror'),
  eraser: document.getElementById('tool-eraser'),
  rotate: document.getElementById('tool-rotate'),
  reset: document.getElementById('btn-reset'),
  hint: document.getElementById('btn-hint'),
  next: document.getElementById('btn-next')
};
const levelNumEl = document.getElementById('levelNum');
const scoreEl = document.getElementById('score');
const resetsEl = document.getElementById('resets');
const starsEl = document.getElementById('stars');

// Tools events
buttons.mirror.onclick = ()=>setTool('mirror');
buttons.eraser.onclick = ()=>setTool('eraser');
buttons.rotate.onclick = ()=>setTool('rotate');
buttons.reset.onclick = ()=>resetLevel(true);
buttons.hint.onclick = ()=>useHint();
buttons.next.onclick = ()=>nextLevel();

// canvas interactions
canvas.addEventListener('click', onCanvasClick);
canvas.addEventListener('contextmenu', (e)=>{ e.preventDefault(); onCanvasRightClick(e); });

// initialize
loadLevel(levelIndex);

// --- Functions --- //
function setTool(t){
  currentTool = t;
  // simple visual feedback
  [buttons.mirror, buttons.eraser, buttons.rotate].forEach(b=>b.style.opacity = '0.7');
  if(t === 'mirror') buttons.mirror.style.opacity = '1';
  if(t === 'eraser') buttons.eraser.style.opacity = '1';
  if(t === 'rotate') buttons.rotate.style.opacity = '1';
}

// create a gridState from LEVELS[levelIndex]
function loadLevel(idx){
  const level = LEVELS[idx];
  levelNumEl.textContent = idx+1;
  tileSize = Math.floor(Math.min(640/level.cols, 640/level.rows));
  canvas.width = tileSize*level.cols;
  canvas.height = tileSize*level.rows;

  // parse grid
  gridState = [];
  for(let y=0;y<level.rows;y++){
    gridState[y] = [];
    for(let x=0;x<level.cols;x++){
      const ch = level.grid[y][x];
      gridState[y][x] = {
        base: ch, // '#', '.', 'S', 'E'
        mirror: null // {type:'/' or '\'}
      };
    }
  }

  // place initial mirrors from solution? We'll start empty but keep solution for hints/verification
  score = 100 - (idx*5); // small variation per level
  resets = 0;
  updateHUD();
  draw();
  buttons.next.disabled = true;
}

// update score/stats in HUD
function updateHUD(){
  scoreEl.textContent = score;
  resetsEl.textContent = resets;
  starsEl.textContent = '—';
}

// draw grid and beam
function draw(){
  ctx.clearRect(0,0,canvas.width,canvas.height);
  const level = LEVELS[levelIndex];

  // draw tiles
  for(let y=0;y<level.rows;y++){
    for(let x=0;x<level.cols;x++){
      const cell = gridState[y][x];
      const px = x*tileSize, py = y*tileSize;

      // background
      ctx.fillStyle = (cell.base === '#') ? '#2b2f3a' : '#11131a';
      ctx.fillRect(px,py,tileSize,tileSize);

      // border
      ctx.strokeStyle = '#21262f';
      ctx.strokeRect(px+0.5,py+0.5,tileSize-1,tileSize-1);

      // draw source / exit
      if(cell.base === 'S'){
        ctx.fillStyle = '#5fe0ff';
        ctx.beginPath();
        ctx.arc(px+tileSize/2,py+tileSize/2,tileSize*0.22,0,Math.PI*2);
        ctx.fill();
      } else if(cell.base === 'E'){
        ctx.fillStyle = '#7bff9c';
        ctx.beginPath();
        ctx.rect(px+tileSize*0.2,py+tileSize*0.2,tileSize*0.6,tileSize*0.6);
        ctx.fill();
      }

      // mirror
      if(cell.mirror){
        ctx.strokeStyle = '#ffea8a';
        ctx.lineWidth = Math.max(2, tileSize*0.08);
        ctx.beginPath();
        if(cell.mirror.type === '/'){
          ctx.moveTo(px + tileSize*0.15, py + tileSize*0.85);
          ctx.lineTo(px + tileSize*0.85, py + tileSize*0.15);
        } else {
          ctx.moveTo(px + tileSize*0.15, py + tileSize*0.15);
          ctx.lineTo(px + tileSize*0.85, py + tileSize*0.85);
        }
        ctx.stroke();
        ctx.lineWidth = 1;
      }
    }
  }

  // trace and draw beam
  const beamPath = traceBeam();
  if(beamPath && beamPath.length){
    ctx.strokeStyle = 'rgba(255,160,40,0.95)';
    ctx.lineWidth = Math.max(2, tileSize*0.06);
    ctx.beginPath();
    for(let i=0;i<beamPath.length;i++){
      const p = beamPath[i];
      const cx = p.x*tileSize + tileSize/2;
      const cy = p.y*tileSize + tileSize/2;
      if(i===0) ctx.moveTo(cx,cy);
      else ctx.lineTo(cx,cy);
    }
    ctx.stroke();
    ctx.lineWidth = 1;
  }
}

// get start position and direction
function getSource(){
  const level = LEVELS[levelIndex];
  const s = level.source;
  return {x:s.x, y:s.y, dx:s.dir[0], dy:s.dir[1]};
}

// trace beam until wall, exit, off-grid or loop. return array of path points (center of tiles)
function traceBeam(){
  const level = LEVELS[levelIndex];
  const rows = level.rows, cols = level.cols;
  let {x, y, dx, dy} = getSource();
  const path = [{x,y}];

  const seen = new Set();
  while(true){
    // step to next tile
    x += dx; y += dy;
    // off-grid
    if(x<0 || y<0 || x>=cols || y>=rows) break;

    const key = ${x},${y},${dx},${dy};
    if(seen.has(key)) break; // loop detected
    seen.add(key);

    path.push({x,y});

    const cell = gridState[y][x];
    if(cell.base === '#') break; // wall stops beam
    if(cell.base === 'E') {
      // success: set stars and enable next
      onLevelComplete();
      break;
    }

    // mirror handling
    if(cell.mirror){
      const t = cell.mirror.type;
      const newDir = reflect(dx,dy,t);
      dx = newDir[0]; dy = newDir[1];
    } else {
      // continue straight
    }
  }
  return path;
}

// reflection math
// '/' mirror: (dx,dy) -> (-dy,-dx)
// '\' mirror: (dx,dy) -> (dy,dx)
function reflect(dx,dy,mirrorType){
  if(mirrorType === '/'){
    return [-dy, -dx];
  } else {
    return [dy, dx];
  }
}

// handle click: place mirror / erase / rotate depending on tool
function onCanvasClick(e){
  const rect = canvas.getBoundingClientRect();
  const x = Math.floor((e.clientX - rect.left) / tileSize);
  const y = Math.floor((e.clientY - rect.top) / tileSize);
  if(!inBounds(x,y)) return;
  const cell = gridState[y][x];
  if(cell.base === '#' || cell.base === 'S' || cell.base === 'E') return;

  if(currentTool === 'mirror'){
    // place default mirror or toggle type
    if(!cell.mirror) cell.mirror = {type:'/'};
    else cell.mirror.type = (cell.mirror.type === '/') ? '\\' : '/';
  } else if(currentTool === 'eraser'){
    cell.mirror = null;
  } else if(currentTool === 'rotate'){
    if(cell.mirror) cell.mirror.type = (cell.mirror.type === '/') ? '\\' : '/';
  }
  draw();
}

// right-click rotates mirror (for convenience)
function onCanvasRightClick(e){
  const rect = canvas.getBoundingClientRect();
  const x = Math.floor((e.clientX - rect.left) / tileSize);
  const y = Math.floor((e.clientY - rect.top) / tileSize);
  if(!inBounds(x,y)) return;
  const cell = gridState[y][x];
  if(cell.mirror) cell.mirror.type = (cell.mirror.type === '/') ? '\\' : '/';
  draw();
}

function inBounds(x,y){
  const level = LEVELS[levelIndex];
  return x>=0 && y>=0 && x<level.cols && y<level.rows;
}

function resetLevel(countReset=false){
  // clear mirrors
  for(let y=0;y<LEVELS[levelIndex].rows;y++){
    for(let x=0;x<LEVELS[levelIndex].cols;x++){
      gridState[y][x].mirror = null;
    }
  }
  if(countReset){
    resets++;
    score = Math.max(0, score - 10);
  }
  updateHUD();
  buttons.next.disabled = true;
  draw();
}

function useHint(){
  // reveal one mirror from solution if available
  const sol = LEVELS[levelIndex].solution || [];
  // find a solution mirror not yet placed
  for(const s of sol){
    const cell = gridState[s.y][s.x];
    if(!cell.mirror || cell.mirror.type !== s.type){
      cell.mirror = {type: s.type};
      score = Math.max(0, score - 10);
      updateHUD();
      draw();
      return;
    }
  }
  // if all already placed, deduct minimal or notify
  alert("All solution mirrors already placed or no hints left.");
}

function onLevelComplete(){
  // calculate stars: 3 = no resets, 2 = 1 reset, 1 = 2+ resets
  let stars = 1;
  if(resets === 0) stars = 3;
  else if(resets === 1) stars = 2;
  starsEl.textContent = '⭐'.repeat(stars);
  // reward points
  score += 20 * stars;
  updateHUD();
  buttons.next.disabled = false;
}

// move to next level
function nextLevel(){
  if(levelIndex < LEVELS.length - 1){
    levelIndex++;
    loadLevel(levelIndex);
  } else {
    alert("No more levels included in this demo. Add more in levels.js!");
  }
}