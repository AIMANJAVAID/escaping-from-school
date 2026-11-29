import * as THREE from 'three';
import type { MaterialLibrary } from './materials';
import type { EnemyType, ItemCategory, WeaponId } from './types';

export interface EnemyRig {
  group: THREE.Group;
  head: THREE.Object3D;
  leftArm: THREE.Object3D;
  rightArm: THREE.Object3D;
  leftLeg: THREE.Object3D;
  rightLeg: THREE.Object3D;
  auraLight: THREE.PointLight;
  baseY: number;
}

export function createEnemyModel(type: EnemyType): EnemyRig {
  const group = new THREE.Group();

  if (type === 'zombie') {
    const blazerMat = new THREE.MeshStandardMaterial({
      color: 0x263138,
      roughness: 0.88,
      metalness: 0.04,
    });
    const skinMat = new THREE.MeshStandardMaterial({
      color: 0x62735f,
      roughness: 0.65,
      metalness: 0.05,
    });
    const eyeMat = new THREE.MeshStandardMaterial({
      color: 0xffdd88,
      emissive: 0xd99b26,
      emissiveIntensity: 2.0,
      roughness: 0.2,
    });
    const pantsMat = new THREE.MeshStandardMaterial({
      color: 0x1b1e22,
      roughness: 0.9,
    });

    // Legs (pivot at hip y = 0.85)
    const legGeo = new THREE.BoxGeometry(0.18, 0.82, 0.2);
    const leftLeg = new THREE.Group();
    leftLeg.position.set(-0.14, 0.85, 0);
    const lLegMesh = new THREE.Mesh(legGeo, pantsMat);
    lLegMesh.position.y = -0.41;
    lLegMesh.castShadow = true;
    leftLeg.add(lLegMesh);

    const rightLeg = new THREE.Group();
    rightLeg.position.set(0.14, 0.85, 0);
    const rLegMesh = new THREE.Mesh(legGeo, pantsMat);
    rLegMesh.position.y = -0.41;
    rLegMesh.castShadow = true;
    rightLeg.add(rLegMesh);

    // Torso (slightly hunched forward)
    const torso = new THREE.Mesh(
      new THREE.BoxGeometry(0.5, 0.72, 0.28),
      blazerMat,
    );
    torso.position.set(0, 1.22, 0.04);
    torso.rotation.x = 0.16;
    torso.castShadow = true;

    // Bloodstained shirt tie accent
    const tie = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.36, 0.04),
      new THREE.MeshStandardMaterial({ color: 0x631515, roughness: 0.7 }),
    );
    tie.position.set(0, 1.28, 0.19);
    tie.rotation.x = 0.16;

    // Head
    const head = new THREE.Group();
    head.position.set(0, 1.66, 0.14);
    const skull = new THREE.Mesh(
      new THREE.BoxGeometry(0.3, 0.32, 0.3),
      skinMat,
    );
    skull.castShadow = true;
    head.add(skull);

    const eyeGeo = new THREE.SphereGeometry(0.036, 8, 8);
    const eyeL = new THREE.Mesh(eyeGeo, eyeMat);
    eyeL.position.set(-0.07, 0.03, 0.15);
    const eyeR = new THREE.Mesh(eyeGeo, eyeMat);
    eyeR.position.set(0.07, 0.03, 0.15);
    head.add(eyeL, eyeR);

    // Outstretched zombie arms
    const armGeo = new THREE.BoxGeometry(0.14, 0.66, 0.14);
    const leftArm = new THREE.Group();
    leftArm.position.set(-0.34, 1.48, 0.06);
    const lArmMesh = new THREE.Mesh(armGeo, blazerMat);
    lArmMesh.position.y = -0.28;
    lArmMesh.rotation.x = -Math.PI / 2.2;
    const lHand = new THREE.Mesh(
      new THREE.BoxGeometry(0.11, 0.14, 0.11),
      skinMat,
    );
    lHand.position.set(0, -0.04, 0.62);
    leftArm.add(lArmMesh, lHand);

    const rightArm = new THREE.Group();
    rightArm.position.set(0.34, 1.48, 0.06);
    const rArmMesh = new THREE.Mesh(armGeo, blazerMat);
    rArmMesh.position.y = -0.28;
    rArmMesh.rotation.x = -Math.PI / 2.4;
    const rHand = new THREE.Mesh(
      new THREE.BoxGeometry(0.11, 0.14, 0.11),
      skinMat,
    );
    rHand.position.set(0, -0.04, 0.62);
    rightArm.add(rArmMesh, rHand);

    const auraLight = new THREE.PointLight(0x88aa55, 0.9, 5.5, 2);
    auraLight.position.set(0, 1.6, 0.3);

    group.add(leftLeg, rightLeg, torso, tie, head, leftArm, rightArm, auraLight);
    return { group, head, leftArm, rightArm, leftLeg, rightLeg, auraLight, baseY: 0 };
  }

  if (type === 'ghost') {
    const robeMat = new THREE.MeshStandardMaterial({
      color: 0x87c6d9,
      emissive: 0x1a566b,
      emissiveIntensity: 0.75,
      transparent: true,
      opacity: 0.68,
      roughness: 0.4,
      side: THREE.DoubleSide,
    });
    const skinMat = new THREE.MeshStandardMaterial({
      color: 0xd4eaf2,
      emissive: 0x224a59,
      emissiveIntensity: 0.6,
      transparent: true,
      opacity: 0.85,
      roughness: 0.35,
    });
    const eyeMat = new THREE.MeshStandardMaterial({
      color: 0x7df9ff,
      emissive: 0x3be8ff,
      emissiveIntensity: 3.0,
    });

    // Floating tattered gown (LatheGeometry silhouette)
    const points = [
      new THREE.Vector2(0.42, 0.25),
      new THREE.Vector2(0.32, 0.75),
      new THREE.Vector2(0.22, 1.25),
      new THREE.Vector2(0.26, 1.6),
      new THREE.Vector2(0.12, 1.72),
    ];
    const robe = new THREE.Mesh(new THREE.LatheGeometry(points, 14), robeMat);
    group.add(robe);

    const collar = new THREE.Mesh(
      new THREE.TorusGeometry(0.18, 0.04, 8, 16),
      robeMat,
    );
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 1.7;
    group.add(collar);

    const head = new THREE.Group();
    head.position.set(0, 1.92, 0.02);
    const skull = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 14, 14),
      skinMat,
    );
    skull.scale.set(0.9, 1.15, 0.95);
    const hairBun = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 10, 10),
      new THREE.MeshStandardMaterial({
        color: 0x26343d,
        transparent: true,
        opacity: 0.75,
      }),
    );
    hairBun.position.set(0, 0.14, -0.13);
    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), eyeMat);
    eyeL.position.set(-0.06, 0.02, 0.15);
    const eyeR = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), eyeMat);
    eyeR.position.set(0.06, 0.02, 0.15);
    head.add(skull, hairBun, eyeL, eyeR);

    const armGeo = new THREE.CylinderGeometry(0.045, 0.03, 0.65, 8);
    const leftArm = new THREE.Group();
    leftArm.position.set(-0.28, 1.56, 0);
    const lArmM = new THREE.Mesh(armGeo, robeMat);
    lArmM.rotation.x = -Math.PI / 2.5;
    lArmM.position.z = 0.28;
    leftArm.add(lArmM);

    const rightArm = new THREE.Group();
    rightArm.position.set(0.28, 1.56, 0);
    const rArmM = new THREE.Mesh(armGeo, robeMat);
    rArmM.rotation.x = -Math.PI / 2.5;
    rArmM.position.z = 0.28;
    rightArm.add(rArmM);

    // Dummy leg groups for consistent rig interface
    const leftLeg = new THREE.Group();
    const rightLeg = new THREE.Group();

    const auraLight = new THREE.PointLight(0x45e0ff, 1.8, 7.5, 2);
    auraLight.position.set(0, 1.65, 0.2);

    group.add(head, leftArm, rightArm, leftLeg, rightLeg, auraLight);
    return { group, head, leftArm, rightArm, leftLeg, rightLeg, auraLight, baseY: 0.15 };
  }

  if (type === 'skeleton') {
    const boneMat = new THREE.MeshStandardMaterial({
      color: 0xd9d2c3,
      roughness: 0.55,
      metalness: 0.06,
    });
    const eyeMat = new THREE.MeshStandardMaterial({
      color: 0xff6622,
      emissive: 0xff4400,
      emissiveIntensity: 2.5,
    });

    const legGeo = new THREE.CylinderGeometry(0.045, 0.038, 0.84, 8);
    const leftLeg = new THREE.Group();
    leftLeg.position.set(-0.13, 0.86, 0);
    const lLM = new THREE.Mesh(legGeo, boneMat);
    lLM.position.y = -0.42;
    lLM.castShadow = true;
    leftLeg.add(lLM);

    const rightLeg = new THREE.Group();
    rightLeg.position.set(0.13, 0.86, 0);
    const rLM = new THREE.Mesh(legGeo, boneMat);
    rLM.position.y = -0.42;
    rLM.castShadow = true;
    rightLeg.add(rLM);

    // Pelvis + Spine + 4 Ribs
    const pelvis = new THREE.Mesh(
      new THREE.BoxGeometry(0.36, 0.14, 0.18),
      boneMat,
    );
    pelvis.position.y = 0.88;
    const spine = new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.045, 0.68, 8),
      boneMat,
    );
    spine.position.y = 1.24;
    group.add(pelvis, spine);

    for (let r = 0; r < 4; r++) {
      const rib = new THREE.Mesh(
        new THREE.TorusGeometry(0.17 - r * 0.015, 0.024, 6, 14, Math.PI * 1.45),
        boneMat,
      );
      rib.rotation.x = Math.PI / 2;
      rib.rotation.z = -Math.PI * 0.22;
      rib.position.y = 1.45 - r * 0.1;
      group.add(rib);
    }

    const head = new THREE.Group();
    head.position.set(0, 1.72, 0.03);
    const skull = new THREE.Mesh(
      new THREE.SphereGeometry(0.165, 12, 12),
      boneMat,
    );
    skull.scale.set(0.92, 1.08, 1.04);
    const jaw = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.1, 0.16),
      boneMat,
    );
    jaw.position.set(0, -0.12, 0.05);
    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), eyeMat);
    eyeL.position.set(-0.058, 0.01, 0.14);
    const eyeR = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), eyeMat);
    eyeR.position.set(0.058, 0.01, 0.14);
    head.add(skull, jaw, eyeL, eyeR);

    const armGeo = new THREE.CylinderGeometry(0.035, 0.028, 0.64, 8);
    const leftArm = new THREE.Group();
    leftArm.position.set(-0.26, 1.5, 0);
    const lAM = new THREE.Mesh(armGeo, boneMat);
    lAM.position.y = -0.3;
    leftArm.add(lAM);

    const rightArm = new THREE.Group();
    rightArm.position.set(0.26, 1.5, 0);
    const rAM = new THREE.Mesh(armGeo, boneMat);
    rAM.position.y = -0.3;
    rAM.rotation.x = -Math.PI / 3;
    // Rusty lantern hanging from right skeletal hand
    const lantern = new THREE.Mesh(
      new THREE.CylinderGeometry(0.07, 0.05, 0.18, 6),
      new THREE.MeshStandardMaterial({
        color: 0xff8833,
        emissive: 0xff5500,
        emissiveIntensity: 2.2,
      }),
    );
    lantern.position.set(0, -0.52, 0.34);
    rightArm.add(rAM, lantern);

    const auraLight = new THREE.PointLight(0xff6622, 1.3, 6.5, 2);
    auraLight.position.set(0.25, 1.25, 0.45);

    group.add(leftLeg, rightLeg, head, leftArm, rightArm, auraLight);
    return { group, head, leftArm, rightArm, leftLeg, rightLeg, auraLight, baseY: 0 };
  }

  // Shadow Stalker (Tall gaunt horned horror entity)
  const darkMat = new THREE.MeshStandardMaterial({
    color: 0x0b0b0f,
    roughness: 0.45,
    metalness: 0.3,
  });
  const crimsonMat = new THREE.MeshStandardMaterial({
    color: 0xff1e2d,
    emissive: 0xff0022,
    emissiveIntensity: 3.4,
  });

  const legGeo = new THREE.CylinderGeometry(0.05, 0.03, 1.15, 8);
  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.16, 1.15, 0);
  const sLL = new THREE.Mesh(legGeo, darkMat);
  sLL.position.y = -0.57;
  leftLeg.add(sLL);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.16, 1.15, 0);
  const sRL = new THREE.Mesh(legGeo, darkMat);
  sRL.position.y = -0.57;
  rightLeg.add(sRL);

  const torso = new THREE.Mesh(
    new THREE.CylinderGeometry(0.26, 0.14, 0.92, 8),
    darkMat,
  );
  torso.position.y = 1.62;
  group.add(torso);

  // Jagged back spines
  for (let i = 0; i < 4; i++) {
    const spike = new THREE.Mesh(
      new THREE.ConeGeometry(0.04, 0.32, 5),
      darkMat,
    );
    spike.position.set(0, 1.45 + i * 0.16, -0.18);
    spike.rotation.x = -Math.PI / 3;
    group.add(spike);
  }

  const head = new THREE.Group();
  head.position.set(0, 2.22, 0.06);
  const skull = new THREE.Mesh(
    new THREE.SphereGeometry(0.17, 10, 10),
    darkMat,
  );
  skull.scale.set(0.85, 1.25, 1.1);
  const hornL = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.42, 6), darkMat);
  hornL.position.set(-0.12, 0.24, -0.02);
  hornL.rotation.z = 0.35;
  const hornR = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.42, 6), darkMat);
  hornR.position.set(0.12, 0.24, -0.02);
  hornR.rotation.z = -0.35;
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), crimsonMat);
  eyeL.position.set(-0.06, 0.03, 0.15);
  const eyeR = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), crimsonMat);
  eyeR.position.set(0.06, 0.03, 0.15);
  head.add(skull, hornL, hornR, eyeL, eyeR);

  const armGeo = new THREE.CylinderGeometry(0.04, 0.02, 0.95, 7);
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.3, 1.98, 0);
  const sLA = new THREE.Mesh(armGeo, darkMat);
  sLA.position.y = -0.46;
  leftArm.add(sLA);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.3, 1.98, 0);
  const sRA = new THREE.Mesh(armGeo, darkMat);
  sRA.position.y = -0.46;
  rightArm.add(sRA);

  const auraLight = new THREE.PointLight(0xff1122, 1.9, 8.0, 2);
  auraLight.position.set(0, 2.0, 0.25);

  group.add(leftLeg, rightLeg, head, leftArm, rightArm, auraLight);
  return { group, head, leftArm, rightArm, leftLeg, rightLeg, auraLight, baseY: 0 };
}

