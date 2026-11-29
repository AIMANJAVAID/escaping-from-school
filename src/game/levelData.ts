import type { Difficulty, EnemyType, ItemCategory, MissionDef, WeaponId } from './types';

export interface WallCollider {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  minY: number;
  maxY: number;
  basement?: boolean;
}

export interface DoorDef {
  id: string;
  label: string;
  x: number;
  y: number;
  z: number;
  width: number;
  axis: 'x' | 'z'; // 'x' means doorway spans along X (wall runs E-W); 'z' means spans along Z
  locked: boolean;
  requiredKeyId?: string;
  requiresPower?: boolean;
  isExitGate?: boolean;
}

export interface LockerDef {
  id: string;
  x: number;
  y: number;
  z: number;
  rotY: number; // facing direction (radians)
  canHide: boolean;
}

export interface PickupDef {
  id: string;
  name: string;
  category: ItemCategory;
  description: string;
  x: number;
  y: number;
  z: number;
  codeValue?: string;
  loreTitle?: string;
  loreSubtitle?: string;
  loreBody?: string;
  weaponId?: WeaponId;
  ammoWeapon?: WeaponId;
  ammoAmount?: number;
  points: number;
}

export interface LightFixtureDef {
  x: number;
  y: number;
  z: number;
  flicker: boolean;
  emergencyOnPower?: boolean;
  color: number;
  intensity: number;
  distance: number;
}

export interface EnemySpawnDef {
  id: string;
  type: EnemyType;
  minDifficulty: Difficulty;
  waypoints: Array<{ x: number; y: number; z: number }>;
  territoryCenter?: { x: number; y: number; z: number };
  territoryRadius?: number;
}

export const MISSIONS: MissionDef[] = [
  {
    id: 'm_classroom_key',
    order: 1,
    title: 'Find the Classroom Key',
    description:
      'Search the fallen bench in the main corridor to recover the Classroom 101 Key.',
    targetPos: { x: -1.6, y: 0, z: 13.5 },
  },
  {
    id: 'm_classroom_enter',
    order: 2,
    title: 'Unlock Classroom 101',
    description:
      'Head down the West Corridor, unlock Classroom 101, and collect the Library Key & Ms. Vance’s Diary.',
    targetPos: { x: -16, y: 0, z: 6 },
  },
  {
    id: 'm_library_clues',
    order: 3,
    title: 'Search the Mysterious Library',
    description:
      'Unlock the Library, evade the Skeleton Guardian, and collect the 1998 Ledger, Code Alpha & Basement Key.',
    targetPos: { x: -15, y: 0, z: -4 },
  },
  {
    id: 'm_restore_power',
    order: 4,
    title: 'Restore Basement Electricity',
    description:
      'Unlock the North-East Basement stairwell, survive the Shadow Stalker, and solve the Circuit Breaker Panel.',
    targetPos: { x: 43.2, y: -4, z: -20 },
  },
  {
    id: 'm_lab_codes',
    order: 5,
    title: 'Collect Lab Security Codes',
    description:
      'Enter the powered Science Lab to claim Security Code Beta & the Principal’s Office Key.',
    targetPos: { x: 17, y: 0, z: -6 },
  },
  {
    id: 'm_unlock_principal',
    order: 6,
    title: 'Unlock Restricted Principal’s Office',
    description:
      'Use the Principal’s Key inside the East Reception to open the restricted Principal’s Office.',
    targetPos: { x: 7, y: 0, z: -4 },
  },
  {
    id: 'm_principal_secret',
    order: 7,
    title: 'Discover the Secret of Blackwood High',
    description:
      'Search the Principal’s Desk for his Final Confession, Security Code Gamma & Master Exit Keycard.',
    targetPos: { x: 7.2, y: 0, z: -12 },
  },
  {
    id: 'm_escape_gate',
    order: 8,
    title: 'Reach the Main Exit Before Sunrise',
    description:
      'Return to the South Foyer Exit Gate, enter all 3 Security Codes into the keypad, and escape!',
    targetPos: { x: 0, y: 0, z: 25.2 },
  },
];

