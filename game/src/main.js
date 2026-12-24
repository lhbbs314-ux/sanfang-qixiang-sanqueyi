// Sanfang Qixiang: Three Missing One — open-world lane exploration.
// Roam a Fuzhou-style old town, collect 12 golden "jin" mahjong tiles,
// recruit three players scattered at landmarks, then start the game
// at Haipi Mahjong House. WASD/arrows + Shift sprint + E interact +
// mouse click-to-move. Fully offline, no assets, all art drawn in code.
import { WORLD, AVENUE, LANDMARKS, JIN_TILES, PLAYERS, buildHouses, buildTownsfolk, buildTrees, buildLanterns } from './world.js';
import { drawWorld, drawHud, roundRect, wrapText, drawPerson } from './render.js';
import { initAudio, startMusic, sfxPickup, sfxQuest, sfxWin, sfxStep } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(location.search);
const SHOT = params.get('shot');

const HAIPI = LANDMARKS.find((l) => l.id === 'haipi');

function freshState() {
  return {
    screen: 'title', // title | play | win
    houses: buildHouses(),
    folk: buildTownsfolk(),
    trees: buildTrees(),
    lanterns: buildLanterns(),
    tiles: JIN_TILES.map((t) => ({ ...t })),
    players: PLAYERS.map((p) => ({ ...p, recruited: false })),
    hero: { x: AVENUE.x + AVENUE.w / 2, y: 620, dir: 1, moving: false, walkPhase: 0, vx: 0, vy: 0 },
    jin: 0,
    recruited: 0,
    stamina: 1,
    particles: [],
    dialog: null,
    toast: null,
    questText: '',
    target: null,
    won: false,
    startTime: 0,
    elapsed: 0,
    discovered: new Set(),
    clickTarget: null,
    stepTimer: 0,
  };
}

let state = freshState();
const keys = new Set();
let cam = { x: 0, y: 0, w: 1280, h: 800 };

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.floor(innerWidth * dpr);
  canvas.height = Math.floor(innerHeight * dpr);
  cam.w = innerWidth;
  cam.h = innerHeight;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
addEventListener('resize', resize);
resize();

function toast(text, t, dur = 3.2) {
  state.toast = { text, until: t + dur };
  statusEl.textContent = text;
}

function burst(x, y, color, n = 22) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.28 + Math.random() * 0.4;
    const sp = 60 + Math.random() * 150;
    state.particles.push({
      x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60,
      r: 2.5 + Math.random() * 3.5, life: 0.9, maxLife: 0.9, color,
    });
  }
}

function updateQuest() {
  const next = state.players.find((p) => !p.recruited);
  if (state.won) {
    state.questText = '牌局开打！胡牌啦！';
    state.target = null;
  } else if (next) {
    state.questText = `找牌友：${next.hint}（地图上粉点）顺路收集金牌 ${state.jin}/12`;
    state.target = next;
  } else {
    state.questText = '三位牌友到齐！回嗨皮棋牌室门口开局（橙点）';
    state.target = { x: HAIPI.x, y: HAIPI.y + 150 };
  }
}

function collide(nx, ny) {
  const r = 17;
  if (nx < 46 + r || ny < 46 + r || nx > WORLD.width - 46 - r || ny > WORLD.height - 46 - r) return true;
  for (const h of state.houses) {
    if (nx + r > h.x && nx - r < h.x + h.w && ny + r > h.y + 26 && ny - r < h.y + h.h) return true;
  }
  // Haipi building block (door apron stays walkable).
  if (nx + r > HAIPI.x - 150 && nx - r < HAIPI.x + 150 && ny + r > HAIPI.y - 110 && ny - r < HAIPI.y + 104) return true;
  // Pond.
  const pond = LANDMARKS.find((l) => l.id === 'pond');
  const dx = (nx - pond.x) / 196, dy = (ny - pond.y) / 136;
  if (dx * dx + dy * dy < 1) return true;
  return false;
}

function nearestPlayer() {
  let best = null, bd = 96;
  for (const p of state.players) {
    if (p.recruited) continue;
    const d = Math.hypot(p.x - state.hero.x, p.y - state.hero.y);
    if (d < bd) { bd = d; best = p; }
  }
  return best;
}