export function createLockerModel(
  mats: MaterialLibrary,
  canHide: boolean,
): { group: THREE.Group; doorPivot: THREE.Group } {
  const group = new THREE.Group();

  // Cabinet back, sides, top, bottom (bottom-center pivot y=0)
  const back = new THREE.Mesh(
    new THREE.BoxGeometry(0.84, 2.15, 0.06),
    mats.lockerSteel,
  );
  back.position.set(0, 1.075, -0.32);

  const sideL = new THREE.Mesh(
    new THREE.BoxGeometry(0.06, 2.15, 0.68),
    mats.lockerSteel,
  );
  sideL.position.set(-0.39, 1.075, 0);

  const sideR = new THREE.Mesh(
    new THREE.BoxGeometry(0.06, 2.15, 0.68),
    mats.lockerSteel,
  );
  sideR.position.set(0.39, 1.075, 0);

  const top = new THREE.Mesh(
    new THREE.BoxGeometry(0.84, 0.06, 0.68),
    mats.lockerSteel,
  );
  top.position.set(0, 2.12, 0);

  const shelf = new THREE.Mesh(
    new THREE.BoxGeometry(0.72, 0.04, 0.56),
    mats.rustedPipe,
  );
  shelf.position.set(0, 1.65, -0.02);

  // Hinged door pivot at left edge
  const doorPivot = new THREE.Group();
  doorPivot.position.set(-0.37, 0, 0.33);

  const doorPanel = new THREE.Mesh(
    new THREE.BoxGeometry(0.74, 2.08, 0.04),
    mats.lockerSteel,
  );
  doorPanel.position.set(0.37, 1.07, 0);
  doorPanel.castShadow = true;

  const handle = new THREE.Mesh(
    new THREE.BoxGeometry(0.04, 0.18, 0.06),
    new THREE.MeshStandardMaterial({
      color: canHide ? 0x99b388 : 0x555a60,
      metalness: 0.85,
      roughness: 0.25,
    }),
  );
  handle.position.set(0.66, 1.08, 0.04);

  // Vent louvers accent
  const ventMat = new THREE.MeshStandardMaterial({
    color: 0x0c0f12,
    roughness: 0.9,
  });
  for (let i = 0; i < 3; i++) {
    const vent = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.04, 0.05), ventMat);
    vent.position.set(0.37, 1.82 - i * 0.09, 0.01);
    doorPivot.add(vent);
  }

  doorPivot.add(doorPanel, handle);
  group.add(back, sideL, sideR, top, shelf, doorPivot);
  return { group, doorPivot };
}

