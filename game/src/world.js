// World data for "Sanfang Qixiang: Three Missing One" — an original open-world
// exploration game set in a fictional Fuzhou-style lane district.
// The map is a hand-authored grid of lanes (fang/xiang) between old courtyard
// houses, with landmarks, collectible golden mahjong tiles ("jin"), wandering
// townsfolk, and three recruitable players for the mahjong table.

export const WORLD = { width: 3400, height: 2500 };

// Streets: the wide north-south avenue plus east-west lanes.
export const AVENUE = { x: 1580, w: 240 }; // Nanhou-style main street
export const LANES_Y = [420, 820, 1220, 1620, 2020];
export const LANE_H = 130;

// Deterministic pseudo-random so every load builds the same town.
export function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const ROOFS = ['#3d4a5c', '#46536a', '#39465a', '#4a4258', '#3a4a52'];
const WALLS = ['#e8e0cf', '#ded2ba', '#efe6d4', '#e2d6c2'];

function house(rand, x, y, w, h) {
  return {
    x, y, w, h,
    roof: ROOFS[Math.floor(rand() * ROOFS.length)],
    wall: WALLS[Math.floor(rand() * WALLS.length)],
    courtyard: rand() < 0.45,
    lanterns: 1 + Math.floor(rand() * 3),
    seed: rand(),
  };
}

// Fill the blocks between lanes with courtyard houses, leaving alleys.
export function buildHouses() {
  const rand = rng(20261225);
  const houses = [];
  const rows = [];
  let top = 90;
  for (const ly of LANES_Y) { rows.push([top, ly]); top = ly + LANE_H; }
  rows.push([top, WORLD.height - 90]);
  for (const [y0, y1] of rows) {
    for (const [x0, x1] of [[90, AVENUE.x - 40], [AVENUE.x + AVENUE.w + 40, WORLD.width - 90]]) {
      let x = x0;
      while (x < x1 - 180) {
        const w = 190 + rand() * 170;
        const h = Math.min(y1 - y0 - 26, 210 + rand() * 90);
        const y = y0 + (y1 - y0 - h) / 2;
        if (x + w <= x1) houses.push(house(rand, x, y, w, h));
        x += w + 46 + rand() * 40; // alley gap
      }
    }
  }
  return houses;
}

export const LANDMARKS = [
  { id: 'paifang', name: '坊巷牌坊', en: 'Lane Archway', x: AVENUE.x + AVENUE.w / 2, y: 300, r: 90 },
  { id: 'haipi', name: '嗨皮棋牌室', en: 'Haipi Mahjong House', x: AVENUE.x + AVENUE.w + 150, y: 1030, r: 110 },
  { id: 'banyan', name: '千年榕树', en: 'Ancient Banyan', x: 620, y: 888, r: 120 },
  { id: 'pond', name: '莲池', en: 'Lotus Pond', x: 2720, y: 620, r: 150 },
  { id: 'tower', name: '望楼', en: 'Watch Tower', x: 3000, y: 2150, r: 100 },
  { id: 'market', name: '鱼丸老街', en: 'Fishball Old Street', x: 700, y: 1688, r: 120 },
  { id: 'temple', name: '天后宫', en: 'Mazu Temple', x: 480, y: 300, r: 110 },
  { id: 'bridge', name: '石桥', en: 'Stone Bridge', x: 2560, y: 1288, r: 110 },
];

// Golden "jin" mahjong tiles scattered through the lanes (12 to collect).
export const JIN_TILES = [
  [1700, 560], [420, 480], [1150, 880], [2350, 480], [3050, 880],
  [300, 1280], [900, 1420], [1700, 1420], [2600, 1280], [560, 2080],
  [1700, 2080], [2980, 1880],
].map(([x, y], i) => ({ id: i, x, y, taken: false, phase: i * 0.7 }));

// The three players to recruit ("san que yi" — three seated, one missing).
export const PLAYERS = [
  { id: 'auntie', name: '林阿姨', en: 'Auntie Lin', x: 740, y: 902, color: '#c94f6d',
    line: '榕树下乘凉正无聊……打麻将？走走走，我带上我的茶杯！',
    hint: '听说林阿姨总在千年榕树下乘凉。' },
  { id: 'uncle', name: '陈伯', en: 'Uncle Chen', x: 2720, y: 830, color: '#3e7cb1',
    line: '莲池边的鱼今天不咬钩。搓麻将？正好换换手气！',
    hint: '陈伯常在莲池边钓鱼。' },
  { id: 'mei', name: '小梅', en: 'Mei', x: 820, y: 1696, color: '#e08a2e',
    line: '鱼丸摊刚收工！三缺一就差我？那必须到场！',
    hint: '小梅在鱼丸老街摆摊。' },
];

export function buildTownsfolk() {
  const rand = rng(777);
  const colors = ['#7a8b6f', '#9a7b4f', '#6f7a9a', '#a56a6a', '#5f8a8b', '#8b6fa5'];
  const folk = [];
  for (let i = 0; i < 26; i++) {
    const onAvenue = rand() < 0.45;
    const lane = LANES_Y[Math.floor(rand() * LANES_Y.length)];
    folk.push({
      x: onAvenue ? AVENUE.x + 30 + rand() * (AVENUE.w - 60) : 200 + rand() * (WORLD.width - 400),
      y: onAvenue ? 200 + rand() * (WORLD.height - 400) : lane + 25 + rand() * (LANE_H - 50),
      axis: onAvenue ? 'y' : 'x',
      dir: rand() < 0.5 ? 1 : -1,
      speed: 34 + rand() * 30,
      color: colors[Math.floor(rand() * colors.length)],
      phase: rand() * 6.28,
      pause: 0,
    });
  }
  return folk;
}

export function buildTrees() {
  const rand = rng(4242);
  const trees = [];
  const houses = buildHouses();
  for (let i = 0; i < 220 && trees.length < 64; i++) {
    const x = 120 + rand() * (WORLD.width - 240);
    const y = 120 + rand() * (WORLD.height - 240);
    if (x > AVENUE.x - 70 && x < AVENUE.x + AVENUE.w + 70) continue;
    if (houses.some((h) => x > h.x - 46 && x < h.x + h.w + 46 && y > h.y - 46 && y < h.y + h.h + 46)) continue;
    if (LANDMARKS.some((l) => Math.hypot(l.x - x, l.y - y) < l.r + 90)) continue;
    trees.push({ x, y, r: 26 + rand() * 30, seed: rand() });
  }
  // Avenue banyans lining the main street.
  for (let y = 260; y < WORLD.height - 200; y += 300) {
    trees.push({ x: AVENUE.x - 24, y, r: 44, seed: rand() });
    if (y + 150 < 880 || y + 150 > 1220) trees.push({ x: AVENUE.x + AVENUE.w + 24, y: y + 150, r: 44, seed: rand() });
  }
  return trees;
}

export function buildLanterns() {
  const out = [];
  for (let y = 240; y < WORLD.height - 160; y += 190) {
    out.push({ x: AVENUE.x + 26, y, phase: y * 0.01 });
    out.push({ x: AVENUE.x + AVENUE.w - 26, y: y + 95, phase: y * 0.013 });
  }
  for (const ly of LANES_Y) {
    for (let x = 320; x < WORLD.width - 200; x += 420) {
      if (x > AVENUE.x - 120 && x < AVENUE.x + AVENUE.w + 120) continue;
      out.push({ x, y: ly + 18, phase: x * 0.01 });
    }
  }
  return out;
}
