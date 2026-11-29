import * as THREE from 'three';
import { audioEngine } from './audio';
import {
  getFloorY,
  STATIC_WALLS,
  type EnemySpawnDef,
  type WallCollider,
} from './levelData';
import { createEnemyModel, type EnemyRig } from './models';
import type { Difficulty, EnemyAIState, EnemyType } from './types';
import type { DoorRuntime } from './worldBuilder';

const _dir = new THREE.Vector3();

export interface EnemyRuntime {
  id: string;
  type: EnemyType;
  rig: EnemyRig;
  pos: THREE.Vector3;
  yaw: number;
  state: EnemyAIState;
  waypoints: Array<{ x: number; y: number; z: number }>;
  waypointIndex: number;
  investigateTarget: THREE.Vector3 | null;
  stateTimer: number;
  attackCooldown: number;
  cueCooldown: number;
  teleportCooldown: number;
  territoryCenter?: THREE.Vector3;
  territoryRadius?: number;
  walkPhase: number;
  jumpscareArmed: boolean;
  hp: number;
  maxHp: number;
  alive: boolean;
  respawnTimer: number;
  hitFlashTimer: number;
  burnTimer: number;
  knockbackVel: THREE.Vector3;
}

export function resolveCircleXZ(
  pos: THREE.Vector3,
  radius: number,
  doors: DoorRuntime[],
  propColliders: Array<{ minX: number; maxX: number; minZ: number; maxZ: number; minY: number; maxY: number }>,
  yFloor: number,
): void {
  const checkBox = (
    minX: number,
    maxX: number,
    minZ: number,
    maxZ: number,
    minY: number,
    maxY: number,
  ) => {
    if (yFloor + 1.6 < minY || yFloor + 0.1 > maxY) return;
    const cx = Math.max(minX, Math.min(pos.x, maxX));
    const cz = Math.max(minZ, Math.min(pos.z, maxZ));
    const dx = pos.x - cx;
    const dz = pos.z - cz;
    const d2 = dx * dx + dz * dz;
    if (d2 < radius * radius) {
      const d = Math.sqrt(d2);
      if (d > 0.0001) {
        const push = (radius - d) / d;
        pos.x += dx * push;
        pos.z += dz * push;
      } else {
        // Inside box center fallback: push along nearest edge
        const penL = Math.abs(pos.x - minX);
        const penR = Math.abs(maxX - pos.x);
        const penT = Math.abs(pos.z - minZ);
        const penB = Math.abs(maxZ - pos.z);
        const m = Math.min(penL, penR, penT, penB);
        if (m === penL) pos.x = minX - radius;
        else if (m === penR) pos.x = maxX + radius;
        else if (m === penT) pos.z = minZ - radius;
        else pos.z = maxZ + radius;
      }
    }
  };

  for (let i = 0; i < STATIC_WALLS.length; i++) {
    const w: WallCollider = STATIC_WALLS[i];
    checkBox(w.minX, w.maxX, w.minZ, w.maxZ, w.minY, w.maxY);
  }
  for (let i = 0; i < doors.length; i++) {
    const d = doors[i];
    if (!d.isOpen && d.openProgress < 0.55) {
      checkBox(
        d.collider.minX,
        d.collider.maxX,
        d.collider.minZ,
        d.collider.maxZ,
        d.def.y,
        d.def.y + 3.0,
      );
    }
  }
  for (let i = 0; i < propColliders.length; i++) {
    const p = propColliders[i];
    checkBox(p.minX, p.maxX, p.minZ, p.maxZ, p.minY, p.maxY);
  }
}

// 2D segment vs AABB intersection for Line-of-Sight check
function segmentIntersectsRect(
  x1: number,
  z1: number,
  x2: number,
  z2: number,
  minX: number,
  maxX: number,
  minZ: number,
  maxZ: number,
): boolean {
  let t0 = 0;
  let t1 = 1;
  const dx = x2 - x1;
  const dz = z2 - z1;

  const checks: [number, number][] = [
    [-dx, x1 - minX],
    [dx, maxX - x1],
    [-dz, z1 - minZ],
    [dz, maxZ - z1],
  ];
  for (const [p, q] of checks) {
    if (Math.abs(p) < 1e-6) {
      if (q < 0) return false;
    } else {
      const r = q / p;
      if (p < 0) {
        if (r > t1) return false;
        if (r > t0) t0 = r;
      } else {
        if (r < t0) return false;
        if (r < t1) t1 = r;
      }
    }
  }
  return t0 <= t1;
}