function interact(t) {
  if (state.dialog) { state.dialog = null; return; }
  const p = nearestPlayer();
  if (p) {
    p.recruited = true;
    state.recruited++;
    state.dialog = { name: p.name, text: p.line, color: p.color };
    burst(p.x, p.y - 30, '#f6c453', 30);
    sfxQuest();
    toast(`牌友 +1：${p.name} 加入！（${state.recruited}/3）`, t);
    updateQuest();
    return;
  }
  if (state.recruited >= 3 && Math.hypot(HAIPI.x - state.hero.x, HAIPI.y + 150 - state.hero.y) < 110) {
    winGame(t);
  }
}

function winGame(t) {
  state.won = true;
  state.screen = 'win';
  state.elapsed = state.startTime ? (performance.now() - state.startTime) / 1000 : 0;
  sfxWin();
  for (let i = 0; i < 5; i++) burst(HAIPI.x - 160 + i * 80, HAIPI.y - 60, ['#f6c453', '#f2762e', '#ff5d7a', '#7fc46a'][i % 4], 34);
  updateQuest();
}

function update(dt, t) {
  // Townsfolk amble along streets.
  for (const f of state.folk) {
    if (f.pause > 0) { f.pause -= dt; continue; }
    if (f.axis === 'x') {
      f.x += f.dir * f.speed * dt;
      if (f.x < 160 || f.x > WORLD.width - 160) f.dir *= -1;
    } else {
      f.y += f.dir * f.speed * dt;
      if (f.y < 160 || f.y > WORLD.height - 160) f.dir *= -1;
    }
    if (Math.random() < dt * 0.05) f.pause = 1 + Math.random() * 2.4;
  }
  // Particles.
  for (const pt of state.particles) {
    pt.x += pt.vx * dt; pt.y += pt.vy * dt;
    pt.vy += 260 * dt; pt.life -= dt;
  }
  state.particles = state.particles.filter((p) => p.life > 0);

  if (state.screen !== 'play' || state.dialog) {
    state.hero.moving = false;
    return;
  }

  let mx = 0, my = 0;
  if (keys.has('a') || keys.has('arrowleft')) mx -= 1;
  if (keys.has('d') || keys.has('arrowright')) mx += 1;
  if (keys.has('w') || keys.has('arrowup')) my -= 1;
  if (keys.has('s') || keys.has('arrowdown')) my += 1;
  if (mx || my) state.clickTarget = null;
  if (!mx && !my && state.clickTarget) {
    const dx = state.clickTarget.x - state.hero.x;
    const dy = state.clickTarget.y - state.hero.y;
    const d = Math.hypot(dx, dy);
    if (d < 14) state.clickTarget = null;
    else { mx = dx / d; my = dy / d; }
  }
  const sprinting = (keys.has('shift')) && state.stamina > 0.02 && (mx || my);
  state.stamina = Math.max(0, Math.min(1, state.stamina + (sprinting ? -dt * 0.32 : dt * 0.2)));
  const speed = sprinting ? 392 : 238;
  const len = Math.hypot(mx, my) || 1;
  const vx = (mx / len) * speed, vy = (my / len) * speed;
  // Smooth acceleration for game feel.
  state.hero.vx += (vx - state.hero.vx) * Math.min(1, dt * 10);
  state.hero.vy += (vy - state.hero.vy) * Math.min(1, dt * 10);
  const nx = state.hero.x + state.hero.vx * dt;
  const ny = state.hero.y + state.hero.vy * dt;
  if (!collide(nx, state.hero.y)) state.hero.x = nx; else state.hero.vx = 0;
  if (!collide(state.hero.x, ny)) state.hero.y = ny; else state.hero.vy = 0;
  state.hero.moving = Math.hypot(state.hero.vx, state.hero.vy) > 26;
  if (mx) state.hero.dir = mx > 0 ? 1 : -1;
  if (state.hero.moving) {
    state.stepTimer -= dt;
    if (state.stepTimer <= 0) { sfxStep(); state.stepTimer = sprinting ? 0.24 : 0.34; }
    if (sprinting && Math.random() < 0.4) {
      state.particles.push({ x: state.hero.x, y: state.hero.y + 18, vx: -state.hero.vx * 0.12, vy: -18, r: 3.4, life: 0.5, maxLife: 0.5, color: 'rgba(220,205,175,0.8)' });
    }
  }

  // Collect jin tiles.
  for (const tile of state.tiles) {
    if (!tile.taken && Math.hypot(tile.x - state.hero.x, tile.y - state.hero.y) < 52) {
      tile.taken = true;
      state.jin++;
      burst(tile.x, tile.y, '#f6c453', 26);
      sfxPickup(state.jin);
      toast(`收集金牌 ${state.jin}/12${state.jin === 12 ? ' · 十二金集齐，好运爆棚！' : ''}`, t, 2.2);
      updateQuest();
    }
  }
  // Landmark discovery.
  for (const lm of LANDMARKS) {
    if (!state.discovered.has(lm.id) && Math.hypot(lm.x - state.hero.x, lm.y - state.hero.y) < lm.r + 60) {
      state.discovered.add(lm.id);
      toast(`发现地标：${lm.name}（${state.discovered.size}/${LANDMARKS.length}）`, t, 2.6);
    }
  }
  // Auto-prompt near recruitable player.
  const near = nearestPlayer();
  if (near && (!state.toast || state.toast.until < t)) {
    state.toast = { text: `按 E 邀请 ${near.name} 打牌`, until: t + 0.4 };
  }
  if (state.recruited >= 3 && Math.hypot(HAIPI.x - state.hero.x, HAIPI.y + 150 - state.hero.y) < 110
      && (!state.toast || state.toast.until < t)) {
    state.toast = { text: '按 E 开局！', until: t + 0.4 };
  }
}