export function createDoorModel(
  mats: MaterialLibrary,
  width: number,
  locked: boolean,
): {
  group: THREE.Group;
  hinge: THREE.Group;
  statusMat: THREE.MeshStandardMaterial;
} {
  const group = new THREE.Group();

  // Frame posts
  const postGeo = new THREE.BoxGeometry(0.12, 2.75, 0.24);
  const postL = new THREE.Mesh(postGeo, mats.woodDark);
  postL.position.set(-width / 2, 1.375, 0);
  const postR = new THREE.Mesh(postGeo, mats.woodDark);
  postR.position.set(width / 2, 1.375, 0);
  const header = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.24, 0.16, 0.26),
    mats.woodDark,
  );
  header.position.set(0, 2.78, 0);

  // Hinge pivot on left side
  const hinge = new THREE.Group();
  hinge.position.set(-width / 2 + 0.06, 0, 0);

  const leafW = width - 0.12;
  const leaf = new THREE.Mesh(
    new THREE.BoxGeometry(leafW, 2.68, 0.09),
    locked ? mats.doorLocked : mats.doorUnlocked,
  );
  leaf.position.set(leafW / 2, 1.34, 0);
  leaf.castShadow = true;
  leaf.receiveShadow = true;

  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xc5a253,
    metalness: 0.88,
    roughness: 0.24,
  });
  const knobF = new THREE.Mesh(
    new THREE.SphereGeometry(0.055, 10, 10),
    brassMat,
  );
  knobF.position.set(leafW - 0.14, 1.05, 0.07);
  const knobB = knobF.clone();
  knobB.position.z = -0.07;

  // Small upper glass slit
  const windowFrame = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.56, 0.11),
    mats.glassPane,
  );
  windowFrame.position.set(leafW * 0.5, 1.88, 0);

  const statusMat = new THREE.MeshStandardMaterial({
    color: locked ? 0xff2222 : 0x22dd66,
    emissive: locked ? 0xdd1111 : 0x11aa44,
    emissiveIntensity: 1.8,
  });
  const indicator = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 0.08, 0.12),
    statusMat,
  );
  indicator.position.set(leafW - 0.14, 1.24, 0);

  hinge.add(leaf, knobF, knobB, windowFrame, indicator);
  group.add(postL, postR, header, hinge);
  return { group, hinge, statusMat };
}

