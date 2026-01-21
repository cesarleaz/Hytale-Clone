
export type GameState = 'menu' | 'playing' | 'settings' | 'dead' | 'load_world';
export type GameMode = 'survival' | 'creative' | 'adventure';
export type Rarity = 'common' | 'rare' | 'epic' | 'legendary';

export interface ControlBindings {
  forward: string;
  backward: string;
  left: string;
  right: string;
  jump: string;
  sprint: string;
  inventory: string;
  pause: string;
  map: string;
  chat: string;
  debug: string;
  toggleMode: string;
}

export interface DebugInfo {
  system: {
    version: string;
    config: string;
    server: string;
    assets: string;
  };
  rendering: {
    gpu: string;
    resolution: string;
    draws: string;
    chunks: string;
    fps: number;
  };
  world: {
    pos: [number, number, number];
    chunk: [number, number, number];
    biome: string;
    time: string;
    light: string;
    state: string;
  };
}

export interface GameSettings {
  renderDistance: number;
  fov: number;
  volume: number;
  mouseSensitivity: number;
  beautifulSky: boolean;
  brightness: number;
  controls: ControlBindings;
}

export interface MapMarker {
  id: string;
  x: number;
  z: number;
  label: string;
  type: 'custom' | 'death' | 'poi' | 'portal';
  color?: string;
}

export interface WorldData {
  id: string;
  name: string;
  mode: GameMode;
  seed: number;
  lastPlayed: number;
  dayDuration: number;
  nightDuration: number;
  cheatsEnabled: boolean;
  screenshot?: string;
  revealedChunks?: string[];
  markers?: MapMarker[];
  inventory?: InventoryState;
  playerPosition?: [number, number, number];
}

export enum BlockType {
  AIR = 0,
  GRASS = 1,
  DIRT = 2,
  STONE = 3,
  WOOD = 4,
  LEAVES = 5,
  BEDROCK = 6,
  WATER = 7,
  SAND = 8,
  GLASS = 9,
  DIAMOND_ORE = 10,
  COAL_ORE = 11,
  WORKBENCH = 12,
  PICKAXE_WOOD = 13,
  AXE_WOOD = 14,
  STICK = 15
}

export interface InventoryItem {
  id: string;
  type: BlockType;
  count: number;
  durability?: number;
  maxDurability?: number;
  rarity?: Rarity;
  nameOverride?: string;
  description?: string;
  flavorText?: string;
  stats?: {
    damage?: string;
    dps?: string;
    speed?: string;
    defense?: number;
    health?: number;
    attack?: number;
  };
}

export interface InventoryState {
  main: (InventoryItem | null)[];
  hotbar: (InventoryItem | null)[];
  armor: {
    head: InventoryItem | null;
    chest: InventoryItem | null;
    arms: InventoryItem | null;
    legs: InventoryItem | null;
  };
  offhand: InventoryItem | null;
}

export interface PlayerStats {
  health: number;
  maxHealth: number;
  energy: number;
  maxEnergy: number;
  mana: number;
  maxMana: number;
  defense: number;
  isOp?: boolean;
}

export interface Recipe {
  id: string;
  result: BlockType;
  resultCount: number;
  ingredients: { type: BlockType; count: number }[];
}