function updateCamera() {
  cam.x = Math.max(0, Math.min(WORLD.width - cam.w, state.hero.x - cam.w / 2));
  cam.y = Math.max(0, Math.min(WORLD.height - cam.h, state.hero.y - cam.h / 2));
  if (WORLD.width < cam.w) cam.x = (WORLD.width - cam.w) / 2;
  if (WORLD.height < cam.h) cam.y = (WORLD.height - cam.h) / 2;
}

// ---------------- Screens ----------------
function drawTitle(t) {
  // Hero stands on the avenue under the archway for the cover shot.
  state.hero.x = AVENUE.x + AVENUE.w / 2;
  state.hero.y = 560;
  updateCamera();
  drawWorld(ctx, cam, state, t);
  ctx.fillStyle = 'rgba(18,14,10,0.45)';
  ctx.fillRect(0, 0, cam.w, cam.h);
  const cx = cam.w / 2;
  ctx.textAlign = 'center';
  // Mahjong tile logo.
  ctx.save();
  ctx.translate(cx, cam.h * 0.24 + Math.sin(t * 2) * 6);
  ctx.rotate(Math.sin(t * 1.4) * 0.05);
  ctx.fillStyle = '#fdf8ec';
  roundRect(ctx, -52, -68, 104, 136, 16); ctx.fill();
  ctx.strokeStyle = '#d4880f'; ctx.lineWidth = 5;
  roundRect(ctx, -52, -68, 104, 136, 16); ctx.stroke();
  ctx.fillStyle = '#d4880f';
  ctx.font = 'bold 76px "Noto Serif SC", serif';
  ctx.fillText('金', 0, 28);
  ctx.restore();
  ctx.fillStyle = '#ffe9b8';
  ctx.font = 'bold 64px "Noto Serif SC", serif';
  ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 14;
  ctx.fillText('三坊七巷 · 三缺一', cx, cam.h * 0.47);
  ctx.shadowBlur = 0;
  ctx.font = '24px "Noto Sans SC", sans-serif';
  ctx.fillStyle = '#fff3da';
  ctx.fillText('开放世界坊巷大搜罗：收集 12 张金牌，找齐三位牌友，回嗨皮棋牌室开局！', cx, cam.h * 0.47 + 46);
  ctx.font = '19px "Noto Sans SC", sans-serif';
  ctx.fillStyle = '#e8d9b8';
  ctx.fillText('WASD / 方向键移动 · Shift 疾跑 · E 交谈 · 鼠标点击寻路', cx, cam.h * 0.47 + 84);
  const pulse = 1 + Math.sin(t * 3.4) * 0.03;
  ctx.save();
  ctx.translate(cx, cam.h * 0.72);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = '#f2762e';
  roundRect(ctx, -150, -34, 300, 68, 18); ctx.fill();
  ctx.fillStyle = '#fff6e8';
  ctx.font = 'bold 30px "Noto Sans SC", sans-serif';
  ctx.fillText('▶ 开始搜罗', 0, 11);
  ctx.restore();
  ctx.font = '16px "Noto Sans SC", sans-serif';
  ctx.fillStyle = 'rgba(255,243,218,0.75)';
  ctx.fillText('Sanfang Qixiang: Three Missing One — an original open-world lane adventure', cx, cam.h - 34);
}