export function createDeskModel(mats: MaterialLibrary, messy = false): THREE.Group {
  const g = new THREE.Group();
  const legMat = mats.lockerSteel;
  const top = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.06, 0.72), mats.woodDesk);
  top.position.y = 0.76;
  top.castShadow = true;
  top.receiveShadow = true;
  g.add(top);

  const legGeo = new THREE.CylinderGeometry(0.025, 0.025, 0.74, 8);
  const offsets: [number, number][] = [
    [-0.5, -0.28],
    [0.5, -0.28],
    [-0.5, 0.28],
    [0.5, 0.28],
  ];
  offsets.forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(legGeo, legMat);
    leg.position.set(lx, 0.37, lz);
    g.add(leg);
  });

  // Attached chair behind desk
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.05, 0.44), mats.woodDark);
  seat.position.set(0, 0.45, -0.58);
  const back = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.42, 0.05), mats.woodDark);
  back.position.set(0, 0.68, -0.78);
  g.add(seat, back);

  if (messy) {
    g.rotation.z = 0.14;
    g.rotation.y += 0.35;
  }
  return g;
}

export function createBookshelfModel(mats: MaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  const frame = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 2.5, 0.55),
    mats.woodDark,
  );
  frame.position.y = 1.25;
  frame.castShadow = true;
  frame.receiveShadow = true;
  g.add(frame);

  const bookColors = [0x6e2323, 0x264436, 0x2b364d, 0x5c472b, 0x3b2a3e];
  for (let row = 0; row < 4; row++) {
    const y = 0.45 + row * 0.52;
    for (let b = 0; b < 9; b++) {
      const h = 0.26 + ((row * 7 + b * 3) % 5) * 0.03;
      const book = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, h, 0.58),
        new THREE.MeshStandardMaterial({
          color: bookColors[(row + b) % bookColors.length],
          roughness: 0.8,
        }),
      );
      book.position.set(-1.0 + b * 0.24, y, 0);
      g.add(book);
    }
  }
  return g;
}