// Ground floor Y=0, Basement Stairwell X:[22..30], Z:[-20..-16] slopes 0 -> -4, Basement X:[30..44] Y=-4
export function getFloorY(x: number, z: number): number {
  if (x >= 30 && z >= -24.5 && z <= 0.5) {
    return -4.0;
  }
  if (x > 22 && x < 30 && z >= -20.5 && z <= -15.5) {
    const t = (x - 22) / 8.0;
    return -4.0 * t;
  }
  return 0.0;
}

const T = 0.2; // half wall thickness (wall = 0.4m thick)

function wallEW(
  x1: number,
  x2: number,
  z: number,
  minY = 0,
  maxY = 3.8,
  basement = false,
): WallCollider {
  return { minX: x1, maxX: x2, minZ: z - T, maxZ: z + T, minY, maxY, basement };
}

function wallNS(
  x: number,
  z1: number,
  z2: number,
  minY = 0,
  maxY = 3.8,
  basement = false,
): WallCollider {
  return { minX: x - T, maxX: x + T, minZ: z1, maxZ: z2, minY, maxY, basement };
}

export const STATIC_WALLS: WallCollider[] = [
  // South Foyer (X: -7..7, Z: 18..26)
  wallEW(-7, -1.6, 26),
  wallEW(1.6, 7, 26),
  wallNS(-7, 18, 26),
  wallNS(7, 18, 26),
  wallEW(-7, -2.5, 18),
  wallEW(2.5, 7, 18),

  // Main Spine Corridor (X: -2.5..2.5, Z: -16..18)
  wallNS(-2.5, 6, 18),
  wallNS(-2.5, -16, 2),
  wallNS(2.5, 6, 18),
  wallNS(2.5, -16, 2),

  // South-West Wing: Classroom 101 (-22..-10) & Cafeteria (-10..-2.5), Z: 6..18
  wallEW(-22, -2.5, 18),
  wallNS(-22, 6, 18),
  wallNS(-10, 6, 18),
  wallEW(-24, -17.2, 6), // includes corner -24..-22
  wallEW(-14.8, -7.2, 6),
  wallEW(-4.8, -2.5, 6),

  // South-East Wing: Bathrooms (2.5..11) & Storage (11..22), Z: 6..18
  wallEW(2.5, 22, 18),
  wallNS(22, 6, 18),
  wallNS(11, 6, 18),
  wallEW(2.5, 5.3, 6),
  wallEW(7.7, 14.8, 6),
  wallEW(17.2, 22, 6),

  // West & East Outer Walls
  wallNS(-24, -20, 6),
  wallNS(22, -16, 6),

  // Library (X: -24..-2.5, Z: -16..2)
  wallEW(-24, -16.2, 2),
  wallEW(-13.8, -2.5, 2),
  wallEW(-24, -16.2, -16),
  wallEW(-13.8, -2.5, -16),

  // Principal's Wing (X: 2.5..12, Z: -16..2) & Science Lab (X: 12..22, Z: -16..2)
  wallNS(12, -16, 2),
  wallEW(2.5, 5.8, 2),
  wallEW(8.2, 15.8, 2),
  wallEW(18.2, 22, 2),
  // Principal's Office divider at Z = -4
  wallEW(2.5, 5.8, -4),
  wallEW(8.2, 12, -4),
  // North wall of Principal's Office & Science Lab (Z = -16)
  wallEW(2.5, 15.8, -16),
  wallEW(18.2, 22, -16),

  // North Cross-Corridor & Stairwell Ramp (Z: -20..-16)
  wallEW(-24, 22, -20, 0, 3.8),
  wallEW(22, 30, -20, -4.0, 3.8, true),
  wallEW(22, 30, -16, -4.0, 3.8, true),
  // Basement stairwell entrance jambs at X = 22
  wallNS(22, -20, -19.2),
  wallNS(22, -16.8, -16),

  // Underground Basement (X: 30..44, Z: -24..0, Y: -4..0)
  wallNS(30, -24, -20, -4.0, 0.2, true),
  wallNS(30, -16, 0, -4.0, 0.2, true),
  wallEW(30, 44, -24, -4.0, 0.2, true),
  wallEW(30, 44, 0, -4.0, 0.2, true),
  wallNS(44, -24, 0, -4.0, 0.2, true),
  // Boiler / Breaker divider at Z = -16 (archway X: 35.8..38.2)
  wallEW(30, 35.8, -16, -4.0, 0.2, true),
  wallEW(38.2, 44, -16, -4.0, 0.2, true),
];