function drawWin(t) {
  state.hero.x = HAIPI.x;
  state.hero.y = HAIPI.y + 190;
  updateCamera();
  drawWorld(ctx, cam, state, t);
  if (Math.random() < 0.3) burst(HAIPI.x - 220 + Math.random() * 440, HAIPI.y - 120, ['#f6c453', '#f2762e', '#ff5d7a'][Math.floor(Math.random() * 3)], 12);
  // The four seated around a table in front of the shop.
  const tx = HAIPI.x, ty = HAIPI.y + 250;
  ctx.save();
  ctx.translate(-cam.x, -cam.y);
  ctx.fillStyle = '#2e7d4f';
  roundRect(ctx, tx - 92, ty - 62, 184, 124, 16); ctx.fill();
  ctx.strokeStyle = '#7a4a26'; ctx.lineWidth = 9;
  roundRect(ctx, tx - 92, ty - 62, 184, 124, 16); ctx.stroke();
  const faces = ['東', '南', '西', '北'];
  faces.forEach((f, i) => {
    const a = i * Math.PI / 2;
    const fx = tx + Math.cos(a) * 46, fy = ty + Math.sin(a) * 34;
    ctx.fillStyle = '#fdf8ec';
    roundRect(ctx, fx - 17, fy - 22, 34, 44, 6); ctx.fill();
    ctx.fillStyle = '#22355e';
    ctx.font = 'bold 24px "Noto Serif SC", serif';
    ctx.textAlign = 'center';
    ctx.fillText(f, fx, fy + 9);
  });
  drawPerson(ctx, tx, ty - 108, state.players[0].color, 0, 0, 1, 1.12);
  drawPerson(ctx, tx, ty + 112, state.players[1].color, 0, 0, 1, 1.12);
  drawPerson(ctx, tx - 138, ty + 6, state.players[2].color, 0, 0, 1, 1.12);
  drawPerson(ctx, tx + 138, ty + 6, '#22355e', 0, 0, -1, 1.18);
  ctx.restore();

  ctx.fillStyle = 'rgba(18,14,10,0.42)';
  ctx.fillRect(0, 0, cam.w, cam.h * 0.34);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9b8';
  ctx.font = 'bold 58px "Noto Serif SC", serif';
  ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 12;
  ctx.fillText('🎉 开局啦！三缺一凑齐！', cam.w / 2, 104);
  ctx.shadowBlur = 0;
  ctx.font = '23px "Noto Sans SC", sans-serif';
  ctx.fillStyle = '#fff3da';
  const mins = Math.floor(state.elapsed / 60), secs = Math.floor(state.elapsed % 60);
  ctx.fillText(`金牌 ${state.jin}/12 · 地标 ${state.discovered.size}/${LANDMARKS.length} · 用时 ${mins}分${secs}秒`, cam.w / 2, 150);
  ctx.font = '19px "Noto Sans SC", sans-serif';
  ctx.fillStyle = '#e8d9b8';
  ctx.fillText(state.jin === 12 ? '十二金集齐——这把必胡！按 R 再来一局' : '按 R 再来一局，试试集齐 12 张金牌', cam.w / 2, 188);
}