export function hasLineOfSight(
  a: THREE.Vector3,
  b: THREE.Vector3,
  doors: DoorRuntime[],
): boolean {
  if (Math.abs(a.y - b.y) > 3.2) return false;
  const avgY = (a.y + b.y) * 0.5 + 1.0;

  for (let i = 0; i < STATIC_WALLS.length; i++) {
    const w = STATIC_WALLS[i];
    if (avgY < w.minY || avgY > w.maxY) continue;
    if (segmentIntersectsRect(a.x, a.z, b.x, b.z, w.minX, w.maxX, w.minZ, w.maxZ)) {
      return false;
    }
  }
  for (let i = 0; i < doors.length; i++) {
    const d = doors[i];
    if (!d.isOpen && d.openProgress < 0.5) {
      if (
        segmentIntersectsRect(
          a.x,
          a.z,
          b.x,
          b.z,
          d.collider.minX,
          d.collider.maxX,
          d.collider.minZ,
          d.collider.maxZ,
        )
      ) {
        return false;
      }
    }
  }
  return true;
}

export function spawnEnemies(
  spawns: EnemySpawnDef[],
  difficulty: Difficulty,
  scene: THREE.Scene,
): EnemyRuntime[] {
  const diffRank = difficulty === 'easy' ? 0 : difficulty === 'normal' ? 1 : 2;
  const result: EnemyRuntime[] = [];

  for (const sp of spawns) {
    const reqRank =
      sp.minDifficulty === 'easy' ? 0 : sp.minDifficulty === 'normal' ? 1 : 2;
    if (diffRank < reqRank) continue;

    const rig = createEnemyModel(sp.type);
    const first = sp.waypoints[0];
    const pos = new THREE.Vector3(first.x, first.y, first.z);
    rig.group.position.copy(pos);
    scene.add(rig.group);

    const baseHp =
      sp.type === 'stalker'
        ? 150
        : sp.type === 'ghost'
          ? 120
          : sp.type === 'skeleton'
            ? 100
            : 80;
    const hpMult =
      difficulty === 'easy' ? 0.8 : difficulty === 'nightmare' ? 1.25 : 1.0;
    const maxHp = Math.round(baseHp * hpMult);

    result.push({
      id: sp.id,
      type: sp.type,
      rig,
      pos,
      yaw: 0,
      state: 'patrol',
      waypoints: sp.waypoints,
      waypointIndex: 1 % sp.waypoints.length,
      investigateTarget: null,
      stateTimer: 0,
      attackCooldown: 0,
      cueCooldown: 2 + Math.random() * 5,
      teleportCooldown: 16 + Math.random() * 10,
      territoryCenter: sp.territoryCenter
        ? new THREE.Vector3(
            sp.territoryCenter.x,
            sp.territoryCenter.y,
            sp.territoryCenter.z,
          )
        : undefined,
      territoryRadius: sp.territoryRadius,
      walkPhase: Math.random() * 6,
      jumpscareArmed: true,
      hp: maxHp,
      maxHp,
      alive: true,
      respawnTimer: 0,
      hitFlashTimer: 0,
      burnTimer: 0,
      knockbackVel: new THREE.Vector3(),
    });
  }

  return result;
}

export interface EnemyTickParams {
  enemies: EnemyRuntime[];
  playerPos: THREE.Vector3;
  playerIsHiding: boolean;
  playerFlashlightOn: boolean;
  playerNoiseLevel: number; // 0..1
  difficulty: Difficulty;
  doors: DoorRuntime[];
  propColliders: Array<{ minX: number; maxX: number; minZ: number; maxZ: number; minY: number; maxY: number }>;
  dt: number;
  elapsed: number;
  onPlayerHit: (damage: number, isJumpscare: boolean) => void;
  onEnemyBurnKill: (enemy: EnemyRuntime) => void;
}

