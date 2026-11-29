export type Difficulty = 'easy' | 'normal' | 'nightmare';

export type GamePhase =
  | 'title'
  | 'playing'
  | 'paused'
  | 'puzzle'
  | 'caught'
  | 'gameover'
  | 'victory';

export type EnemyType = 'zombie' | 'ghost' | 'skeleton' | 'stalker';

export type EnemyAIState = 'patrol' | 'investigate' | 'chase' | 'search';

export type WeaponId = 'axe' | 'pistol' | 'shotgun' | 'firegun';

export interface WeaponInfo {
  id: WeaponId;
  name: string;
  slot: number;
  unlocked: boolean;
  ammo: number; // -1 for melee infinite
  maxAmmo: number;
  huntRole: string;
}

export type ItemCategory =
  | 'key'
  | 'code'
  | 'clue'
  | 'relic'
  | 'battery'
  | 'medkit'
  | 'keycard'
  | 'weapon'
  | 'ammo';

export interface InventoryItem {
  id: string;
  name: string;
  category: ItemCategory;
  description: string;
  codeValue?: string;
}

export interface MissionDef {
  id: string;
  order: number;
  title: string;
  description: string;
  targetPos?: { x: number; y: number; z: number };
}

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  icon: string;
}

export interface LeaderboardEntry {
  id: string;
  playerName: string;
  score: number;
  difficulty: Difficulty;
  escapeSeconds: number;
  damageTaken: number;
  relicsFound: number;
  dateIso: string;
}

export interface GameSettings {
  masterVolume: number;
  muted: boolean;
  mouseSensitivity: number;
  showCompass: boolean;
  fov: number;
}

export type ActivePuzzle =
  | { type: 'breaker' }
  | { type: 'exit_keypad' }
  | { type: 'lore_note'; title: string; subtitle: string; body: string }
  | null;

export interface HudSnapshot {
  phase: GamePhase;
  difficulty: Difficulty;
  health: number;
  maxHealth: number;
  stamina: number;
  maxStamina: number;
  battery: number;
  maxBattery: number;
  flashlightOn: boolean;
  isCrouching: boolean;
  isSprinting: boolean;
  isHiding: boolean;
  noiseLevel: number; // 0..1
  dangerLevel: number; // 0..1 (proximity/chase intensity)
  powerRestored: boolean;
  timeRemaining: number; // seconds until 6:00 AM sunrise
  elapsedSeconds: number;
  score: number;
  damageHits: number;
  timesCaught: number;
  checkpointName: string;
  hasCheckpoint: boolean;
  missionsCompleted: string[];
  currentMissionIndex: number;
  currentMissionTitle: string;
  currentMissionDesc: string;
  compassAngleDeg: number | null; // relative angle to current objective
  compassDist: number | null;
  promptText: string | null;
  toastText: string | null;
  inventory: InventoryItem[];
  securityCodes: string[];
  relicsCount: number;
  cluesCount: number;
  pointerLocked: boolean;
  activePuzzle: ActivePuzzle;
  damageFlash: number; // 0..1
  jumpscareActive: boolean;
  newlyUnlockedAchievements: string[];
  weapons: WeaponInfo[];
  activeWeaponId: WeaponId;
  enemiesHunted: number;
  hitMarker: 'none' | 'hit' | 'immune' | 'kill';
}
