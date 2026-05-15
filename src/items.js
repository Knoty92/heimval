// Item and recipe definitions — Valheim-inspired
export const ITEMS = {
  wood:       { id: 'wood',       name: 'Wood',        icon: '🪵', category: 'resource', stack: 50,  desc: 'Basic building material' },
  stone:      { id: 'stone',      name: 'Stone',       icon: '🪨', category: 'resource', stack: 50,  desc: 'Used for construction' },
  flint:      { id: 'flint',      name: 'Flint',       icon: '💎', category: 'resource', stack: 30,  desc: 'Sharp stone fragments' },
  raspberry:  { id: 'raspberry',  name: 'Raspberry',   icon: '🫐', category: 'food',    stack: 20,  desc: 'Restores 15 HP over 30s', health: 15, stamina: 5 },
  blueberries:{ id: 'blueberries',name: 'Blueberries',  icon: '🫐', category: 'food',    stack: 20,  desc: 'Restores 10 HP over 25s', health: 10, stamina: 8 },
  thistle:    { id: 'thistle',    name: 'Thistle',     icon: '🌿', category: 'resource', stack: 30,  desc: 'Spiky herb for potions' },
  dandelion:  { id: 'dandelion',  name: 'Dandelion',   icon: '🌼', category: 'resource', stack: 30,  desc: 'Bright yellow flower' },
  copper:     { id: 'copper',     name: 'Copper',      icon: '🥉', category: 'resource', stack: 30,  desc: 'Smelted copper ore' },
  tin:        { id: 'tin',        name: 'Tin',         icon: '🥫', category: 'resource', stack: 30,  desc: 'Smelted tin ore' },
  iron:       { id: 'iron',       name: 'Iron',        icon: '⚙️', category: 'resource', stack: 30,  desc: 'Smelted iron scrap' },
  silver:     { id: 'silver',     name: 'Silver',      icon: '🥈', category: 'resource', stack: 30,  desc: 'Precious silver ore' },
  black_metal:{ id: 'black_metal',name: 'Black Metal',  icon: '⬛', category: 'resource', stack: 30,  desc: 'Dark, strong metal' },
  obsidian:   { id: 'obsidian',   name: 'Obsidian',    icon: '🪨', category: 'resource', stack: 30,  desc: 'Volcanic glass shard' },
  guck:       { id: 'guck',       name: 'Guck',        icon: '🟢', category: 'resource', stack: 20,  desc: 'Green glowing substance' },
  turnip:     { id: 'turnip',     name: 'Turnip',      icon: '🥬', category: 'food',    stack: 20,  desc: 'Restores 20 HP over 40s', health: 20, stamina: 10 },
  barley:     { id: 'barley',     name: 'Barley',      icon: '🌾', category: 'resource', stack: 50,  desc: 'Grain for bread' },
  flax:       { id: 'flax',       name: 'Flax',        icon: '🌿', category: 'resource', stack: 50,  desc: 'Fibrous plant for cloth' },
  wolf_fang:  { id: 'wolf_fang',  name: 'Wolf Fang',   icon: '🦷', category: 'resource', stack: 20,  desc: 'Sharp wolf tooth' },

  // Tools
  stone_axe:  { id: 'stone_axe',  name: 'Stone Axe',   icon: '🪓', category: 'tool',    stack: 1,   desc: 'Chops trees', tool: 'axe', damage: 15 },
  stone_knife:{ id: 'stone_knife',name: 'Flint Knife',  icon: '🔪', category: 'weapon',  stack: 1,   desc: 'Basic blade', damage: 10 },
  club:       { id: 'club',       name: 'Club',        icon: '🏏', category: 'weapon',  stack: 1,   desc: 'Crude blunt weapon', damage: 20 },
  bow:        { id: 'bow',        name: 'Crude Bow',   icon: '🏹', category: 'weapon',  stack: 1,   desc: 'Ranged weapon with arrows', damage: 5 },
  arrow:      { id: 'arrow',      name: 'Wood Arrow',  icon: '➡️', category: 'ammo',    stack: 50,  desc: 'Basic arrows', damage: 15 },
  hammer:     { id: 'hammer',     name: 'Hammer',      icon: '🔨', category: 'tool',    stack: 1,   desc: 'Used for building', tool: 'build' },

  // Building pieces
  workbench:  { id: 'workbench',  name: 'Workbench',   icon: '🪚', category: 'build',   stack: 1,   desc: 'Crafting station', buildType: 'crafting' },
  campfire:   { id: 'campfire',   name: 'Campfire',    icon: '🔥', category: 'build',   stack: 1,   desc: 'Provides warmth and cooking', buildType: 'utility' },
  wall_wood:  { id: 'wall_wood',  name: 'Wood Wall',   icon: '🧱', category: 'build',   stack: 10,  desc: 'Wooden wall piece', buildType: 'structure' },
  floor_wood: { id: 'floor_wood', name: 'Wood Floor',  icon: '🟫', category: 'build',   stack: 10,  desc: 'Wooden floor piece', buildType: 'structure' },
  roof_wood:  { id: 'roof_wood',  name: 'Thatch Roof', icon: '🏠', category: 'build',   stack: 10,  desc: 'Sloped roof piece', buildType: 'structure' },
  door_wood:  { id: 'door_wood',  name: 'Wood Door',   icon: '🚪', category: 'build',   stack: 1,   desc: 'Simple door', buildType: 'structure' },
  ladder:     { id: 'ladder',     name: 'Ladder',      icon: '🪜', category: 'build',   stack: 5,   desc: 'Climbable ladder', buildType: 'structure' },
  chest:      { id: 'chest',      name: 'Chest',       icon: '📦', category: 'build',   stack: 1,   desc: 'Storage container', buildType: 'storage' },
  bed:        { id: 'bed',        name: 'Bedroll',     icon: '🛌', category: 'build',   stack: 1,   desc: 'Set spawn point', buildType: 'utility' },
};

// Crafting recipes
export const RECIPES = {
  stone_axe:  { station: 'workbench', materials: { wood: 5, stone: 4 } },
  stone_knife:{ station: 'workbench', materials: { wood: 2, flint: 4 } },
  club:       { station: 'workbench', materials: { wood: 6 } },
  bow:        { station: 'workbench', materials: { wood: 8, flint: 2 } },
  arrow:      { station: 'workbench', materials: { wood: 4, flint: 1 }, output: 20 },
  hammer:     { station: 'workbench', materials: { wood: 3, stone: 2 } },
  wall_wood:  { station: null, materials: { wood: 2 }, output: 4 },
  floor_wood: { station: null, materials: { wood: 2 }, output: 4 },
  roof_wood:  { station: null, materials: { wood: 3 }, output: 2 },
  door_wood:  { station: null, materials: { wood: 4 } },
  ladder:     { station: null, materials: { wood: 3 }, output: 2 },
  chest:      { station: null, materials: { wood: 10 } },
  bed:        { station: null, materials: { wood: 8 } },
  campfire:   { station: null, materials: { wood: 2, flint: 1 } },
  workbench:  { station: null, materials: { wood: 10 } },
};

export function getItem(id) { return ITEMS[id]; }

export function getRecipe(id) { return RECIPES[id]; }

export function canCraft(id, inventory) {
  const recipe = RECIPES[id];
  if (!recipe) return false;
  for (const [mat, qty] of Object.entries(recipe.materials)) {
    if (!inventory[mat] || inventory[mat] < qty) return false;
  }
  return true;
}
