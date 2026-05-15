// Biome definitions — Valheim-inspired
export const BIOMES = {
  MEADOWS: {
    id: 'meadows',
    name: 'Meadows',
    color: 0x7ec850,
    grassColor: 0x5a9e3f,
    terrainHeight: [0, 4],
    terrainRoughness: 0.3,
    treeType: 'birch',
    treeDensity: 0.03,
    rockDensity: 0.01,
    resources: ['wood', 'stone', 'flint', 'raspberry', 'dandelion'],
    mobs: ['boar', 'deer', 'neck'],
    ambientColor: 0x87ceeb,
    fogColor: 0xc8e6c9,
    fogNear: 80,
    fogFar: 200,
  },
  BLACK_FOREST: {
    id: 'blackforest',
    name: 'Black Forest',
    color: 0x2d4a1e,
    grassColor: 0x1a3a12,
    terrainHeight: [2, 8],
    terrainRoughness: 0.7,
    treeType: 'pine',
    treeDensity: 0.08,
    rockDensity: 0.04,
    resources: ['wood', 'stone', 'copper', 'tin', 'thistle', 'blueberries'],
    mobs: ['greydwarf', 'skeleton', 'troll'],
    ambientColor: 0x4a6e3a,
    fogColor: 0x2a4a1a,
    fogNear: 30,
    fogFar: 120,
  },
  SWAMP: {
    id: 'swamp',
    name: 'Swamp',
    color: 0x3a4a2a,
    grassColor: 0x2a3a1a,
    terrainHeight: [-2, 3],
    terrainRoughness: 1.2,
    treeType: 'swamp',
    treeDensity: 0.05,
    rockDensity: 0.02,
    resources: ['wood', 'stone', 'iron', 'guck', 'turnip'],
    mobs: ['draugr', 'blob', 'skeleton'],
    ambientColor: 0x2a3a2a,
    fogColor: 0x1a2a1a,
    fogNear: 20,
    fogFar: 80,
  },
  MOUNTAINS: {
    id: 'mountains',
    name: 'Mountains',
    color: 0x8a8a8a,
    grassColor: 0x6a6a6a,
    terrainHeight: [10, 40],
    terrainRoughness: 1.5,
    treeType: 'fir',
    treeDensity: 0.01,
    rockDensity: 0.1,
    resources: ['stone', 'silver', 'obsidian', 'wolf_fang'],
    mobs: ['wolf', 'drake', 'golem'],
    ambientColor: 0xaaaacc,
    fogColor: 0xccccdd,
    fogNear: 40,
    fogFar: 150,
  },
  PLAINS: {
    id: 'plains',
    name: 'Plains',
    color: 0x8ab84a,
    grassColor: 0x6a9a3a,
    terrainHeight: [0, 5],
    terrainRoughness: 0.4,
    treeType: 'oak',
    treeDensity: 0.02,
    rockDensity: 0.015,
    resources: ['wood', 'stone', 'black_metal', 'barley', 'flax'],
    mobs: ['deathsquito', 'fuling', 'lox'],
    ambientColor: 0xddcc88,
    fogColor: 0xdde8bb,
    fogNear: 60,
    fogFar: 180,
  },
};

// Easing function for biome blend
export function smoothstep(t) { return t * t * (3 - 2 * t); }

// Determine biome from noise values
export function getBiome(height, moisture, temperature) {
  if (height > 30) return BIOMES.MOUNTAINS;
  if (height > 10 && temperature < 0.3) return BIOMES.MOUNTAINS;
  if (height < 0) return null; // Water

  if (moisture > 0.7 && height < 4) return BIOMES.SWAMP;
  if (temperature > 0.65 && moisture > 0.3 && moisture < 0.7) return BIOMES.PLAINS;
  if (temperature > 0.55 && moisture > 0.4) return BIOMES.BLACK_FOREST;
  return BIOMES.MEADOWS;
}

// Blend height contribution from biome
export function getBiomeHeight(x, z, noise) {
  const h = noise.fbm(x * 0.008, z * 0.008, 4, 2, 0.5);
  const moisture = noise.fbm(x * 0.01 + 100, z * 0.01 + 100, 4, 2, 0.5);
  const temp = noise.fbm(x * 0.006 + 200, z * 0.006 + 200, 3, 2, 0.5);
  const biome = getBiome(h * 20, moisture, temp);

  let baseHeight = h * 20;
  if (biome) {
    const [hMin, hMax] = biome.terrainHeight;
    const roughness = biome.terrainRoughness;
    const detail = noise.fbm(x * 0.04, z * 0.04, 3, 2, 0.5) * roughness * 2;
    baseHeight = Math.max(hMin, Math.min(hMax, baseHeight + detail));
  }
  return { height: baseHeight, biome, moisture, temperature };
}

export function getBiomeAt(x, z, noise) {
  const h = noise.fbm(x * 0.008, z * 0.008, 4, 2, 0.5);
  const moisture = noise.fbm(x * 0.01 + 100, z * 0.01 + 100, 4, 2, 0.5);
  const temp = noise.fbm(x * 0.006 + 200, z * 0.006 + 200, 3, 2, 0.5);
  return getBiome(h * 20, moisture, temp);
}