export const INITIAL_DOORS: DoorDef[] = [
  {
    id: 'door_classroom',
    label: 'Classroom 101',
    x: -16,
    y: 0,
    z: 6,
    width: 2.4,
    axis: 'x',
    locked: true,
    requiredKeyId: 'key_classroom',
  },
  {
    id: 'door_cafeteria',
    label: 'School Cafeteria',
    x: -6,
    y: 0,
    z: 6,
    width: 2.4,
    axis: 'x',
    locked: false,
  },
  {
    id: 'door_bathroom',
    label: 'Restrooms',
    x: 6.5,
    y: 0,
    z: 6,
    width: 2.4,
    axis: 'x',
    locked: false,
  },
  {
    id: 'door_storage',
    label: 'Supply Storage',
    x: 16,
    y: 0,
    z: 6,
    width: 2.4,
    axis: 'x',
    locked: true,
    requiredKeyId: 'key_storage',
  },
  {
    id: 'door_library',
    label: 'Blackwood Library',
    x: -15,
    y: 0,
    z: 2,
    width: 2.4,
    axis: 'x',
    locked: true,
    requiredKeyId: 'key_library',
  },
  {
    id: 'door_library_north',
    label: 'Library North Exit',
    x: -15,
    y: 0,
    z: -16,
    width: 2.4,
    axis: 'x',
    locked: true,
    requiredKeyId: 'key_library',
  },
  {
    id: 'door_reception',
    label: 'Office Reception',
    x: 7,
    y: 0,
    z: 2,
    width: 2.4,
    axis: 'x',
    locked: false,
  },
  {
    id: 'door_principal',
    label: "Principal's Office",
    x: 7,
    y: 0,
    z: -4,
    width: 2.4,
    axis: 'x',
    locked: true,
    requiredKeyId: 'key_principal',
  },
  {
    id: 'door_lab_south',
    label: 'Science Laboratory',
    x: 17,
    y: 0,
    z: 2,
    width: 2.4,
    axis: 'x',
    locked: true,
    requiresPower: true,
  },
  {
    id: 'door_lab_north',
    label: 'Science Lab North',
    x: 17,
    y: 0,
    z: -16,
    width: 2.4,
    axis: 'x',
    locked: true,
    requiresPower: true,
  },
  {
    id: 'door_basement',
    label: 'Basement Stairwell',
    x: 22,
    y: 0,
    z: -18,
    width: 2.4,
    axis: 'z',
    locked: true,
    requiredKeyId: 'key_basement',
  },
  {
    id: 'door_exit',
    label: 'Main Exit Gate',
    x: 0,
    y: 0,
    z: 26,
    width: 3.2,
    axis: 'x',
    locked: true,
    isExitGate: true,
  },
];