export function createLabBenchModel(mats: MaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  const base = new THREE.Mesh(
    new THREE.BoxGeometry(2.8, 0.88, 1.0),
    mats.woodDark,
  );
  base.position.y = 0.44;
  base.castShadow = true;
  base.receiveShadow = true;

  const slate = new THREE.Mesh(
    new THREE.BoxGeometry(2.9, 0.08, 1.08),
    new THREE.MeshStandardMaterial({ color: 0x1a1e22, roughness: 0.35, metalness: 0.2 }),
  );
  slate.position.y = 0.92;
  g.add(base, slate);

  // Glowing specimen jars
  const jarColors = [0x33ff88, 0x33ccff, 0xffaa22];
  for (let i = 0; i < 3; i++) {
    const jar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 0.34, 12),
      mats.glassPane,
    );
    jar.position.set(-0.85 + i * 0.85, 1.14, 0);
    const liquid = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.08, 0.24, 10),
      new THREE.MeshStandardMaterial({
        color: jarColors[i],
        emissive: jarColors[i],
        emissiveIntensity: 1.5,
        roughness: 0.2,
      }),
    );
    liquid.position.set(-0.85 + i * 0.85, 1.1, 0);
    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12, 0.12, 0.05, 12),
      mats.rustedPipe,
    );
    cap.position.set(-0.85 + i * 0.85, 1.32, 0);
    g.add(jar, liquid, cap);
  }
  return g;
}

