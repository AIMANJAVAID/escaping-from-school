import * as THREE from 'three';
import type { MaterialLibrary } from './materials';
import {
  INITIAL_DOORS,
  INITIAL_PICKUPS,
  LIGHT_FIXTURES,
  LOCKERS,
  STATIC_WALLS,
  type DoorDef,
  type LockerDef,
  type PickupDef,
} from './levelData';
import {
  createBookshelfModel,
  createDeskModel,
  createDoorModel,
  createLabBenchModel,
  createLockerModel,
  createPickupModel,
  createWeaponModel,
} from './models';

export interface DoorRuntime {
  def: DoorDef;
  group: THREE.Group;
  hinge: THREE.Group;
  statusMat: THREE.MeshStandardMaterial;
  isOpen: boolean;
  openProgress: number; // 0..1
  collider: {
    minX: number;
    maxX: number;
    minZ: number;
    maxZ: number;
  };
}

export interface LockerRuntime {
  def: LockerDef;
  group: THREE.Group;
  doorPivot: THREE.Group;
  openProgress: number;
}

export interface PickupRuntime {
  def: PickupDef;
  group: THREE.Group;
  collected: boolean;
  baseY: number;
}

export interface LightRuntime {
  light: THREE.PointLight;
  bulbMat: THREE.MeshStandardMaterial;
  baseIntensity: number;
  flicker: boolean;
  emergencyOnPower: boolean;
  phase: number;
}

export interface WorldBuildResult {
  worldGroup: THREE.Group;
  doors: DoorRuntime[];
  lockers: LockerRuntime[];
  pickups: PickupRuntime[];
  lights: LightRuntime[];
  curtains: THREE.Mesh[];
  breakerPanelMesh: THREE.Group;
  breakerLedMats: THREE.MeshStandardMaterial[];
  exitKeypadPos: THREE.Vector3;
  breakerPos: THREE.Vector3;
  exitSignMat: THREE.MeshStandardMaterial;
  dustPoints: THREE.Points;
  propColliders: Array<{ minX: number; maxX: number; minZ: number; maxZ: number; minY: number; maxY: number }>;
}