export const LOCKERS: LockerDef[] = [
  // Main Spine lockers (facing East/West)
  { id: 'loc_1', x: -1.9, y: 0, z: 10.0, rotY: Math.PI / 2, canHide: true },
  { id: 'loc_2', x: -1.9, y: 0, z: 8.8, rotY: Math.PI / 2, canHide: false },
  { id: 'loc_3', x: 1.9, y: 0, z: -2.5, rotY: -Math.PI / 2, canHide: true },
  { id: 'loc_4', x: 1.9, y: 0, z: -3.7, rotY: -Math.PI / 2, canHide: false },
  { id: 'loc_5', x: -1.9, y: 0, z: -9.5, rotY: Math.PI / 2, canHide: true },
  // West Corridor lockers
  { id: 'loc_6', x: -10.5, y: 0, z: 2.6, rotY: 0, canHide: true },
  { id: 'loc_7', x: -20.5, y: 0, z: 2.6, rotY: 0, canHide: true },
  // East Corridor lockers
  { id: 'loc_8', x: 11.5, y: 0, z: 2.6, rotY: 0, canHide: true },
  // North Corridor lockers
  { id: 'loc_9', x: -6.0, y: 0, z: -19.3, rotY: 0, canHide: true },
  { id: 'loc_10', x: 10.5, y: 0, z: -19.3, rotY: 0, canHide: true },
  // Basement hiding locker
  { id: 'loc_11', x: 30.8, y: -4.0, z: -8.0, rotY: Math.PI / 2, canHide: true },
];