export function createPickupModel(category: ItemCategory): THREE.Group {
  const g = new THREE.Group();

  if (category === 'key' || category === 'keycard') {
    const mat = new THREE.MeshStandardMaterial({
      color: category === 'keycard' ? 0x38bdf8 : 0xf2c14e,
      emissive: category === 'keycard' ? 0x0ea5e9 : 0xd99b26,
      emissiveIntensity: 1.2,
      metalness: 0.85,
      roughness: 0.2,
    });
    if (category === 'keycard') {
      const card = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.02, 0.2), mat);
      card.position.y = 0.05;
      g.add(card);
    } else {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.025, 8, 16), mat);
      ring.rotation.x = Math.PI / 2;
      ring.position.set(-0.1, 0.06, 0);
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.24, 8), mat);
      shaft.rotation.z = Math.PI / 2;
      shaft.position.set(0.08, 0.06, 0);
      const teeth = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.02, 0.06), mat);
      teeth.position.set(0.16, 0.06, 0.04);
      g.add(ring, shaft, teeth);
    }
    return g;
  }

  if (category === 'code') {
    const pad = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.03, 0.34),
      new THREE.MeshStandardMaterial({
        color: 0x1e293b,
        emissive: 0x22c55e,
        emissiveIntensity: 0.85,
        metalness: 0.6,
        roughness: 0.3,
      }),
    );
    pad.position.y = 0.04;
    const screen = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.015, 0.16),
      new THREE.MeshStandardMaterial({
        color: 0x4ade80,
        emissive: 0x22c55e,
        emissiveIntensity: 2.0,
      }),
    );
    screen.position.set(0, 0.06, -0.05);
    g.add(pad, screen);
    return g;
  }

  if (category === 'battery') {
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.075, 0.075, 0.24, 12),
      new THREE.MeshStandardMaterial({
        color: 0x1f2937,
        metalness: 0.7,
        roughness: 0.3,
      }),
    );
    body.position.y = 0.12;
    const band = new THREE.Mesh(
      new THREE.CylinderGeometry(0.078, 0.078, 0.08, 12),
      new THREE.MeshStandardMaterial({
        color: 0xfacc15,
        emissive: 0xca8a04,
        emissiveIntensity: 1.2,
      }),
    );
    band.position.y = 0.18;
    const tip = new THREE.Mesh(
      new THREE.CylinderGeometry(0.03, 0.03, 0.03, 10),
      new THREE.MeshStandardMaterial({ color: 0xe5e7eb, metalness: 0.9, roughness: 0.2 }),
    );
    tip.position.y = 0.25;
    g.add(body, band, tip);
    return g;
  }

  if (category === 'medkit') {
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(0.34, 0.14, 0.26),
      new THREE.MeshStandardMaterial({ color: 0xe5e7eb, roughness: 0.4 }),
    );
    box.position.y = 0.07;
    const crossMat = new THREE.MeshStandardMaterial({
      color: 0xdc2626,
      emissive: 0x991b1b,
      emissiveIntensity: 0.8,
    });
    const c1 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.02, 0.05), crossMat);
    c1.position.y = 0.145;
    const c2 = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.02, 0.14), crossMat);
    c2.position.y = 0.145;
    g.add(box, c1, c2);
    return g;
  }

  if (category === 'relic') {
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xffd166,
      emissive: 0xb45309,
      emissiveIntensity: 0.9,
      metalness: 0.92,
      roughness: 0.18,
    });
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.06, 12), goldMat);
    ped.position.y = 0.03;
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 12), goldMat);
    body.scale.set(0.9, 1.25, 0.9);
    body.position.y = 0.16;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 10), goldMat);
    head.position.y = 0.31;
    g.add(ped, body, head);
    return g;
  }

  if (category === 'weapon') {
    // Handled via createWeaponModel in worldBuilder
    return g;
  }

  if (category === 'ammo') {
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.14, 0.2),
      new THREE.MeshStandardMaterial({
        color: 0x365314,
        roughness: 0.65,
        metalness: 0.25,
      }),
    );
    box.position.y = 0.07;
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(0.29, 0.04, 0.21),
      new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        emissive: 0xb45309,
        emissiveIntensity: 0.9,
      }),
    );
    stripe.position.y = 0.09;
    g.add(box, stripe);
    return g;
  }

  // Clue / Lore folder
  const folder = new THREE.Mesh(
    new THREE.BoxGeometry(0.3, 0.025, 0.38),
    new THREE.MeshStandardMaterial({
      color: 0xd6c7a9,
      emissive: 0x7c5a2c,
      emissiveIntensity: 0.5,
      roughness: 0.75,
    }),
  );
  folder.position.y = 0.03;
  const seal = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.01, 0.06),
    new THREE.MeshStandardMaterial({ color: 0x991b1b }),
  );
  seal.position.set(0, 0.045, 0);
  g.add(folder, seal);
  return g;
}