export function buildSchoolWorld(
  mats: MaterialLibrary,
  isSoftwareGl: boolean,
): WorldBuildResult {
  const worldGroup = new THREE.Group();
  const propColliders: WorldBuildResult['propColliders'] = [];

  // 1. Ground Floor Slab (X: -25..23, Z: -21..27)
  const groundFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(48, 48),
    mats.floorTile,
  );
  groundFloor.rotation.x = -Math.PI / 2;
  groundFloor.position.set(-1, 0, 3);
  groundFloor.receiveShadow = true;
  worldGroup.add(groundFloor);

  // Ground Ceiling (Y = 3.8)
  const groundCeiling = new THREE.Mesh(
    new THREE.PlaneGeometry(48, 48),
    mats.ceiling,
  );
  groundCeiling.rotation.x = Math.PI / 2;
  groundCeiling.position.set(-1, 3.8, 3);
  worldGroup.add(groundCeiling);

  // 2. Basement Floor Slab (X: 30..44, Z: -24..0, Y = -4.0)
  const baseFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(14.5, 24.5),
    mats.basementFloor,
  );
  baseFloor.rotation.x = -Math.PI / 2;
  baseFloor.position.set(37, -4.0, -12);
  baseFloor.receiveShadow = true;
  worldGroup.add(baseFloor);

  const baseCeiling = new THREE.Mesh(
    new THREE.PlaneGeometry(14.5, 24.5),
    mats.ceiling,
  );
  baseCeiling.rotation.x = Math.PI / 2;
  baseCeiling.position.set(37, -0.1, -12);
  worldGroup.add(baseCeiling);

  // 3. Basement Stairwell Ramp & Steps (X: 22..30, Z: -20..-16)
  const rampLen = Math.hypot(8, 4);
  const rampMesh = new THREE.Mesh(
    new THREE.BoxGeometry(rampLen, 0.25, 4.0),
    mats.basementFloor,
  );
  rampMesh.position.set(26, -2.12, -18);
  rampMesh.rotation.z = -Math.atan2(4, 8);
  rampMesh.receiveShadow = true;
  worldGroup.add(rampMesh);

  // Visual stair treads along the ramp
  for (let s = 0; s < 16; s++) {
    const t = (s + 0.5) / 16;
    const step = new THREE.Mesh(
      new THREE.BoxGeometry(0.48, 0.14, 3.8),
      mats.rustedPipe,
    );
    step.position.set(22 + t * 8, -4.0 * t + 0.04, -18);
    worldGroup.add(step);
  }
  // Stairwell ceiling slope
  const stairCeil = new THREE.Mesh(
    new THREE.BoxGeometry(rampLen + 0.5, 0.2, 4.2),
    mats.ceiling,
  );
  stairCeil.position.set(26, 1.85, -18);
  stairCeil.rotation.z = -Math.atan2(4, 8);
  worldGroup.add(stairCeil);

  // Handrails
  for (const rz of [-19.8, -16.2]) {
    const rail = new THREE.Mesh(
      new THREE.CylinderGeometry(0.035, 0.035, rampLen, 8),
      mats.rustedPipe,
    );
    rail.position.set(26, -1.05, rz);
    rail.rotation.z = Math.PI / 2 - Math.atan2(4, 8);
    worldGroup.add(rail);
  }

  // 4. Static Walls
  for (const w of STATIC_WALLS) {
    const sx = w.maxX - w.minX;
    const sy = w.maxY - w.minY;
    const sz = w.maxZ - w.minZ;
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(sx, sy, sz),
      w.basement ? mats.basementWall : mats.corridorWall,
    );
    mesh.position.set(
      (w.minX + w.maxX) / 2,
      (w.minY + w.maxY) / 2,
      (w.minZ + w.maxZ) / 2,
    );
    mesh.castShadow = !isSoftwareGl;
    mesh.receiveShadow = true;
    worldGroup.add(mesh);
  }

  // Door lintels (wall headers above 2.85m doorways up to 3.8m)
  for (const d of INITIAL_DOORS) {
    const lintelW = d.axis === 'x' ? d.width : 0.4;
    const lintelD = d.axis === 'x' ? 0.4 : d.width;
    const lintel = new THREE.Mesh(
      new THREE.BoxGeometry(lintelW, 0.95, lintelD),
      mats.corridorWall,
    );
    lintel.position.set(d.x, d.y + 3.325, d.z);
    worldGroup.add(lintel);
  }

  // 5. Interactive Doors
  const doors: DoorRuntime[] = INITIAL_DOORS.map((def) => {
    const { group, hinge, statusMat } = createDoorModel(
      mats,
      def.width,
      def.locked,
    );
    group.position.set(def.x, def.y, def.z);
    if (def.axis === 'z') {
      group.rotation.y = Math.PI / 2;
    }
    worldGroup.add(group);

    const half = def.width / 2;
    const collider =
      def.axis === 'x'
        ? {
            minX: def.x - half,
            maxX: def.x + half,
            minZ: def.z - 0.22,
            maxZ: def.z + 0.22,
          }
        : {
            minX: def.x - 0.22,
            maxX: def.x + 0.22,
            minZ: def.z - half,
            maxZ: def.z + half,
          };

    return {
      def: { ...def },
      group,
      hinge,
      statusMat,
      isOpen: false,
      openProgress: 0,
      collider,
    };
  });

  // 6. Interactive Lockers
  const lockers: LockerRuntime[] = LOCKERS.map((def) => {
    const { group, doorPivot } = createLockerModel(mats, def.canHide);
    group.position.set(def.x, def.y, def.z);
    group.rotation.y = def.rotY;
    worldGroup.add(group);
    propColliders.push({
      minX: def.x - 0.44,
      maxX: def.x + 0.44,
      minZ: def.z - 0.44,
      maxZ: def.z + 0.44,
      minY: def.y,
      maxY: def.y + 2.2,
    });
    return { def, group, doorPivot, openProgress: 0 };
  });

  // 7. Room Props & Atmospheric Details
  const curtains: THREE.Mesh[] = [];

  // Foyer Reception Desk + Exit Sign + Keypad Terminal
  const reception = new THREE.Mesh(
    new THREE.BoxGeometry(2.8, 1.0, 0.9),
    mats.woodDark,
  );
  reception.position.set(-4.4, 0.5, 21.2);
  reception.castShadow = true;
  reception.receiveShadow = true;
  worldGroup.add(reception);
  propColliders.push({ minX: -5.8, maxX: -3.0, minZ: 20.75, maxZ: 21.65, minY: 0, maxY: 1.2 });

  // Fallen bench in Main Corridor holding Classroom Key
  const fallenBench = new THREE.Mesh(
    new THREE.BoxGeometry(1.5, 0.65, 0.55),
    mats.woodDesk,
  );
  fallenBench.position.set(-1.5, 0.325, 13.5);
  fallenBench.rotation.y = 0.22;
  worldGroup.add(fallenBench);
  propColliders.push({ minX: -2.25, maxX: -0.75, minZ: 13.1, maxZ: 13.9, minY: 0, maxY: 0.7 });

  // Neon Red EXIT sign above Main Exit Gate
  const exitSignBox = new THREE.Mesh(
    new THREE.BoxGeometry(1.4, 0.42, 0.16),
    mats.exitSignMat,
  );
  exitSignBox.position.set(0, 3.18, 25.7);
  worldGroup.add(exitSignBox);

  // Main Exit Keypad Terminal
  const exitKeypadPos = new THREE.Vector3(2.2, 1.35, 25.55);
  const keypadStand = new THREE.Mesh(
    new THREE.BoxGeometry(0.38, 0.52, 0.16),
    mats.lockerSteel,
  );
  keypadStand.position.copy(exitKeypadPos);
  const keypadScreen = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.18, 0.04),
    new THREE.MeshStandardMaterial({
      color: 0xff3333,
      emissive: 0xcc1111,
      emissiveIntensity: 1.6,
    }),
  );
  keypadScreen.position.set(2.2, 1.44, 25.46);
  worldGroup.add(keypadStand, keypadScreen);

  // Classroom 101: Chalkboard, Teacher Desk, 6 Student Desks (some messy)
  const chalkboard = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 1.5, 3.8),
    mats.chalkboard,
  );
  chalkboard.position.set(-21.72, 1.65, 12.0);
  worldGroup.add(chalkboard);

  const teacherDesk = new THREE.Mesh(
    new THREE.BoxGeometry(1.8, 0.78, 0.9),
    mats.woodDark,
  );
  teacherDesk.position.set(-19.2, 0.39, 15.0);
  worldGroup.add(teacherDesk);
  propColliders.push({ minX: -20.1, maxX: -18.3, minZ: 14.55, maxZ: 15.45, minY: 0, maxY: 0.9 });

  const studentDeskCoords: [number, number, boolean][] = [
    [-16.5, 10.0, false],
    [-13.8, 10.0, true],
    [-16.5, 12.5, true],
    [-13.8, 12.5, false],
    [-12.5, 14.2, false],
    [-14.2, 9.2, false],
  ];
  studentDeskCoords.forEach(([dx, dz, messy], idx) => {
    const desk = createDeskModel(mats, idx === 1 || idx === 2 ? messy : false);
    desk.position.set(dx, 0, dz);
    desk.rotation.y = Math.PI / 2;
    worldGroup.add(desk);
  });

  // Broken Windows & Moving Curtains along Classroom 101 & North Corridor
  const windowSpecs: [number, number, number][] = [
    [-18.5, 2.0, 17.74],
    [-14.0, 2.0, 17.74],
    [-10.0, 2.0, -19.74],
    [4.0, 2.0, -19.74],
  ];
  windowSpecs.forEach(([wx, wy, wz]) => {
    const pane = new THREE.Mesh(
      new THREE.PlaneGeometry(2.1, 1.5),
      mats.glassPane,
    );
    pane.position.set(wx, wy, wz);
    worldGroup.add(pane);

    const curtain = new THREE.Mesh(
      new THREE.PlaneGeometry(0.95, 2.2, 4, 4),
      mats.curtain,
    );
    curtain.position.set(wx + 0.72, wy - 0.25, wz + (wz > 0 ? -0.15 : 0.15));
    worldGroup.add(curtain);
    curtains.push(curtain);
  });

  // Cafeteria: Long Tables
  for (const cz of [11.5, 15.2]) {
    const tbl = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 0.78, 1.0),
      mats.woodDesk,
    );
    tbl.position.set(-6.5, 0.39, cz);
    worldGroup.add(tbl);
    propColliders.push({ minX: -8.1, maxX: -4.9, minZ: cz - 0.5, maxZ: cz + 0.5, minY: 0, maxY: 0.9 });
  }

  // Bathrooms: 3 Stall Dividers + Sink Counter
  for (let s = 0; s < 3; s++) {
    const stallWall = new THREE.Mesh(
      new THREE.BoxGeometry(0.1, 2.1, 1.6),
      mats.lockerSteel,
    );
    stallWall.position.set(3.5 + s * 1.9, 1.05, 16.5);
    worldGroup.add(stallWall);
  }
  const sinkCounter = new THREE.Mesh(
    new THREE.BoxGeometry(0.9, 0.85, 4.4),
    mats.lockerSteel,
  );
  sinkCounter.position.set(9.8, 0.425, 11.5);
  worldGroup.add(sinkCounter);
  propColliders.push({ minX: 9.35, maxX: 10.25, minZ: 9.3, maxZ: 13.7, minY: 0, maxY: 0.9 });

  // Storage Room: Shelves & Crates
  for (const sx of [13.2, 19.6]) {
    const rack = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 2.3, 4.6),
      mats.rustedPipe,
    );
    rack.position.set(sx, 1.15, 12.0);
    worldGroup.add(rack);
    propColliders.push({ minX: sx - 0.55, maxX: sx + 0.55, minZ: 9.7, maxZ: 14.3, minY: 0, maxY: 2.3 });
  }

  // Library: 4 Bookshelf Aisles + Reading Tables
  const shelfPositions: [number, number, number][] = [
    [-20.5, 0, -9.5],
    [-20.5, 0, -4.0],
    [-9.5, 0, -9.5],
    [-9.5, 0, -4.0],
    [-19.5, 0, -13.5],
    [-7.5, 0, -13.5],
  ];
  shelfPositions.forEach(([bx, by, bz]) => {
    const shelf = createBookshelfModel(mats);
    shelf.position.set(bx, by, bz);
    worldGroup.add(shelf);
    propColliders.push({
      minX: bx - 1.35,
      maxX: bx + 1.35,
      minZ: bz - 0.32,
      maxZ: bz + 0.32,
      minY: 0,
      maxY: 2.5,
    });
  });

  // Library reading tables
  for (const [tx, tz] of [
    [-14.5, -6.5],
    [-10.5, -12.0],
    [-21.2, -3.5],
    [-6.2, -1.5],
  ]) {
    const tbl = new THREE.Mesh(
      new THREE.BoxGeometry(1.8, 0.78, 1.1),
      mats.woodDark,
    );
    tbl.position.set(tx, 0.39, tz);
    worldGroup.add(tbl);
    propColliders.push({ minX: tx - 0.9, maxX: tx + 0.9, minZ: tz - 0.55, maxZ: tz + 0.55, minY: 0, maxY: 0.85 });
  }

  // Science Lab: 3 Lab Benches with Glowing Specimen Jars
  for (const [lx, lz] of [
    [15.2, -6.2],
    [19.6, -11.5],
    [13.8, -12.5],
  ]) {
    const bench = createLabBenchModel(mats);
    bench.position.set(lx, 0, lz);
    worldGroup.add(bench);
    propColliders.push({ minX: lx - 1.45, maxX: lx + 1.45, minZ: lz - 0.55, maxZ: lz + 0.55, minY: 0, maxY: 1.0 });
  }

  // Principal's Office: Executive Mahogany Desk
  const principalDesk = new THREE.Mesh(
    new THREE.BoxGeometry(4.2, 0.82, 1.25),
    mats.woodDark,
  );
  principalDesk.position.set(7.2, 0.41, -12.0);
  principalDesk.castShadow = true;
  worldGroup.add(principalDesk);
  propColliders.push({ minX: 5.1, maxX: 9.3, minZ: -12.65, maxZ: -11.35, minY: 0, maxY: 0.9 });

  // Basement Boilers & Pipes
  for (const bz of [-4.5, -10.5]) {
    const boiler = new THREE.Mesh(
      new THREE.CylinderGeometry(1.1, 1.1, 3.0, 14),
      mats.rustedPipe,
    );
    boiler.position.set(39.0, -2.5, bz);
    worldGroup.add(boiler);
    propColliders.push({ minX: 37.8, maxX: 40.2, minZ: bz - 1.2, maxZ: bz + 1.2, minY: -4, maxY: -0.5 });
  }
  const basementTable = new THREE.Mesh(
    new THREE.BoxGeometry(1.6, 0.78, 0.9),
    mats.rustedPipe,
  );
  basementTable.position.set(33.2, -3.61, -2.2);
  worldGroup.add(basementTable);

  // Interactive Circuit Breaker Panel in Basement (X: 43.65, Y: -2.4, Z: -20)
  const breakerPos = new THREE.Vector3(43.5, -2.5, -20.0);
  const breakerPanelMesh = new THREE.Group();
  breakerPanelMesh.position.copy(breakerPos);
  const panelBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 1.35, 1.1),
    mats.lockerSteel,
  );
  breakerPanelMesh.add(panelBox);
  const breakerLedMats: THREE.MeshStandardMaterial[] = [];
  for (let i = 0; i < 4; i++) {
    const ledMat = new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xdc2626,
      emissiveIntensity: 2.0,
    });
    breakerLedMats.push(ledMat);
    const led = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), ledMat);
    led.position.set(-0.18, 0.35 - i * 0.22, -0.22 + i * 0.14);
    breakerPanelMesh.add(led);
  }
  worldGroup.add(breakerPanelMesh);

  // Blood Decals across eerie zones
  const bloodCoords: [number, number, number, number][] = [
    [0.2, 0.015, 7.5, 1.6],
    [-6.5, 0.015, 13.8, 2.0],
    [6.8, 0.015, 14.5, 1.8],
    [-15.0, 0.015, -3.5, 1.7],
    [35.5, -3.98, -14.0, 2.2],
  ];
  bloodCoords.forEach(([bx, by, bz, bs]) => {
    const decal = new THREE.Mesh(
      new THREE.PlaneGeometry(bs, bs),
      mats.bloodDecal,
    );
    decal.rotation.x = -Math.PI / 2;
    decal.rotation.z = bx * 0.7;
    decal.position.set(bx, by, bz);
    worldGroup.add(decal);
  });

  // 8. Pickups
  const pickups: PickupRuntime[] = INITIAL_PICKUPS.map((def) => {
    const group =
      def.category === 'weapon' && def.weaponId
        ? createWeaponModel(def.weaponId)
        : createPickupModel(def.category);
    if (def.category === 'weapon') {
      group.scale.setScalar(1.35);
    }
    group.position.set(def.x, def.y, def.z);
    // Subtle glow light on key/code/weapon items
    if (
      def.category === 'key' ||
      def.category === 'keycard' ||
      def.category === 'code' ||
      def.category === 'weapon'
    ) {
      const glintColor =
        def.category === 'code'
          ? 0x4ade80
          : def.weaponId === 'firegun'
            ? 0xff5500
            : def.category === 'weapon'
              ? 0x38bdf8
              : 0xfacc15;
      const glint = new THREE.PointLight(glintColor, 0.9, 3.6, 2);
      glint.position.y = 0.28;
      group.add(glint);
    }
    worldGroup.add(group);
    return { def, group, collected: false, baseY: def.y };
  });

  // 9. Flickering Ceiling Lights & Emergency Power Lights
  const lights: LightRuntime[] = LIGHT_FIXTURES.map((lf, idx) => {
    const bulbMat = new THREE.MeshStandardMaterial({
      color: lf.emergencyOnPower ? 0x1e242b : lf.color,
      emissive: lf.emergencyOnPower ? 0x000000 : lf.color,
      emissiveIntensity: lf.emergencyOnPower ? 0 : 1.4,
    });
    const fixture = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 0.08, 0.26),
      bulbMat,
    );
    fixture.position.set(lf.x, lf.y + 0.08, lf.z);
    worldGroup.add(fixture);

    const light = new THREE.PointLight(
      lf.color,
      lf.emergencyOnPower ? 0 : lf.intensity,
      lf.distance,
      1.8,
    );
    light.position.set(lf.x, lf.y - 0.15, lf.z);
    worldGroup.add(light);

    return {
      light,
      bulbMat,
      baseIntensity: lf.intensity,
      flicker: lf.flicker,
      emergencyOnPower: Boolean(lf.emergencyOnPower),
      phase: idx * 1.9,
    };
  });

  // 10. Floating Midnight Dust Motes Particle System
  const moteCount = 320;
  const motePos = new Float32Array(moteCount * 3);
  for (let i = 0; i < moteCount; i++) {
    motePos[i * 3] = -23 + Math.random() * 65;
    motePos[i * 3 + 1] = -3.5 + Math.random() * 7.0;
    motePos[i * 3 + 2] = -23 + Math.random() * 48;
  }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  const moteMat = new THREE.PointsMaterial({
    color: 0x94a3b8,
    size: 0.045,
    transparent: true,
    opacity: 0.4,
    depthWrite: false,
  });
  const dustPoints = new THREE.Points(moteGeo, moteMat);
  worldGroup.add(dustPoints);

  return {
    worldGroup,
    doors,
    lockers,
    pickups,
    lights,
    curtains,
    breakerPanelMesh,
    breakerLedMats,
    exitKeypadPos,
    breakerPos,
    exitSignMat: mats.exitSignMat,
    dustPoints,
    propColliders,
  };
}
