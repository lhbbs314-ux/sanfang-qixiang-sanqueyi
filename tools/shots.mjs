// Renders screenshots/ from the game's own drawing code (world.js + render.js)
// with node-canvas, staging the same scenes as the in-browser ?shot= modes.
// Usage: npm i canvas && node tools/shots.mjs
import { createCanvas, registerFont } from '/tmp/node_modules/canvas/index.js';
import { writeFileSync } from 'node:fs';
import { WORLD, AVENUE, LANDMARKS, JIN_TILES, PLAYERS, buildHouses, buildTownsfolk, buildTrees, buildLanterns } from '../game/src/world.js';
import { drawWorld, drawHud, roundRect, drawPerson } from '../game/src/render.js';

try { registerFont('/usr/share/fonts/opentype/noto/NotoSerifCJK-Bold.ttc', { family: 'Noto Serif SC' }); } catch {}
try { registerFont('/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc', { family: 'Noto Sans SC' }); } catch {}

const W = 1280, H = 800, T = 12.5;
const HAIPI = LANDMARKS.find((l) => l.id === 'haipi');

function fresh() {
  return {
    houses: buildHouses(), folk: buildTownsfolk(), trees: buildTrees(), lanterns: buildLanterns(),
    tiles: JIN_TILES.map((t) => ({ ...t })),
    players: PLAYERS.map((p) => ({ ...p, recruited: false })),
    hero: { x: AVENUE.x + AVENUE.w / 2, y: 620, dir: 1, moving: false, walkPhase: 0 },
    jin: 0, recruited: 0, stamina: 0.82, particles: [], dialog: null, toast: null,
    questText: '', target: null, won: false, discovered: new Set(),
  };
}
function camFor(state) {
  return {
    w: W, h: H,
    x: Math.max(0, Math.min(WORLD.width - W, state.hero.x - W / 2)),
    y: Math.max(0, Math.min(WORLD.height - H, state.hero.y - H / 2)),
  };
}
function quest(state) {
  const next = state.players.find((p) => !p.recruited);
  if (next) { state.questText = `找牌友：${next.hint}（地图上粉点）顺路收集金牌 ${state.jin}/12`; state.target = next; }
  else { state.questText = '三位牌友到齐！回嗨皮棋牌室门口开局（橙点）'; state.target = { x: HAIPI.x, y: HAIPI.y + 150 }; }
}
function save(name, draw) {
  const canvas = createCanvas(W, H);
  const ctx = canvas.getContext('2d');
  draw(ctx);
  writeFileSync(new URL(`../screenshots/${name}`, import.meta.url), canvas.toBuffer('image/jpeg', { quality: 0.86 }));
  console.log(name);
}

// 1. Title / cover
save('1-title.jpg', (ctx) => {
  const s = fresh();
  s.hero.y = 560;
  drawWorld(ctx, camFor(s), s, T);
  ctx.fillStyle = 'rgba(18,14,10,0.45)'; ctx.fillRect(0, 0, W, H);
  const cx = W / 2;
  ctx.textAlign = 'center';
  ctx.save(); ctx.translate(cx, H * 0.24);
  ctx.fillStyle = '#fdf8ec'; roundRect(ctx, -52, -68, 104, 136, 16); ctx.fill();
  ctx.strokeStyle = '#d4880f'; ctx.lineWidth = 5; roundRect(ctx, -52, -68, 104, 136, 16); ctx.stroke();
  ctx.fillStyle = '#d4880f'; ctx.font = 'bold 76px "Noto Serif SC", serif';
  ctx.fillText('金', 0, 28); ctx.restore();
  ctx.fillStyle = '#ffe9b8'; ctx.font = 'bold 64px "Noto Serif SC", serif';
  ctx.fillText('三坊七巷 · 三缺一', cx, H * 0.47);
  ctx.font = '24px "Noto Sans SC", sans-serif'; ctx.fillStyle = '#fff3da';
  ctx.fillText('开放世界坊巷大搜罗：收集 12 张金牌，找齐三位牌友，回嗨皮棋牌室开局！', cx, H * 0.47 + 46);
  ctx.font = '19px "Noto Sans SC", sans-serif'; ctx.fillStyle = '#e8d9b8';
  ctx.fillText('WASD / 方向键移动 · Shift 疾跑 · E 交谈 · 鼠标点击寻路', cx, H * 0.47 + 84);
  ctx.fillStyle = '#f2762e'; roundRect(ctx, cx - 150, H * 0.72 - 34, 300, 68, 18); ctx.fill();
  ctx.fillStyle = '#fff6e8'; ctx.font = 'bold 30px "Noto Sans SC", sans-serif';
  ctx.fillText('▶ 开始搜罗', cx, H * 0.72 + 11);
});