function frame(now) {
  const t = now / 1000;
  const dt = Math.min(0.05, frame.last ? (now - frame.last) / 1000 : 0.016);
  frame.last = now;
  update(dt, t);
  if (state.screen === 'title') drawTitle(t);
  else if (state.screen === 'win') drawWin(t);
  else {
    updateCamera();
    drawWorld(ctx, cam, state, t);
    drawHud(ctx, cam, state, t);
  }
  requestAnimationFrame(frame);
}

// ---------------- Input ----------------
function startGame() {
  initAudio();
  startMusic();
  state = freshState();
  state.screen = 'play';
  state.startTime = performance.now();
  updateQuest();
  toast('三缺一！先去千年榕树下找林阿姨', performance.now() / 1000, 4);
  statusEl.textContent = 'Game started. Find three mahjong players and collect golden tiles.';
}

addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
  keys.add(k === ' ' ? 'space' : k);
  initAudio();
  const t = performance.now() / 1000;
  if (state.screen === 'title' && (k === 'enter' || k === ' ')) startGame();
  else if (state.screen === 'play' && (k === 'e' || k === 'enter' || k === ' ')) interact(t);
  else if (state.screen === 'win' && k === 'r') startGame();
});
addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));

canvas.addEventListener('pointerdown', (e) => {
  initAudio();
  const t = performance.now() / 1000;
  if (state.screen === 'title') { startGame(); return; }
  if (state.screen === 'win') return;
  if (state.dialog) { state.dialog = null; return; }
  const wx = e.clientX + cam.x, wy = e.clientY + cam.y;
  // Clicking a nearby player interacts instead of walking.
  const near = nearestPlayer();
  if (near && Math.hypot(near.x - wx, near.y - wy) < 80 && Math.hypot(near.x - state.hero.x, near.y - state.hero.y) < 130) {
    interact(t);
    return;
  }
  state.clickTarget = { x: wx, y: wy };
  burst(wx, wy, 'rgba(246,196,83,0.9)', 8);
});

// ---------------- Screenshot scenes (?shot=title|play|quest|win) ----------------
// Deterministic staged frames of the real game for screenshots/.
function stageShot(name) {
  state = freshState();
  const t = 12.5;
  if (name === 'title') {
    state.screen = 'title';
  } else if (name === 'play') {
    state.screen = 'play';
    state.hero.x = AVENUE.x + AVENUE.w / 2 - 60;
    state.hero.y = 1010;
    state.hero.moving = true;
    state.jin = 4;
    state.tiles.slice(0, 4).forEach((tile) => { tile.taken = true; });
    state.discovered = new Set(['paifang', 'banyan']);
    toast('收集金牌 4/12', t, 99);
    updateQuest();
  } else if (name === 'quest') {
    state.screen = 'play';
    const auntie = state.players[0];
    state.hero.x = auntie.x + 74;
    state.hero.y = auntie.y + 26;
    state.hero.dir = -1;
    state.jin = 6;
    state.tiles.slice(0, 6).forEach((tile) => { tile.taken = true; });
    state.discovered = new Set(['paifang', 'banyan', 'temple']);
    state.dialog = { name: auntie.name, text: auntie.line, color: auntie.color };
    updateQuest();
  } else if (name === 'win') {
    state.screen = 'win';
    state.won = true;
    state.recruited = 3;
    state.players.forEach((p) => { p.recruited = true; });
    state.jin = 12;
    state.tiles.forEach((tile) => { tile.taken = true; });
    state.discovered = new Set(LANDMARKS.map((l) => l.id));
    state.elapsed = 386;
    updateQuest();
  }
  // Freeze one rendered frame at a fixed time.
  updateCamera();
  if (state.screen === 'title') drawTitle(t);
  else if (state.screen === 'win') drawWin(t);
  else { drawWorld(ctx, cam, state, t); drawHud(ctx, cam, state, t); }
  document.title = `shot-${name}-ready`;
}

updateQuest();
if (SHOT) stageShot(SHOT);
else requestAnimationFrame(frame);