export const INITIAL_PICKUPS: PickupDef[] = [
  // South Foyer Reception Desk - 9mm Handgun (Hunts Zombies & Skeletons)
  {
    id: 'weapon_pistol',
    name: '9mm Tactical Pistol',
    category: 'weapon',
    weaponId: 'pistol',
    ammoAmount: 16,
    description:
      'Standard security sidearm. Hunts Zombies & Skeletons (Ghosts are immune to bullets).',
    x: -4.4,
    y: 1.03,
    z: 21.2,
    points: 150,
  },
  // Main Corridor - Classroom Key
  {
    id: 'key_classroom',
    name: 'Classroom 101 Key',
    category: 'key',
    description: 'Brass key tagged "ROOM 101". Opens the West Wing classroom.',
    x: -1.5,
    y: 0.78,
    z: 13.5,
    points: 150,
  },
  // Classroom 101 Ammo
  {
    id: 'ammo_pistol_1',
    name: '9mm Ammo Box (+12)',
    category: 'ammo',
    ammoWeapon: 'pistol',
    ammoAmount: 12,
    description: '12 rounds of 9mm ammunition for the Tactical Pistol.',
    x: -16.5,
    y: 0.85,
    z: 10.0,
    points: 50,
  },
  // Cafeteria Ammo
  {
    id: 'ammo_pistol_2',
    name: '9mm Ammo Box (+12)',
    category: 'ammo',
    ammoWeapon: 'pistol',
    ammoAmount: 12,
    description: '12 rounds of 9mm ammunition for the Tactical Pistol.',
    x: -6.5,
    y: 0.85,
    z: 11.5,
    points: 50,
  },
  // Bathrooms Shotgun Shells
  {
    id: 'ammo_shotgun_1',
    name: '12-Gauge Shells (+6)',
    category: 'ammo',
    ammoWeapon: 'shotgun',
    ammoAmount: 6,
    description: '6 heavy buckshot shells for the Tactical Shotgun.',
    x: 9.8,
    y: 0.9,
    z: 12.6,
    points: 60,
  },
  // Supply Storage - Tactical Shotgun + Shells
  {
    id: 'weapon_shotgun',
    name: 'Tactical Shotgun',
    category: 'weapon',
    weaponId: 'shotgun',
    ammoAmount: 8,
    description:
      'Heavy pump shotgun. Shreds Zombies & Skeletons and staggers Shadow Stalkers.',
    x: 16.4,
    y: 0.12,
    z: 12.2,
    points: 200,
  },
  {
    id: 'ammo_shotgun_2',
    name: '12-Gauge Shells (+8)',
    category: 'ammo',
    ammoWeapon: 'shotgun',
    ammoAmount: 8,
    description: '8 heavy buckshot shells for the Tactical Shotgun.',
    x: 16.4,
    y: 0.12,
    z: 14.8,
    points: 60,
  },
  // Library - Special Fire Gun (ONLY weapon able to hunt Ghosts!)
  {
    id: 'weapon_firegun',
    name: 'Hellfire Incinerator (Fire Gun)',
    category: 'weapon',
    weaponId: 'firegun',
    ammoAmount: 12,
    description:
      'Special Fire Gun. The ONLY weapon capable of hunting & banishing the Ghost Teacher and Shadow Stalker!',
    x: -15.2,
    y: 0.85,
    z: -6.5,
    points: 300,
  },
  {
    id: 'ammo_fire_1',
    name: 'Hellfire Fuel Cells (+10)',
    category: 'ammo',
    ammoWeapon: 'firegun',
    ammoAmount: 10,
    description: '10 pressurized fire cartridges for the Special Fire Gun.',
    x: -6.2,
    y: 0.85,
    z: -1.9,
    points: 75,
  },
  {
    id: 'ammo_fire_2',
    name: 'Hellfire Fuel Cells (+12)',
    category: 'ammo',
    ammoWeapon: 'firegun',
    ammoAmount: 12,
    description: '12 pressurized fire cartridges for the Special Fire Gun.',
    x: 33.2,
    y: -2.78,
    z: -2.6,
    points: 75,
  },
  {
    id: 'ammo_fire_3',
    name: 'Hellfire Fuel Cells (+12)',
    category: 'ammo',
    ammoWeapon: 'firegun',
    ammoAmount: 12,
    description: '12 pressurized fire cartridges for the Special Fire Gun.',
    x: 15.2,
    y: 1.0,
    z: -6.6,
    points: 75,
  },
  // Classroom 101 Items
  {
    id: 'key_library',
    name: 'Library Master Key',
    category: 'key',
    description: 'Heavy iron key opening both Library doors.',
    x: -18.8,
    y: 0.85,
    z: 14.8,
    points: 150,
  },
  {
    id: 'key_storage',
    name: 'Storage Room Key',
    category: 'key',
    description: 'Small padlock key for the East Wing Supply Storage.',
    x: -12.4,
    y: 0.85,
    z: 14.2,
    points: 120,
  },
  {
    id: 'clue_1',
    name: "Ms. Vance's Diary",
    category: 'clue',
    description: 'Handwritten teacher log from October 31, 1998.',
    x: -19.6,
    y: 0.85,
    z: 15.2,
    loreTitle: "Ms. Vance's Final Entry",
    loreSubtitle: 'Classroom 101 — Oct 31, 1998 · 11:42 PM',
    loreBody:
      'The Principal locked the front gates after the assembly. He took the old Blackwood Ledger to the Library and cut the main breaker in the basement. Something wearing our students’ uniforms is walking the halls—it hunts by sound. Turn off your flashlight and step inside a locker if you hear footsteps.',
    points: 200,
  },
  {
    id: 'bat_1',
    name: 'Alkaline Battery Pack',
    category: 'battery',
    description: 'Restores +45% flashlight battery.',
    x: -14.2,
    y: 0.85,
    z: 9.2,
    points: 60,
  },
  // Cafeteria Items
  {
    id: 'med_1',
    name: 'First Aid Kit',
    category: 'medkit',
    description: 'Restores +40 Health.',
    x: -8.2,
    y: 0.85,
    z: 11.5,
    points: 75,
  },
  {
    id: 'bat_2',
    name: 'Alkaline Battery Pack',
    category: 'battery',
    description: 'Restores +45% flashlight battery.',
    x: -4.2,
    y: 0.85,
    z: 15.2,
    points: 60,
  },
  {
    id: 'relic_1',
    name: 'Golden Owl Relic I',
    category: 'relic',
    description: 'Ancient Blackwood Crest artifact hidden in the Cafeteria.',
    x: -9.0,
    y: 0.85,
    z: 16.4,
    points: 250,
  },
  // Bathrooms Items
  {
    id: 'med_2',
    name: 'First Aid Kit',
    category: 'medkit',
    description: 'Restores +40 Health.',
    x: 9.5,
    y: 0.9,
    z: 9.2,
    points: 75,
  },
  {
    id: 'bat_3',
    name: 'Alkaline Battery Pack',
    category: 'battery',
    description: 'Restores +45% flashlight battery.',
    x: 4.0,
    y: 0.9,
    z: 15.4,
    points: 60,
  },
  {
    id: 'relic_2',
    name: 'Golden Owl Relic II',
    category: 'relic',
    description: 'Hidden behind the flooded restroom stalls.',
    x: 9.6,
    y: 0.2,
    z: 16.5,
    points: 250,
  },
  // Storage Room Items
  {
    id: 'bat_4',
    name: 'Heavy Duty Battery',
    category: 'battery',
    description: 'Restores +45% flashlight battery.',
    x: 19.5,
    y: 0.9,
    z: 9.5,
    points: 60,
  },
  {
    id: 'med_3',
    name: 'Emergency Medkit',
    category: 'medkit',
    description: 'Restores +40 Health.',
    x: 13.0,
    y: 0.9,
    z: 14.5,
    points: 75,
  },
  {
    id: 'relic_3',
    name: 'Golden Owl Relic III',
    category: 'relic',
    description: 'Locked away in East Supply Storage.',
    x: 20.4,
    y: 0.9,
    z: 16.2,
    points: 250,
  },
  // Library Items
  {
    id: 'clue_2',
    name: 'The 1998 Blackwood Ledger',
    category: 'clue',
    description: 'Leather-bound occult & attendance ledger.',
    x: -14.5,
    y: 0.85,
    z: -6.5,
    loreTitle: 'The 1998 Blackwood Ledger',
    loreSubtitle: 'Library Archive — Restricted Section',
    loreBody:
      'Blackwood High was constructed above an older 19th-century sanatorium foundation. When the boiler excavation cracked the basement seal, the dark fog seeped upward. Security Codes were split into three terminals: Alpha (Library), Beta (Science Lab), and Gamma (Principal’s Vault).',
    points: 200,
  },
  {
    id: 'code_alpha',
    name: 'Security Code Alpha',
    category: 'code',
    codeValue: '739',
    description: 'Encrypted terminal chip bearing digit sequence 739.',
    x: -10.5,
    y: 0.85,
    z: -12.0,
    points: 250,
  },
  {
    id: 'key_basement',
    name: 'Basement Stairwell Key',
    category: 'key',
    description: 'Rusted steel key opening the North-East Basement stairwell.',
    x: -21.2,
    y: 0.85,
    z: -3.5,
    points: 180,
  },
  {
    id: 'relic_4',
    name: 'Golden Owl Relic IV',
    category: 'relic',
    description: 'Tucked in the shadowed North-West Library stacks.',
    x: -22.4,
    y: 0.2,
    z: -14.2,
    points: 250,
  },
  {
    id: 'bat_5',
    name: 'Alkaline Battery Pack',
    category: 'battery',
    description: 'Restores +45% flashlight battery.',
    x: -6.2,
    y: 0.85,
    z: -1.5,
    points: 60,
  },
  // Basement Items (Y = -4)
  {
    id: 'bat_6',
    name: 'Industrial Battery Cell',
    category: 'battery',
    description: 'Restores +45% flashlight battery.',
    x: 33.2,
    y: -3.15,
    z: -2.2,
    points: 60,
  },
  {
    id: 'relic_5',
    name: 'Golden Owl Relic V',
    category: 'relic',
    description: 'Hidden behind the underground boiler tanks.',
    x: 41.5,
    y: -3.8,
    z: -2.5,
    points: 250,
  },
  // Science Lab Items
  {
    id: 'code_beta',
    name: 'Security Code Beta',
    category: 'code',
    codeValue: '516',
    description: 'Lab terminal chip bearing digit sequence 516.',
    x: 15.2,
    y: 1.0,
    z: -6.2,
    points: 250,
  },
  {
    id: 'key_principal',
    name: "Principal's Office Key",
    category: 'key',
    description: 'Ornate brass keycard-key for the Principal’s Office.',
    x: 19.6,
    y: 1.0,
    z: -11.5,
    points: 200,
  },
  {
    id: 'med_4',
    name: 'Lab First Aid Kit',
    category: 'medkit',
    description: 'Restores +40 Health.',
    x: 13.8,
    y: 1.0,
    z: -12.5,
    points: 75,
  },
  // Principal's Office Items
  {
    id: 'code_gamma',
    name: 'Security Code Gamma',
    category: 'code',
    codeValue: '842',
    description: 'Executive override chip bearing digit sequence 842.',
    x: 7.2,
    y: 0.88,
    z: -12.0,
    points: 250,
  },
  {
    id: 'keycard_exit',
    name: 'Master Exit Keycard',
    category: 'keycard',
    description: 'Unlocks the Main Foyer Security Exit Gate once codes are entered.',
    x: 5.5,
    y: 0.88,
    z: -12.0,
    points: 250,
  },
  {
    id: 'clue_3',
    name: "Principal Blackwood's Confession",
    category: 'clue',
    description: 'Sealed envelope hidden inside the executive desk.',
    x: 8.8,
    y: 0.88,
    z: -12.0,
    loreTitle: "Principal Blackwood's Confession",
    loreSubtitle: "Principal's Office — Final Recording",
    loreBody:
      'I sealed the gates at midnight hoping to contain whatever escaped the basement boiler seal, sacrificing an entire school to keep the town safe. If anyone finds this—restore power, take the three security codes (739 · 516 · 842) and my Master Keycard, and run for the Main Exit before sunrise.',
    points: 250,
  },
];

