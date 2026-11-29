export const STEP = 1 / 60;
export const VIEW = { width: 1280, height: 720 };
export const TILE_W = 40;
export const TILE_H = 20;

export const WORLD = { w: 56, d: 56, h: 24 };

export const AIR = 0;
export const GRASS = 1;
export const DIRT = 2;
export const STONE = 3;
export const SAND = 4;
export const WOOD = 5;
export const PLANKS = 6;
export const LEAVES = 7;
export const CRYSTAL = 8;
export const GOLD = 9;
export const OBSIDIAN = 10;
export const LAVA = 11;
export const WATER = 12;
export const SNOW = 13;
export const FLOWER = 14;
export const CORRUPTED = 15;
export const PURIFIED = 16;
export const CHEST = 17;
export const BRICK = 18;
export const LAMP = 19;
export const TOWER = 20;
export const CRYSTALBLUE = 21;

export const BLOCKS = [
  { name: 'Air', color: null, solid: false },
  { name: 'Grass', color: '#4fa83a', solid: true },
  { name: 'Dirt', color: '#8a5a36', solid: true },
  { name: 'Stone', color: '#7b7f87', solid: true },
  { name: 'Sand', color: '#d8c27a', solid: true },
  { name: 'Wood', color: '#8b5a2b', solid: true },
  { name: 'Planks', color: '#b07a3f', solid: true },
  { name: 'Leaves', color: '#3f8a3a', solid: true },
  { name: 'Crystal', color: '#43d1e0', solid: true },
  { name: 'Gold', color: '#f2c230', solid: true },
  { name: 'Obsidian', color: '#2a1f3a', solid: true },
  { name: 'Lava', color: '#e2541c', solid: false },
  { name: 'Water', color: '#2b6fa8', solid: false },
  { name: 'Snow', color: '#eaf2fa', solid: true },
  { name: 'Flower', color: '#e25a8a', solid: false },
  { name: 'Corrupted', color: '#3a1a4a', solid: true },
  { name: 'Purified', color: '#f2c230', solid: true },
  { name: 'Chest', color: '#a06a2f', solid: true },
  { name: 'Brick', color: '#9a4a3a', solid: true },
  { name: 'Lamp', color: '#f2e08a', solid: true },
  { name: 'Tower', color: '#d4a017', solid: true },
  { name: 'CrystalBlue', color: '#6ad4ff', solid: true },
];

export const HOTBAR = [DIRT, STONE, WOOD, PLANKS, SAND, OBSIDIAN, BRICK, LEAVES, TOWER];

export const PLAYER = { w: 0.6, h: 1.8, d: 0.6, speed: 7, jump: 9, gravity: 22, reach: 7 };
export const BEST_KEY = 'skyfall-crusade-best';
export const CORRUPT_SPREAD_EVERY = 1.2;
export const CRUMBLE_TIME = 10;
export const PURIFY_RADIUS = 6;
export const TOWER_RADIUS = 9;