export function createWeaponModel(weaponId: WeaponId): THREE.Group {
  const g = new THREE.Group();

  const gunMetal = new THREE.MeshStandardMaterial({
    color: 0x262a30,
    metalness: 0.85,
    roughness: 0.28,
  });
  const polymer = new THREE.MeshStandardMaterial({
    color: 0x16181c,
    roughness: 0.78,
    metalness: 0.08,
  });

  if (weaponId === 'axe') {
    const handle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.022, 0.026, 0.68, 10),
      new THREE.MeshStandardMaterial({ color: 0x784b2a, roughness: 0.72 }),
    );
    handle.position.y = 0.28;
    const collar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.03, 0.03, 0.09, 10),
      new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.5 }),
    );
    collar.position.y = 0.54;
    const blade = new THREE.Mesh(
      new THREE.BoxGeometry(0.028, 0.16, 0.22),
      new THREE.MeshStandardMaterial({
        color: 0xcbd5e1,
        metalness: 0.92,
        roughness: 0.2,
      }),
    );
    blade.position.set(0, 0.58, -0.09);
    const spike = new THREE.Mesh(
      new THREE.ConeGeometry(0.022, 0.1, 6),
      gunMetal,
    );
    spike.rotation.x = Math.PI / 2;
    spike.position.set(0, 0.58, 0.06);
    g.add(handle, collar, blade, spike);
    return g;
  }

  if (weaponId === 'pistol') {
    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(0.046, 0.04, 0.24),
      polymer,
    );
    frame.position.set(0, 0.05, -0.04);
    const slide = new THREE.Mesh(
      new THREE.BoxGeometry(0.048, 0.046, 0.26),
      gunMetal,
    );
    slide.position.set(0, 0.09, -0.05);
    const grip = new THREE.Mesh(
      new THREE.BoxGeometry(0.042, 0.12, 0.06),
      polymer,
    );
    grip.position.set(0, -0.02, 0.04);
    grip.rotation.x = 0.22;
    const sight = new THREE.Mesh(
      new THREE.BoxGeometry(0.012, 0.014, 0.014),
      new THREE.MeshStandardMaterial({
        color: 0x22c55e,
        emissive: 0x22c55e,
        emissiveIntensity: 1.8,
      }),
    );
    sight.position.set(0, 0.118, -0.16);
    g.add(frame, slide, grip, sight);
    return g;
  }

  if (weaponId === 'shotgun') {
    const receiver = new THREE.Mesh(
      new THREE.BoxGeometry(0.065, 0.08, 0.24),
      gunMetal,
    );
    receiver.position.set(0, 0.05, 0);
    const barrel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.018, 0.018, 0.58, 10),
      gunMetal,
    );
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.075, -0.38);
    const magTube = new THREE.Mesh(
      new THREE.CylinderGeometry(0.016, 0.016, 0.46, 10),
      gunMetal,
    );
    magTube.rotation.x = Math.PI / 2;
    magTube.position.set(0, 0.036, -0.32);
    const pump = new THREE.Mesh(
      new THREE.CylinderGeometry(0.028, 0.028, 0.18, 10),
      new THREE.MeshStandardMaterial({ color: 0x6b3f24, roughness: 0.65 }),
    );
    pump.rotation.x = Math.PI / 2;
    pump.position.set(0, 0.036, -0.28);
    const stock = new THREE.Mesh(
      new THREE.BoxGeometry(0.052, 0.095, 0.24),
      new THREE.MeshStandardMaterial({ color: 0x5c341d, roughness: 0.7 }),
    );
    stock.position.set(0, 0.01, 0.22);
    stock.rotation.x = 0.14;
    g.add(receiver, barrel, magTube, pump, stock);
    return g;
  }

  // Special Fire Gun (Hellfire Incinerator)
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xb47b35,
    metalness: 0.88,
    roughness: 0.24,
  });
  const flameCoreMat = new THREE.MeshStandardMaterial({
    color: 0xff5500,
    emissive: 0xff3b00,
    emissiveIntensity: 2.8,
    roughness: 0.2,
  });

  const body = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 0.11, 0.34),
    gunMetal,
  );
  body.position.set(0, 0.05, -0.04);

  const shroud = new THREE.Mesh(
    new THREE.CylinderGeometry(0.036, 0.042, 0.42, 12),
    brassMat,
  );
  shroud.rotation.x = Math.PI / 2;
  shroud.position.set(0, 0.06, -0.36);

  const tank = new THREE.Mesh(
    new THREE.CylinderGeometry(0.048, 0.048, 0.22, 12),
    new THREE.MeshStandardMaterial({
      color: 0xdc2626,
      metalness: 0.55,
      roughness: 0.35,
    }),
  );
  tank.rotation.x = Math.PI / 2;
  tank.position.set(0.048, -0.01, -0.14);

  const fuelGlow = new THREE.Mesh(
    new THREE.CylinderGeometry(0.032, 0.032, 0.14, 10),
    flameCoreMat,
  );
  fuelGlow.rotation.x = Math.PI / 2;
  fuelGlow.position.set(0, 0.06, -0.2);

  const igniter = new THREE.Mesh(
    new THREE.SphereGeometry(0.026, 10, 10),
    flameCoreMat,
  );
  igniter.position.set(0, 0.06, -0.58);

  const grip = new THREE.Mesh(
    new THREE.BoxGeometry(0.05, 0.13, 0.065),
    polymer,
  );
  grip.position.set(0, -0.04, 0.06);
  grip.rotation.x = 0.2;

  g.add(body, shroud, tank, fuelGlow, igniter, grip);
  return g;
}