export function updateEnemies(params: EnemyTickParams): {
  dangerLevel: number;
} {
  const {
    enemies,
    playerPos,
    playerIsHiding,
    playerFlashlightOn,
    playerNoiseLevel,
    difficulty,
    doors,
    propColliders,
    dt,
    elapsed,
    onPlayerHit,
    onEnemyBurnKill,
  } = params;

  const speedMult =
    difficulty === 'easy' ? 0.82 : difficulty === 'nightmare' ? 1.24 : 1.0;
  const visionMult =
    difficulty === 'easy' ? 0.8 : difficulty === 'nightmare' ? 1.3 : 1.0;

  let maxDanger = 0;

  for (let i = 0; i < enemies.length; i++) {
    const e = enemies[i];

    if (!e.alive) {
      e.rig.group.visible = false;
      if (difficulty === 'nightmare' && e.respawnTimer > 0) {
        e.respawnTimer -= dt;
        if (e.respawnTimer <= 0) {
          const wp = e.waypoints[0];
          e.pos.set(wp.x, wp.y, wp.z);
          e.hp = e.maxHp;
          e.alive = true;
          e.burnTimer = 0;
          e.hitFlashTimer = 0;
          e.state = 'patrol';
          e.rig.group.visible = true;
        }
      }
      continue;
    }

    e.rig.group.visible = true;
    e.attackCooldown = Math.max(0, e.attackCooldown - dt);
    e.cueCooldown = Math.max(0, e.cueCooldown - dt);
    e.stateTimer = Math.max(0, e.stateTimer - dt);
    e.hitFlashTimer = Math.max(0, e.hitFlashTimer - dt);

    // Fire Gun burn damage over time
    if (e.burnTimer > 0) {
      e.burnTimer = Math.max(0, e.burnTimer - dt);
      e.hp -= 18 * dt;
      if (e.hp <= 0) {
        e.hp = 0;
        e.alive = false;
        e.rig.group.visible = false;
        e.respawnTimer = difficulty === 'nightmare' ? 45 : 0;
        onEnemyBurnKill(e);
        continue;
      }
    }

    // Apply knockback impulse
    if (e.knockbackVel.lengthSq() > 0.01) {
      e.pos.x += e.knockbackVel.x * dt;
      e.pos.z += e.knockbackVel.z * dt;
      e.knockbackVel.multiplyScalar(Math.max(0, 1 - 8 * dt));
    }

    const distToPlayer = e.pos.distanceTo(playerPos);
    const sameLevel = Math.abs(e.pos.y - playerPos.y) < 2.2;

    // Danger meter contribution
    if (sameLevel && distToPlayer < 16) {
      const prox = 1 - distToPlayer / 16;
      const chaseBoost = e.state === 'chase' ? 0.45 : 0;
      maxDanger = Math.max(maxDanger, Math.min(1, prox * 0.85 + chaseBoost));
    }

    // Periodic creature vocal cue
    if (e.cueCooldown <= 0 && distToPlayer < 22) {
      audioEngine.playEnemyCue(e.type, distToPlayer);
      e.cueCooldown = e.state === 'chase' ? 3.5 : 6.5 + Math.random() * 5;
    }

    // Ghost Teacher unexpected teleport when unseen and patrolling
    if (e.type === 'ghost') {
      e.teleportCooldown -= dt;
      if (e.teleportCooldown <= 0 && e.state !== 'chase' && distToPlayer > 8) {
        const nextIdx = Math.floor(Math.random() * e.waypoints.length);
        const wp = e.waypoints[nextIdx];
        e.pos.set(wp.x, wp.y, wp.z);
        e.waypointIndex = (nextIdx + 1) % e.waypoints.length;
        e.teleportCooldown = difficulty === 'nightmare' ? 12 : 19;
        if (e.pos.distanceTo(playerPos) < 16) {
          audioEngine.playEnemyCue('ghost', e.pos.distanceTo(playerPos));
        }
      }
    }

    // Detection logic
    const visionRange =
      (e.type === 'stalker' ? 14 : 11.5) *
      visionMult *
      (playerFlashlightOn ? 1.3 : 0.78);
    const hearingRange = (e.type === 'zombie' ? 14 : 11) * playerNoiseLevel;

    let canSeePlayer = false;
    if (!playerIsHiding && sameLevel && distToPlayer < visionRange) {
      if (hasLineOfSight(e.pos, playerPos, doors)) {
        canSeePlayer = true;
      }
    }

    // Skeleton guards its territory aggressively
    const territoryAlert =
      !playerIsHiding &&
      e.territoryCenter &&
      e.territoryRadius &&
      playerPos.distanceTo(e.territoryCenter) < e.territoryRadius &&
      hasLineOfSight(e.pos, playerPos, doors);

    if (canSeePlayer || territoryAlert) {
      e.state = 'chase';
      e.investigateTarget = e.investigateTarget ?? new THREE.Vector3();
      e.investigateTarget.copy(playerPos);
      e.stateTimer = 4.2;

      if (e.type === 'stalker' && e.jumpscareArmed && distToPlayer < 7.5) {
        e.jumpscareArmed = false;
        audioEngine.playJumpscare();
      }
    } else if (
      !playerIsHiding &&
      sameLevel &&
      playerNoiseLevel > 0.28 &&
      distToPlayer < hearingRange
    ) {
      if (e.state !== 'chase') {
        e.state = 'investigate';
        e.investigateTarget = e.investigateTarget ?? new THREE.Vector3();
        e.investigateTarget.copy(playerPos);
        e.stateTimer = 5.0;
      }
    } else if (playerIsHiding && e.state === 'chase') {
      e.state = 'search';
      e.stateTimer = 2.6;
    }

    if (e.state === 'chase' && e.stateTimer <= 0) {
      e.state = 'search';
      e.stateTimer = 3.0;
    } else if ((e.state === 'investigate' || e.state === 'search') && e.stateTimer <= 0) {
      e.state = 'patrol';
      e.jumpscareArmed = true;
    }

    // Target position selection
    let targetX = e.pos.x;
    let targetZ = e.pos.z;
    let moveSpeed = 1.65;

    if (e.state === 'chase') {
      targetX = playerPos.x;
      targetZ = playerPos.z;
      moveSpeed =
        e.type === 'stalker'
          ? 4.05
          : e.type === 'skeleton'
            ? 3.45
            : e.type === 'ghost'
              ? 3.1
              : 3.15;
    } else if (e.state === 'investigate' && e.investigateTarget) {
      targetX = e.investigateTarget.x;
      targetZ = e.investigateTarget.z;
      moveSpeed = 2.35;
    } else if (e.state === 'search' && e.investigateTarget) {
      targetX = e.investigateTarget.x + Math.sin(elapsed * 2.1 + i) * 1.6;
      targetZ = e.investigateTarget.z + Math.cos(elapsed * 2.1 + i) * 1.6;
      moveSpeed = 1.5;
    } else {
      const wp = e.waypoints[e.waypointIndex];
      targetX = wp.x;
      targetZ = wp.z;
      moveSpeed = e.type === 'ghost' ? 2.1 : 1.75;
      const distWp = Math.hypot(targetX - e.pos.x, targetZ - e.pos.z);
      if (distWp < 0.7) {
        e.waypointIndex = (e.waypointIndex + 1) % e.waypoints.length;
      }
    }

    moveSpeed *= speedMult;

    _dir.set(targetX - e.pos.x, 0, targetZ - e.pos.z);
    const len = _dir.length();
    if (len > 0.08) {
      _dir.divideScalar(len);
      e.pos.x += _dir.x * moveSpeed * dt;
      e.pos.z += _dir.z * moveSpeed * dt;

      const desiredYaw = Math.atan2(_dir.x, _dir.z);
      let diff = desiredYaw - e.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      e.yaw += diff * Math.min(1, dt * 8);
    }

    // Ghost floats through doors; physical enemies collide with walls & closed doors
    if (e.type !== 'ghost') {
      resolveCircleXZ(e.pos, 0.42, doors, propColliders, e.pos.y);
    } else {
      resolveCircleXZ(e.pos, 0.35, [], [], e.pos.y);
    }
    e.pos.y = getFloorY(e.pos.x, e.pos.z);

    // Attack player if close & not hiding
    if (!playerIsHiding && sameLevel && distToPlayer < 1.35 && e.attackCooldown <= 0) {
      const baseDmg =
        e.type === 'stalker' ? 36 : e.type === 'skeleton' ? 28 : 24;
      const dmg = Math.round(
        baseDmg *
          (difficulty === 'easy' ? 0.65 : difficulty === 'nightmare' ? 1.35 : 1.0),
      );
      e.attackCooldown = 1.6;
      onPlayerHit(dmg, e.type === 'stalker' || e.type === 'ghost');
    }

    // Procedural skeletal / shambling animation
    e.walkPhase += dt * moveSpeed * 2.8;
    const swing = Math.sin(e.walkPhase) * 0.48;
    e.rig.group.position.set(
      e.pos.x,
      e.pos.y +
        e.rig.baseY +
        (e.type === 'ghost' ? Math.sin(elapsed * 2.4 + i) * 0.14 : 0),
      e.pos.z,
    );
    e.rig.group.rotation.y = e.yaw;
    e.rig.leftLeg.rotation.x = swing;
    e.rig.rightLeg.rotation.x = -swing;

    if (e.type === 'zombie') {
      e.rig.leftArm.rotation.x = Math.sin(e.walkPhase * 0.5) * 0.15;
      e.rig.rightArm.rotation.x = -Math.sin(e.walkPhase * 0.5) * 0.15;
      e.rig.head.rotation.z = Math.sin(elapsed * 2.2 + i) * 0.12;
    } else {
      e.rig.leftArm.rotation.x = -swing * 0.6;
      e.rig.rightArm.rotation.x = swing * 0.6;
    }

    // Dynamic lighting aura intensifies during chase, hit flash, or burning
    if (e.burnTimer > 0) {
      e.rig.auraLight.color.setHex(0xff5500);
      e.rig.auraLight.intensity = 3.2 + Math.sin(elapsed * 24) * 0.8;
    } else if (e.hitFlashTimer > 0) {
      e.rig.auraLight.color.setHex(0xffffff);
      e.rig.auraLight.intensity = 3.8;
    } else {
      e.rig.auraLight.color.setHex(
        e.type === 'ghost'
          ? 0x45e0ff
          : e.type === 'stalker'
            ? 0xff1122
            : e.type === 'skeleton'
              ? 0xff6622
              : 0x88aa55,
      );
      e.rig.auraLight.intensity =
        e.state === 'chase'
          ? 2.6 + Math.sin(elapsed * 14) * 0.6
          : e.type === 'ghost'
            ? 1.5
            : 0.9;
    }
  }

  return { dangerLevel: maxDanger };
}