export const LIGHT_FIXTURES: LightFixtureDef[] = [
  // Foyer
  { x: 0, y: 3.65, z: 22.0, flicker: true, color: 0xffe4b5, intensity: 1.8, distance: 12 },
  // Main Spine
  { x: 0, y: 3.65, z: 13.5, flicker: true, color: 0xcfe8ff, intensity: 1.7, distance: 11 },
  { x: 0, y: 3.65, z: 4.0, flicker: false, emergencyOnPower: true, color: 0xffe2a8, intensity: 1.5, distance: 12 },
  { x: 0, y: 3.65, z: -6.0, flicker: true, color: 0xc2dfff, intensity: 1.4, distance: 11 },
  { x: 0, y: 3.65, z: -17.5, flicker: false, emergencyOnPower: true, color: 0xffe2a8, intensity: 1.5, distance: 12 },
  // West Wing & Classroom 101 & Cafeteria & Library
  { x: -12, y: 3.65, z: 4.0, flicker: true, color: 0xcfe8ff, intensity: 1.4, distance: 11 },
  { x: -16, y: 3.65, z: 12.0, flicker: true, color: 0xbcd4e6, intensity: 1.5, distance: 12 },
  { x: -6.5, y: 3.65, z: 12.0, flicker: false, emergencyOnPower: true, color: 0xffd9a0, intensity: 1.4, distance: 11 },
  { x: -14, y: 3.65, z: -6.5, flicker: false, color: 0x86efac, intensity: 1.35, distance: 14 },
  { x: -18, y: 3.65, z: -13.0, flicker: true, color: 0xfde68a, intensity: 1.2, distance: 12 },
  // East Wing, Bathrooms, Storage, Lab, Principal
  { x: 12, y: 3.65, z: 4.0, flicker: true, color: 0xcfe8ff, intensity: 1.4, distance: 11 },
  { x: 6.5, y: 3.65, z: 11.5, flicker: true, color: 0x88f7b2, intensity: 1.5, distance: 11 },
  { x: 16.5, y: 3.65, z: 11.5, flicker: false, emergencyOnPower: true, color: 0xffdfb0, intensity: 1.5, distance: 11 },
  { x: 17.0, y: 3.65, z: -7.0, flicker: false, emergencyOnPower: true, color: 0x7dd3fc, intensity: 1.8, distance: 13 },
  { x: 7.2, y: 3.65, z: -10.5, flicker: false, emergencyOnPower: true, color: 0xfdba74, intensity: 1.8, distance: 12 },
  // Basement Stairwell & Underground Basement
  { x: 26, y: 1.2, z: -18.0, flicker: true, color: 0xfca5a5, intensity: 1.3, distance: 11 },
  { x: 35, y: -0.35, z: -8.0, flicker: true, color: 0xf87171, intensity: 1.4, distance: 13 },
  { x: 38, y: -0.35, z: -20.0, flicker: false, emergencyOnPower: true, color: 0x93c5fd, intensity: 1.7, distance: 13 },
];

