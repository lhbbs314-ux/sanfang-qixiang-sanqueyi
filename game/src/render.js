// Canvas 2D renderer: tiled roofs, white walls, stone lanes, lanterns,
// banyan canopies, characters with walk bob, HUD, minimap and quest banner.
import { WORLD, AVENUE, LANES_Y, LANE_H, LANDMARKS } from './world.js';

export function drawWorld(ctx, cam, state, t) {
  const { w, h } = cam;
  // Ground: warm stone / packed earth base.
  ctx.fillStyle = '#8a7a5f';
  ctx.fillRect(0, 0, w, h);
  ctx.save();
  ctx.translate(-cam.x, -cam.y);

  // Courtyard ground patches.
  ctx.fillStyle = '#7d6f55';
  for (let i = 0; i < 40; i++) {
    const gx = (i * 613) % WORLD.width, gy = (i * 389) % WORLD.height;
    if (gx > cam.x - 300 && gx < cam.x + w + 300 && gy > cam.y - 300 && gy < cam.y + h + 300) {
      ctx.beginPath(); ctx.ellipse(gx, gy, 180, 110, i, 0, 6.29); ctx.fill();
    }
  }

  drawStreets(ctx, cam);
  drawPond(ctx, t);
  for (const house of state.houses) if (visible(cam, house.x, house.y, house.w, house.h)) drawHouse(ctx, house, t);
  drawLandmarks(ctx, cam, state, t);
  for (const tree of state.trees) if (visible(cam, tree.x - 60, tree.y - 60, 120, 120)) drawTree(ctx, tree, t);
  for (const l of state.lanterns) if (visible(cam, l.x - 30, l.y - 30, 60, 60)) drawLantern(ctx, l, t);
  for (const tile of state.tiles) if (!tile.taken) drawJinTile(ctx, tile, t);
  for (const f of state.folk) drawPerson(ctx, f.x, f.y, f.color, f.phase, t, f.dir);
  for (const p of state.players) if (!p.recruited) drawPlayerNpc(ctx, p, t);
  drawHero(ctx, state, t);
  drawParticles(ctx, state);
  ctx.restore();

  // Warm evening vignette.
  const grad = ctx.createRadialGradient(w / 2, h / 2, h * 0.45, w / 2, h / 2, h * 0.95);
  grad.addColorStop(0, 'rgba(60,30,10,0)');
  grad.addColorStop(1, 'rgba(40,20,8,0.28)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);
}

function visible(cam, x, y, w, h) {
  return x + w > cam.x - 80 && x < cam.x + cam.w + 80 && y + h > cam.y - 80 && y < cam.y + cam.h + 80;
}

function drawStreets(ctx, cam) {
  // Main avenue stone slabs.
  ctx.fillStyle = '#9c8d72';
  ctx.fillRect(AVENUE.x, 0, AVENUE.w, WORLD.height);
  ctx.fillStyle = '#a5947a';
  for (let y = Math.floor(cam.y / 64) * 64; y < cam.y + cam.h + 64; y += 64) {
    for (let x = AVENUE.x + 8; x < AVENUE.x + AVENUE.w - 40; x += 58) {
      ctx.fillRect(x + ((y / 64) % 2) * 26, y + 4, 50, 56);
    }
  }
  // Red carpet runner down the avenue centre for festival feel.
  ctx.fillStyle = 'rgba(166,44,44,0.55)';
  ctx.fillRect(AVENUE.x + AVENUE.w / 2 - 34, 0, 68, WORLD.height);
  ctx.fillStyle = 'rgba(240,200,120,0.8)';
  ctx.fillRect(AVENUE.x + AVENUE.w / 2 - 38, 0, 4, WORLD.height);
  ctx.fillRect(AVENUE.x + AVENUE.w / 2 + 34, 0, 4, WORLD.height);
  // Lanes.
  for (const ly of LANES_Y) {
    ctx.fillStyle = '#96876c';
    ctx.fillRect(0, ly, WORLD.width, LANE_H);
    ctx.fillStyle = '#a08e70';
    for (let x = Math.floor(cam.x / 72) * 72; x < cam.x + cam.w + 72; x += 72) {
      ctx.fillRect(x + 4, ly + 10, 64, LANE_H - 20);
    }
    ctx.fillStyle = 'rgba(70,55,35,0.35)';
    ctx.fillRect(0, ly, WORLD.width, 5);
    ctx.fillRect(0, ly + LANE_H - 5, WORLD.width, 5);
  }
  // World border wall.
  ctx.strokeStyle = '#5c4c38';
  ctx.lineWidth = 26;
  ctx.strokeRect(13, 13, WORLD.width - 26, WORLD.height - 26);
}

function drawPond(ctx, t) {
  const { x, y } = LANDMARKS.find((l) => l.id === 'pond');
  ctx.fillStyle = '#4e7d86';
  ctx.beginPath(); ctx.ellipse(x, y, 190, 130, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#5d9099';
  ctx.beginPath(); ctx.ellipse(x - 30, y - 18, 150, 95, 0, 0, 6.29); ctx.fill();
  // Lotus pads and flowers.
  for (let i = 0; i < 16; i++) {
    const a = i * 2.4, r = 40 + (i * 37) % 120;
    const lx = x + Math.cos(a) * r, ly = y + Math.sin(a) * r * 0.62 + Math.sin(t * 1.4 + i) * 2;
    ctx.fillStyle = '#4a7a4e';
    ctx.beginPath(); ctx.ellipse(lx, ly, 17, 12, a, 0, 6.29); ctx.fill();
    if (i % 4 === 0) {
      ctx.fillStyle = '#e88bb0';
      ctx.beginPath(); ctx.arc(lx, ly - 4, 6, 0, 6.29); ctx.fill();
      ctx.fillStyle = '#f6c453';
      ctx.beginPath(); ctx.arc(lx, ly - 4, 2.5, 0, 6.29); ctx.fill();
    }
  }
}

function drawHouse(ctx, house, t) {
  const { x, y, w, h } = house;
  // White wall base with shadow.
  ctx.fillStyle = 'rgba(40,28,16,0.35)';
  ctx.fillRect(x + 8, y + 12, w, h);
  ctx.fillStyle = house.wall;
  ctx.fillRect(x, y, w, h);
  // Roof: dark tiles with ridge lines and upturned eaves (ma tou qiang vibe).
  ctx.fillStyle = house.roof;
  ctx.beginPath();
  ctx.moveTo(x - 10, y + h * 0.16);
  ctx.lineTo(x + w * 0.5, y - 14);
  ctx.lineTo(x + w + 10, y + h * 0.16);
  ctx.lineTo(x + w - 6, y + h * 0.78);
  ctx.lineTo(x + 6, y + h * 0.78);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.13)';
  ctx.lineWidth = 2;
  for (let i = 1; i < 6; i++) {
    const yy = y - 6 + i * h * 0.13;
    ctx.beginPath();
    ctx.moveTo(x + 8 + i * 4, yy + h * 0.1);
    ctx.lineTo(x + w - 8 - i * 4, yy + h * 0.1);
    ctx.stroke();
  }
  // Stepped gable ends.
  ctx.fillStyle = house.wall;
  for (const sx of [x - 4, x + w - 14]) {
    ctx.fillRect(sx, y + h * 0.1, 18, h * 0.62);
    ctx.fillRect(sx - 3, y + h * 0.02, 24, 16);
  }
  // Courtyard hint + door + windows.
  if (house.courtyard) {
    ctx.fillStyle = 'rgba(90,120,70,0.5)';
    ctx.fillRect(x + w * 0.3, y + h * 0.8, w * 0.4, h * 0.14);
  }
  ctx.fillStyle = '#5a3d28';
  ctx.fillRect(x + w / 2 - 15, y + h - 44, 30, 44);
  ctx.fillStyle = '#f6c453';
  ctx.beginPath(); ctx.arc(x + w / 2 + 8, y + h - 22, 3, 0, 6.29); ctx.fill();
  ctx.fillStyle = 'rgba(255,214,140,0.9)';
  for (let i = 0; i < 3; i++) {
    const wx = x + 26 + i * (w - 70) / 2;
    if (Math.abs(wx - (x + w / 2)) < 34) continue;
    ctx.fillRect(wx, y + h - 52, 22, 26);
    ctx.strokeStyle = '#6b4e33'; ctx.lineWidth = 2;
    ctx.strokeRect(wx, y + h - 52, 22, 26);
  }
  // Door lanterns.
  for (let i = 0; i < house.lanterns; i++) {
    drawLantern(ctx, { x: x + w / 2 - 34 + i * 34, y: y + h - 58, phase: house.seed * 9 + i }, t, 0.8);
  }
}

function drawLandmarks(ctx, cam, state, t) {
  for (const lm of LANDMARKS) {
    if (!visible(cam, lm.x - 220, lm.y - 220, 440, 440)) continue;
    if (lm.id === 'paifang') drawPaifang(ctx, lm);
    else if (lm.id === 'haipi') drawHaipi(ctx, lm, t, state);
    else if (lm.id === 'banyan') drawGreatBanyan(ctx, lm, t);
    else if (lm.id === 'tower') drawTower(ctx, lm);
    else if (lm.id === 'temple') drawTemple(ctx, lm, t);
    else if (lm.id === 'market') drawMarket(ctx, lm, t);
    else if (lm.id === 'bridge') drawBridge(ctx, lm);
    // Name plate.
    ctx.font = 'bold 21px "Noto Sans SC", sans-serif';
    ctx.textAlign = 'center';
    const label = `${lm.name}`;
    const tw = ctx.measureText(label).width + 26;
    ctx.fillStyle = 'rgba(30,22,14,0.72)';
    roundRect(ctx, lm.x - tw / 2, lm.y - lm.r - 52, tw, 34, 9); ctx.fill();
    ctx.fillStyle = '#ffe9b8';
    ctx.fillText(label, lm.x, lm.y - lm.r - 28);
  }
}

function drawPaifang(ctx, lm) {
  const { x, y } = lm;
  ctx.fillStyle = 'rgba(40,28,16,0.3)';
  ctx.fillRect(x - 150, y + 66, 300, 18);
  for (const px of [-128, -44, 44, 128]) {
    ctx.fillStyle = '#8c3b2e';
    ctx.fillRect(x + px - 11, y - 40, 22, 116);
    ctx.fillStyle = '#a34a38';
    ctx.fillRect(x + px - 11, y - 40, 7, 116);
  }
  ctx.fillStyle = '#37455a';
  ctx.beginPath();
  ctx.moveTo(x - 185, y - 62); ctx.lineTo(x, y - 104); ctx.lineTo(x + 185, y - 62);
  ctx.lineTo(x + 165, y - 38); ctx.lineTo(x - 165, y - 38); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#2c3849';
  ctx.fillRect(x - 150, y - 40, 300, 20);
  ctx.fillStyle = '#7a2f24';
  ctx.fillRect(x - 96, y - 86, 192, 40);
  ctx.strokeStyle = '#f0c878'; ctx.lineWidth = 3;
  ctx.strokeRect(x - 96, y - 86, 192, 40);
  ctx.fillStyle = '#ffe9b8';
  ctx.font = 'bold 30px "Noto Serif SC", serif';
  ctx.textAlign = 'center';
  ctx.fillText('三 坊 七 巷', x, y - 56);
}

function drawHaipi(ctx, lm, t, state) {
  const { x, y } = lm;
  const w = 300, h = 220, x0 = x - w / 2, y0 = y - h / 2;
  ctx.fillStyle = 'rgba(40,28,16,0.4)';
  ctx.fillRect(x0 + 10, y0 + 16, w, h);
  ctx.fillStyle = '#1d2b4f'; // navy
  ctx.fillRect(x0, y0, w, h);
  ctx.fillStyle = '#16223f';
  ctx.beginPath();
  ctx.moveTo(x0 - 16, y0 + 26); ctx.lineTo(x, y0 - 40); ctx.lineTo(x0 + w + 16, y0 + 26);
  ctx.lineTo(x0 + w - 8, y0 + 52); ctx.lineTo(x0 + 8, y0 + 52); ctx.closePath(); ctx.fill();
  // Orange sign board.
  ctx.fillStyle = '#f2762e';
  roundRect(ctx, x - 128, y0 + 58, 256, 62, 12); ctx.fill();
  ctx.strokeStyle = '#ffd9a8'; ctx.lineWidth = 3;
  roundRect(ctx, x - 128, y0 + 58, 256, 62, 12); ctx.stroke();
  ctx.fillStyle = '#fff6e8';
  ctx.font = 'bold 38px "Noto Sans SC", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('嗨皮棋牌室', x, y0 + 101);
  ctx.font = '15px sans-serif';
  ctx.fillStyle = '#ffd9a8';
  ctx.fillText('HAIPI MAHJONG · 24H', x, y0 + 140);
  // Mahjong tiles on the facade.
  const faces = ['中', '發', '金', '東'];
  faces.forEach((f, i) => {
    const tx = x - 108 + i * 58, ty = y0 + 152;
    ctx.fillStyle = '#fdf8ec';
    roundRect(ctx, tx, ty, 44, 56, 7); ctx.fill();
    ctx.strokeStyle = '#cbbf9f'; ctx.stroke();
    ctx.fillStyle = i === 2 ? '#d4880f' : i === 1 ? '#2e7d4f' : '#c0392b';
    ctx.font = 'bold 30px "Noto Serif SC", serif';
    ctx.fillText(f, tx + 22, ty + 39);
  });
  // Goal beacon when all three players are recruited.
  if (state.recruited >= 3 && !state.won) {
    const pulse = 1 + Math.sin(t * 4) * 0.12;
    ctx.strokeStyle = 'rgba(246,196,83,0.9)';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(x, y + 150, 46 * pulse, 0, 6.29); ctx.stroke();
    ctx.fillStyle = '#f6c453';
    ctx.font = 'bold 22px "Noto Sans SC", sans-serif';
    ctx.fillText('▼ 来这里开局！', x, y + 118 + Math.sin(t * 4) * 5);
  }
}

function drawGreatBanyan(ctx, lm, t) {
  const { x, y } = lm;
  ctx.fillStyle = 'rgba(50,70,40,0.35)';
  ctx.beginPath(); ctx.ellipse(x, y + 26, 150, 52, 0, 0, 6.29); ctx.fill();
  ctx.strokeStyle = '#5a4632'; ctx.lineWidth = 15; ctx.lineCap = 'round';
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(x + i * 16, y + 60);
    ctx.quadraticCurveTo(x + i * 34, y - 6, x + i * 52, y - 66);
    ctx.stroke();
  }
  for (let i = 0; i < 9; i++) {
    const a = i * 0.72, r = 58 + (i % 3) * 34;
    const cx = x + Math.cos(a) * r, cy = y - 78 + Math.sin(a) * r * 0.42 + Math.sin(t * 0.9 + i) * 2;
    ctx.fillStyle = i % 2 ? '#3f6b3a' : '#4c7d44';
    ctx.beginPath(); ctx.arc(cx, cy, 52 - (i % 3) * 7, 0, 6.29); ctx.fill();
  }
  ctx.fillStyle = '#568a4c';
  ctx.beginPath(); ctx.arc(x, y - 96, 58, 0, 6.29); ctx.fill();
  // Stone bench + tea table under the tree.
  ctx.fillStyle = '#9a938a';
  ctx.fillRect(x - 70, y + 66, 140, 14);
  ctx.fillStyle = '#7a6a52';
  ctx.fillRect(x - 26, y + 34, 52, 10);
}

