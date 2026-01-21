
import { BlockType } from './types';

export const CHUNK_SIZE = 16;
export const CHUNK_HEIGHT = 128; // Standard optimized height
export const TICK_RATE = 20; // 20 ticks per second
export const GRAVITY = -24.0;
export const JUMP_FORCE = 8.5;
export const WALK_SPEED = 4.3;
export const RUN_SPEED = 6.8;

// Added missing BlockType entries (WORKBENCH, PICKAXE_WOOD, AXE_WOOD, STICK) to satisfy Record<BlockType, ...>
export const BLOCK_DATA: Record<BlockType, { name: string; hardness: number; tool: string; textures: number[] }> = {
  [BlockType.AIR]: { name: 'Air', hardness: 0, tool: 'none', textures: [0,0,0,0,0,0] },
  [BlockType.GRASS]: { name: 'Grass', hardness: 0.6, tool: 'shovel', textures: [0, 0, 1, 2, 0, 0] }, // top, bottom, sides
  [BlockType.DIRT]: { name: 'Dirt', hardness: 0.5, tool: 'shovel', textures: [2, 2, 2, 2, 2, 2] },
  [BlockType.STONE]: { name: 'Stone', hardness: 1.5, tool: 'pickaxe', textures: [3, 3, 3, 3, 3, 3] },
  [BlockType.WOOD]: { name: 'Wood', hardness: 2.0, tool: 'axe', textures: [4, 4, 5, 5, 5, 5] },
  [BlockType.LEAVES]: { name: 'Leaves', hardness: 0.2, tool: 'none', textures: [6, 6, 6, 6, 6, 6] },
  [BlockType.BEDROCK]: { name: 'Bedrock', hardness: -1, tool: 'none', textures: [7, 7, 7, 7, 7, 7] },
  [BlockType.WATER]: { name: 'Water', hardness: 0, tool: 'none', textures: [8, 8, 8, 8, 8, 8] },
  [BlockType.SAND]: { name: 'Sand', hardness: 0.5, tool: 'shovel', textures: [9, 9, 9, 9, 9, 9] },
  [BlockType.GLASS]: { name: 'Glass', hardness: 0.3, tool: 'none', textures: [10, 10, 10, 10, 10, 10] },
  [BlockType.DIAMOND_ORE]: { name: 'Diamond Ore', hardness: 3.0, tool: 'pickaxe', textures: [11, 11, 11, 11, 11, 11] },
  [BlockType.COAL_ORE]: { name: 'Coal Ore', hardness: 1.5, tool: 'pickaxe', textures: [12, 12, 12, 12, 12, 12] },
  [BlockType.WORKBENCH]: { name: 'Workbench', hardness: 2.5, tool: 'axe', textures: [13, 13, 13, 13, 13, 13] },
  [BlockType.PICKAXE_WOOD]: { name: 'Wooden Pickaxe', hardness: 0, tool: 'none', textures: [0, 0, 0, 0, 0, 0] },
  [BlockType.AXE_WOOD]: { name: 'Wooden Axe', hardness: 0, tool: 'none', textures: [0, 0, 0, 0, 0, 0] },
  [BlockType.STICK]: { name: 'Stick', hardness: 0, tool: 'none', textures: [0, 0, 0, 0, 0, 0] },
};