export const ENEMY_SPAWNS: EnemySpawnDef[] = [
  {
    id: 'zombie_1',
    type: 'zombie',
    minDifficulty: 'easy',
    waypoints: [
      { x: 0, y: 0, z: 8 },
      { x: 0, y: 0, z: -8 },
      { x: 0, y: 0, z: -18 },
      { x: 12, y: 0, z: -18 },
      { x: 0, y: 0, z: -18 },
      { x: 0, y: 0, z: 4 },
      { x: -10, y: 0, z: 4 },
      { x: 0, y: 0, z: 4 },
    ],
  },
  {
    id: 'zombie_2',
    type: 'zombie',
    minDifficulty: 'easy',
    waypoints: [
      { x: -6.5, y: 0, z: 12 },
      { x: -6, y: 0, z: 4 },
      { x: 8, y: 0, z: 4 },
      { x: 6.5, y: 0, z: 12 },
      { x: 6.5, y: 0, z: 4 },
      { x: -6, y: 0, z: 4 },
    ],
  },
  {
    id: 'skeleton_1',
    type: 'skeleton',
    minDifficulty: 'easy',
    territoryCenter: { x: -14, y: 0, z: -7 },
    territoryRadius: 11,
    waypoints: [
      { x: -9, y: 0, z: -3 },
      { x: -19, y: 0, z: -3 },
      { x: -19, y: 0, z: -13 },
      { x: -9, y: 0, z: -13 },
    ],
  },
  {
    id: 'ghost_1',
    type: 'ghost',
    minDifficulty: 'easy',
    waypoints: [
      { x: -16, y: 0, z: 11 },
      { x: 0, y: 0, z: 4 },
      { x: 17, y: 0, z: -6 },
      { x: 7, y: 0, z: -10 },
      { x: -10, y: 0, z: -18 },
    ],
  },
  {
    id: 'stalker_1',
    type: 'stalker',
    minDifficulty: 'normal',
    territoryCenter: { x: 37, y: -4, z: -12 },
    territoryRadius: 13,
    waypoints: [
      { x: 33, y: -4, z: -4 },
      { x: 41, y: -4, z: -4 },
      { x: 41, y: -4, z: -20 },
      { x: 33, y: -4, z: -20 },
    ],
  },
  {
    id: 'zombie_3',
    type: 'zombie',
    minDifficulty: 'normal',
    waypoints: [
      { x: 17, y: 0, z: 4 },
      { x: 17, y: 0, z: -14 },
      { x: 17, y: 0, z: -18 },
      { x: -10, y: 0, z: -18 },
      { x: 17, y: 0, z: -18 },
    ],
  },
  {
    id: 'skeleton_2',
    type: 'skeleton',
    minDifficulty: 'nightmare',
    territoryCenter: { x: 8, y: 0, z: -10 },
    territoryRadius: 10,
    waypoints: [
      { x: 7, y: 0, z: 0 },
      { x: 7, y: 0, z: -14 },
      { x: 10, y: 0, z: -10 },
      { x: 4, y: 0, z: -10 },
    ],
  },
  {
    id: 'stalker_2',
    type: 'stalker',
    minDifficulty: 'nightmare',
    waypoints: [
      { x: 0, y: 0, z: 16 },
      { x: 0, y: 0, z: -18 },
      { x: -20, y: 0, z: -18 },
      { x: -20, y: 0, z: 4 },
      { x: 0, y: 0, z: 4 },
    ],
  },
];