function drawTower(ctx, lm) {
  const { x, y } = lm;
  ctx.fillStyle = 'rgba(40,28,16,0.35)';
  ctx.fillRect(x - 66, y + 96, 140, 16);
  for (let tier = 0; tier < 3; tier++) {
    const w = 150 - tier * 30, ty = y + 96 - tier * 64;
    ctx.fillStyle = tier % 2 ? '#8c4a3a' : '#9a5540';
    ctx.fillRect(x - w / 2 + 14, ty - 48, w - 28, 48);
    ctx.fillStyle = '#37455a';
    ctx.beginPath();
    ctx.moveTo(x - w / 2 - 8, ty - 44); ctx.lineTo(x, ty - 76); ctx.lineTo(x + w / 2 + 8, ty - 44);
    ctx.lineTo(x + w / 2 - 12, ty - 30); ctx.lineTo(x - w / 2 + 12, ty - 30); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffe1a0';
    ctx.fillRect(x - 13, ty - 38, 26, 30);
  }
  ctx.fillStyle = '#f6c453';
  ctx.beginPath(); ctx.arc(x, y - 118, 8, 0, 6.29); ctx.fill();
}

function drawTemple(ctx, lm, t) {
  const { x, y } = lm;
  ctx.fillStyle = 'rgba(40,28,16,0.35)';
  ctx.fillRect(x - 140, y + 86, 290, 16);
  ctx.fillStyle = '#a03a2c';
  ctx.fillRect(x - 130, y - 30, 260, 122);
  ctx.fillStyle = '#c2543a';
  ctx.beginPath();
  ctx.moveTo(x - 162, y - 26); ctx.lineTo(x, y - 96); ctx.lineTo(x + 162, y - 26);
  ctx.lineTo(x + 140, y - 2); ctx.lineTo(x - 140, y - 2); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f0c878';
  ctx.beginPath(); ctx.arc(x - 150, y - 40, 9, 0, 6.29); ctx.arc(x + 150, y - 40, 9, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#5a241c';
  ctx.fillRect(x - 40, y + 8, 80, 84);
  ctx.fillStyle = '#ffe9b8';
  ctx.font = 'bold 30px "Noto Serif SC", serif';
  ctx.textAlign = 'center';
  ctx.fillText('天后宫', x, y - 44);
  drawLantern(ctx, { x: x - 92, y: y + 22, phase: 1 }, t, 1.2);
  drawLantern(ctx, { x: x + 92, y: y + 22, phase: 3 }, t, 1.2);
  // Incense smoke.
  ctx.fillStyle = 'rgba(240,240,240,0.35)';
  for (let i = 0; i < 4; i++) {
    const sy = y - 6 - ((t * 22 + i * 26) % 90);
    ctx.beginPath();
    ctx.arc(x + Math.sin(t * 2 + i * 2) * 9, sy, 7 + i * 3, 0, 6.29);
    ctx.fill();
  }
}

function drawMarket(ctx, lm, t) {
  const { x, y } = lm;
  for (let i = -1; i <= 1; i++) {
    const sx = x + i * 150;
    ctx.fillStyle = 'rgba(40,28,16,0.3)';
    ctx.fillRect(sx - 62, y + 52, 132, 12);
    ctx.fillStyle = '#7a5a3c';
    ctx.fillRect(sx - 58, y - 6, 116, 60);
    ctx.fillStyle = ['#c94f4f', '#3e7cb1', '#e08a2e'][i + 1];
    ctx.beginPath();
    ctx.moveTo(sx - 72, y - 8); ctx.lineTo(sx, y - 52); ctx.lineTo(sx + 72, y - 8);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff3da';
    for (let j = 0; j < 4; j++) {
      ctx.beginPath();
      ctx.ellipse(sx - 38 + j * 26, y + 22, 11, 8, 0, 0, 6.29);
      ctx.fill();
    }
    // Steam.
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    const sy = y - 22 - ((t * 18 + i * 20 + 40) % 44);
    ctx.beginPath(); ctx.arc(sx + Math.sin(t * 3 + i) * 6, sy, 8, 0, 6.29); ctx.fill();
  }
  ctx.fillStyle = '#7a2f24';
  roundRect(ctx, x - 86, y - 108, 172, 38, 8); ctx.fill();
  ctx.fillStyle = '#ffe9b8';
  ctx.font = 'bold 25px "Noto Serif SC", serif';
  ctx.textAlign = 'center';
  ctx.fillText('鱼丸老街', x, y - 81);
}

function drawBridge(ctx, lm) {
  const { x, y } = lm;
  ctx.fillStyle = '#4e7d86';
  ctx.fillRect(x - 210, y - 52, 420, 104);
  ctx.fillStyle = '#5d9099';
  ctx.fillRect(x - 210, y - 52, 420, 16);
  ctx.strokeStyle = '#b8ab90'; ctx.lineWidth = 26;
  ctx.beginPath(); ctx.arc(x, y + 66, 150, Math.PI * 1.18, Math.PI * 1.82); ctx.stroke();
  ctx.strokeStyle = '#8f8168'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.arc(x, y + 66, 166, Math.PI * 1.2, Math.PI * 1.8); ctx.stroke();
  for (let i = -3; i <= 3; i++) {
    const a = Math.PI * 1.5 + i * 0.16;
    ctx.fillStyle = '#a2937a';
    ctx.fillRect(x + Math.cos(a) * 166 - 5, y + 66 + Math.sin(a) * 166 - 16, 10, 20);
  }
}

function drawTree(ctx, tree, t) {
  ctx.fillStyle = 'rgba(50,70,40,0.3)';
  ctx.beginPath(); ctx.ellipse(tree.x, tree.y + tree.r * 0.55, tree.r * 0.95, tree.r * 0.34, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#5a4632';
  ctx.fillRect(tree.x - 5, tree.y, 10, tree.r * 0.6);
  const sway = Math.sin(t * 0.8 + tree.seed * 9) * 2;
  ctx.fillStyle = '#446f3e';
  ctx.beginPath(); ctx.arc(tree.x + sway, tree.y - tree.r * 0.25, tree.r, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#51824a';
  ctx.beginPath(); ctx.arc(tree.x - tree.r * 0.35 + sway, tree.y - tree.r * 0.5, tree.r * 0.62, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#5d9153';
  ctx.beginPath(); ctx.arc(tree.x + tree.r * 0.3 + sway, tree.y - tree.r * 0.62, tree.r * 0.5, 0, 6.29); ctx.fill();
}

function drawLantern(ctx, l, t, scale = 1) {
  const sway = Math.sin(t * 1.6 + l.phase) * 3;
  const x = l.x + sway, y = l.y;
  const glow = ctx.createRadialGradient(x, y, 2, x, y, 42 * scale);
  glow.addColorStop(0, 'rgba(255,180,80,0.4)');
  glow.addColorStop(1, 'rgba(255,180,80,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(x, y, 42 * scale, 0, 6.29); ctx.fill();
  ctx.strokeStyle = '#4a3826'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(l.x, y - 26 * scale); ctx.lineTo(x, y - 13 * scale); ctx.stroke();
  ctx.fillStyle = '#d64541';
  ctx.beginPath(); ctx.ellipse(x, y, 13 * scale, 16 * scale, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#f6c453';
  ctx.font = `bold ${14 * scale}px "Noto Serif SC", serif`;
  ctx.textAlign = 'center';
  ctx.fillText('福', x, y + 5 * scale);
  ctx.fillRect(x - 7 * scale, y - 18 * scale, 14 * scale, 4 * scale);
  ctx.fillRect(x - 7 * scale, y + 14 * scale, 14 * scale, 4 * scale);
}

function drawJinTile(ctx, tile, t) {
  const bob = Math.sin(t * 2.6 + tile.phase) * 6;
  const glow = ctx.createRadialGradient(tile.x, tile.y + bob, 2, tile.x, tile.y + bob, 52);
  glow.addColorStop(0, 'rgba(246,196,83,0.55)');
  glow.addColorStop(1, 'rgba(246,196,83,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(tile.x, tile.y + bob, 52, 0, 6.29); ctx.fill();
  ctx.fillStyle = 'rgba(40,28,16,0.3)';
  ctx.beginPath(); ctx.ellipse(tile.x, tile.y + 30, 22, 7, 0, 0, 6.29); ctx.fill();
  ctx.save();
  ctx.translate(tile.x, tile.y + bob);
  ctx.rotate(Math.sin(t * 1.8 + tile.phase) * 0.14);
  ctx.fillStyle = '#fdf8ec';
  roundRect(ctx, -21, -28, 42, 56, 8); ctx.fill();
  ctx.strokeStyle = '#d4880f'; ctx.lineWidth = 3;
  roundRect(ctx, -21, -28, 42, 56, 8); ctx.stroke();
  ctx.fillStyle = '#d4880f';
  ctx.font = 'bold 32px "Noto Serif SC", serif';
  ctx.textAlign = 'center';
  ctx.fillText('金', 0, 12);
  ctx.restore();
}

export function drawPerson(ctx, x, y, color, phase, t, dir = 1, scale = 1) {
  const bob = Math.abs(Math.sin(t * 7 + phase)) * 3 * scale;
  ctx.fillStyle = 'rgba(40,28,16,0.32)';
  ctx.beginPath(); ctx.ellipse(x, y + 20 * scale, 15 * scale, 6 * scale, 0, 0, 6.29); ctx.fill();
  // Legs.
  ctx.strokeStyle = '#3c3a44'; ctx.lineWidth = 6 * scale; ctx.lineCap = 'round';
  const swing = Math.sin(t * 7 + phase) * 8 * scale;
  ctx.beginPath();
  ctx.moveTo(x, y + 2 * scale); ctx.lineTo(x + swing * dir, y + 19 * scale);
  ctx.moveTo(x, y + 2 * scale); ctx.lineTo(x - swing * dir, y + 19 * scale);
  ctx.stroke();
  // Body.
  ctx.fillStyle = color;
  roundRect(ctx, x - 12 * scale, y - 24 * scale - bob, 24 * scale, 30 * scale, 9 * scale); ctx.fill();
  // Arms.
  ctx.strokeStyle = color; ctx.lineWidth = 6 * scale;
  ctx.beginPath();
  ctx.moveTo(x - 11 * scale, y - 16 * scale - bob);
  ctx.lineTo(x - 17 * scale, y - 2 * scale - bob + swing * 0.5);
  ctx.moveTo(x + 11 * scale, y - 16 * scale - bob);
  ctx.lineTo(x + 17 * scale, y - 2 * scale - bob - swing * 0.5);
  ctx.stroke();
  // Head.
  ctx.fillStyle = '#f2c79b';
  ctx.beginPath(); ctx.arc(x, y - 34 * scale - bob, 11 * scale, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#33302e';
  ctx.beginPath(); ctx.arc(x, y - 38 * scale - bob, 11 * scale, Math.PI, 6.29); ctx.fill();
}

function drawPlayerNpc(ctx, p, t) {
  drawPerson(ctx, p.x, p.y, p.color, p.x * 0.01, t, 1, 1.12);
  const bounce = Math.sin(t * 3.4) * 4;
  ctx.fillStyle = '#f6c453';
  ctx.font = 'bold 30px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('!', p.x, p.y - 62 + bounce);
  ctx.font = 'bold 17px "Noto Sans SC", sans-serif';
  const tw = ctx.measureText(p.name).width + 20;
  ctx.fillStyle = 'rgba(30,22,14,0.72)';
  roundRect(ctx, p.x - tw / 2, p.y + 24, tw, 27, 8); ctx.fill();
  ctx.fillStyle = '#ffe9b8';
  ctx.fillText(p.name, p.x, p.y + 43);
}

function drawHero(ctx, state, t) {
  const p = state.hero;
  // Navy hoodie + orange trim, like the shop mascot.
  drawPerson(ctx, p.x, p.y, '#22355e', p.walkPhase, p.moving ? t : 0, p.dir, 1.18);
  ctx.fillStyle = '#f2762e';
  ctx.fillRect(p.x - 13, p.y - 8 - (p.moving ? Math.abs(Math.sin(t * 7 + p.walkPhase)) * 3.5 : 0), 26, 5);
  // Carried jin tiles stack above head when >0.
  if (state.jin > 0) {
    ctx.fillStyle = '#fdf8ec';
    roundRect(ctx, p.x - 11, p.y - 84 + Math.sin(t * 3) * 2, 22, 28, 5); ctx.fill();
    ctx.strokeStyle = '#d4880f'; ctx.lineWidth = 2;
    roundRect(ctx, p.x - 11, p.y - 84 + Math.sin(t * 3) * 2, 22, 28, 5); ctx.stroke();
    ctx.fillStyle = '#d4880f';
    ctx.font = 'bold 17px "Noto Serif SC", serif';
    ctx.textAlign = 'center';
    ctx.fillText('金', p.x, p.y - 64 + Math.sin(t * 3) * 2);
  }
}

function drawParticles(ctx, state) {
  for (const pt of state.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r, 0, 6.29); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// ---------------- HUD ----------------
export function drawHud(ctx, cam, state, t) {
  const { w } = cam;
  // Top-left quest card.
  ctx.fillStyle = 'rgba(24,18,12,0.78)';
  roundRect(ctx, 18, 18, 372, 146, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(246,196,83,0.55)'; ctx.lineWidth = 2;
  roundRect(ctx, 18, 18, 372, 146, 14); ctx.stroke();
  ctx.textAlign = 'left';
  ctx.fillStyle = '#f6c453';
  ctx.font = 'bold 21px "Noto Sans SC", sans-serif';
  ctx.fillText('三缺一 · 坊巷大搜罗', 38, 50);
  ctx.fillStyle = '#fff3da';
  ctx.font = '17px "Noto Sans SC", sans-serif';
  ctx.fillText(`牌友 ${state.recruited}/3    金牌 ${state.jin}/12`, 38, 80);
  ctx.fillStyle = '#e8d9b8';
  ctx.font = '15px "Noto Sans SC", sans-serif';
  wrapText(ctx, state.questText, 38, 106, 336, 20);
  // Stamina bar.
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  roundRect(ctx, 38, 140, 180, 8, 4); ctx.fill();
  ctx.fillStyle = '#7fc46a';
  roundRect(ctx, 38, 140, 180 * state.stamina, 8, 4); ctx.fill();

  drawMinimap(ctx, cam, state, t);

  // Controls hint bottom.
  ctx.fillStyle = 'rgba(24,18,12,0.62)';
  roundRect(ctx, 18, cam.h - 46, 560, 32, 9); ctx.fill();
  ctx.fillStyle = '#e8d9b8';
  ctx.font = '15px "Noto Sans SC", sans-serif';
  ctx.fillText('WASD/方向键 移动 · Shift 疾跑 · E 交谈 · 鼠标点击寻路 · M 地图', 34, cam.h - 25);

  if (state.toast && state.toast.until > t) {
    ctx.font = 'bold 24px "Noto Sans SC", sans-serif';
    const tw = ctx.measureText(state.toast.text).width + 52;
    ctx.fillStyle = 'rgba(24,18,12,0.85)';
    roundRect(ctx, w / 2 - tw / 2, 92, tw, 52, 14); ctx.fill();
    ctx.strokeStyle = '#f6c453'; ctx.stroke();
    ctx.fillStyle = '#ffe9b8';
    ctx.textAlign = 'center';
    ctx.fillText(state.toast.text, w / 2, 126);
  }
  if (state.dialog) drawDialog(ctx, cam, state.dialog);
}

function drawMinimap(ctx, cam, state, t) {
  const mw = 216, mh = 160, mx = cam.w - mw - 18, my = 18;
  ctx.fillStyle = 'rgba(24,18,12,0.78)';
  roundRect(ctx, mx - 6, my - 6, mw + 12, mh + 12, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(246,196,83,0.55)'; ctx.lineWidth = 2;
  roundRect(ctx, mx - 6, my - 6, mw + 12, mh + 12, 14); ctx.stroke();
  const sx = mw / WORLD.width, sy = mh / WORLD.height;
  ctx.fillStyle = '#6d5f49';
  ctx.fillRect(mx, my, mw, mh);
  ctx.fillStyle = '#9c8d72';
  ctx.fillRect(mx + AVENUE.x * sx, my, AVENUE.w * sx, mh);
  for (const ly of LANES_Y) ctx.fillRect(mx, my + ly * sy, mw, LANE_H * sy);
  for (const lm of LANDMARKS) {
    ctx.fillStyle = lm.id === 'haipi' ? '#f2762e' : '#d9c9a3';
    ctx.beginPath(); ctx.arc(mx + lm.x * sx, my + lm.y * sy, lm.id === 'haipi' ? 5 : 3.4, 0, 6.29); ctx.fill();
  }
  for (const tile of state.tiles) {
    if (tile.taken) continue;
    ctx.fillStyle = '#f6c453';
    ctx.fillRect(mx + tile.x * sx - 2.4, my + tile.y * sy - 2.4, 4.8, 4.8);
  }
  for (const p of state.players) {
    if (p.recruited) continue;
    ctx.fillStyle = '#ff5d7a';
    ctx.beginPath();
    ctx.arc(mx + p.x * sx, my + p.y * sy, 4.6 + Math.sin(t * 5) * 1.2, 0, 6.29);
    ctx.fill();
  }
  // Hero arrow.
  const hx = mx + state.hero.x * sx, hy = my + state.hero.y * sy;
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#22355e'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(hx, hy, 5.6, 0, 6.29); ctx.fill(); ctx.stroke();
  // Quest target ring.
  if (state.target) {
    ctx.strokeStyle = '#f6c453'; ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(mx + state.target.x * sx, my + state.target.y * sy, 9 + Math.sin(t * 4) * 2.4, 0, 6.29);
    ctx.stroke();
  }
}

function drawDialog(ctx, cam, dialog) {
  const bw = Math.min(760, cam.w - 80), bx = cam.w / 2 - bw / 2, by = cam.h - 196;
  ctx.fillStyle = 'rgba(24,18,12,0.92)';
  roundRect(ctx, bx, by, bw, 128, 16); ctx.fill();
  ctx.strokeStyle = '#f6c453'; ctx.lineWidth = 2.4;
  roundRect(ctx, bx, by, bw, 128, 16); ctx.stroke();
  ctx.fillStyle = dialog.color || '#f6c453';
  ctx.font = 'bold 23px "Noto Sans SC", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(dialog.name, bx + 30, by + 42);
  ctx.fillStyle = '#fff3da';
  ctx.font = '20px "Noto Sans SC", sans-serif';
  wrapText(ctx, dialog.text, bx + 30, by + 78, bw - 60, 28);
  ctx.fillStyle = '#cbb98f';
  ctx.font = '15px "Noto Sans SC", sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('按 E / 点击继续', bx + bw - 26, by + 112);
}

export function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  let line = '', yy = y;
  for (const ch of text) {
    if (ctx.measureText(line + ch).width > maxWidth && line) {
      ctx.fillText(line, x, yy);
      line = ch; yy += lineHeight;
    } else line += ch;
  }
  if (line) ctx.fillText(line, x, yy);
  return yy;
}