// 2. Avenue exploration near Haipi
save('2-play.jpg', (ctx) => {
  const s = fresh();
  s.hero.x = AVENUE.x + AVENUE.w / 2 - 60; s.hero.y = 1010; s.hero.moving = true;
  s.jin = 4; s.tiles.slice(0, 4).forEach((t) => { t.taken = true; });
  s.toast = { text: '收集金牌 4/12', until: 99 };
  quest(s);
  const cam = camFor(s);
  drawWorld(ctx, cam, s, T); drawHud(ctx, cam, s, T);
});

// 3. Recruiting Auntie Lin under the banyan
save('3-quest.jpg', (ctx) => {
  const s = fresh();
  const a = s.players[0];
  s.hero.x = a.x + 74; s.hero.y = a.y + 26; s.hero.dir = -1;
  s.jin = 6; s.tiles.slice(0, 6).forEach((t) => { t.taken = true; });
  s.dialog = { name: a.name, text: a.line, color: a.color };
  quest(s);
  const cam = camFor(s);
  drawWorld(ctx, cam, s, T); drawHud(ctx, cam, s, T);
});

// 4. Win: table set in front of Haipi
save('4-win.jpg', (ctx) => {
  const s = fresh();
  s.won = true; s.recruited = 3; s.jin = 12;
  s.players.forEach((p) => { p.recruited = true; });
  s.tiles.forEach((t) => { t.taken = true; });
  s.hero.x = HAIPI.x; s.hero.y = HAIPI.y + 190;
  quest(s);
  const cam = camFor(s);
  drawWorld(ctx, cam, s, T);
  const tx = HAIPI.x, ty = HAIPI.y + 250;
  ctx.save(); ctx.translate(-cam.x, -cam.y);
  ctx.fillStyle = '#2e7d4f'; roundRect(ctx, tx - 92, ty - 62, 184, 124, 16); ctx.fill();
  ctx.strokeStyle = '#7a4a26'; ctx.lineWidth = 9; roundRect(ctx, tx - 92, ty - 62, 184, 124, 16); ctx.stroke();
  ['東', '南', '西', '北'].forEach((f, i) => {
    const a = i * Math.PI / 2;
    const fx = tx + Math.cos(a) * 46, fy = ty + Math.sin(a) * 34;
    ctx.fillStyle = '#fdf8ec'; roundRect(ctx, fx - 17, fy - 22, 34, 44, 6); ctx.fill();
    ctx.fillStyle = '#22355e'; ctx.font = 'bold 24px "Noto Serif SC", serif'; ctx.textAlign = 'center';
    ctx.fillText(f, fx, fy + 9);
  });
  drawPerson(ctx, tx, ty - 108, s.players[0].color, 0, 0, 1, 1.12);
  drawPerson(ctx, tx, ty + 112, s.players[1].color, 0, 0, 1, 1.12);
  drawPerson(ctx, tx - 138, ty + 6, s.players[2].color, 0, 0, 1, 1.12);
  drawPerson(ctx, tx + 138, ty + 6, '#22355e', 0, 0, -1, 1.18);
  ctx.restore();
  ctx.fillStyle = 'rgba(18,14,10,0.42)'; ctx.fillRect(0, 0, W, H * 0.34);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9b8'; ctx.font = 'bold 58px "Noto Serif SC", serif';
  ctx.fillText('开局啦！三缺一凑齐！', W / 2, 104);
  ctx.font = '23px "Noto Sans SC", sans-serif'; ctx.fillStyle = '#fff3da';
  ctx.fillText('金牌 12/12 · 地标 8/8 · 用时 6分26秒', W / 2, 150);
});
