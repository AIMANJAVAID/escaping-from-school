import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { audioEngine } from './audio';
import {
  resolveCircleXZ,
  spawnEnemies,
  updateEnemies,
  type EnemyRuntime,
} from './enemyAI';
import { ENEMY_SPAWNS, getFloorY, MISSIONS, STATIC_WALLS } from './levelData';
import { createMaterialLibrary, type MaterialLibrary } from './materials';
import { createWeaponModel } from './models';
import { getDifficultyMultiplier, unlockAchievement } from './storage';
import type {
  ActivePuzzle,
  Difficulty,
  GamePhase,
  GameSettings,
  HudSnapshot,
  InventoryItem,
  WeaponId,
  WeaponInfo,
} from './types';
import {
  buildSchoolWorld,
  type DoorRuntime,
  type LockerRuntime,
  type PickupRuntime,
  type WorldBuildResult,
} from './worldBuilder';

const _forward = new THREE.Vector3();
const _right = new THREE.Vector3();
const _move = new THREE.Vector3();
const _toTarget = new THREE.Vector3();
const _lookEuler = new THREE.Euler(0, 0, 0, 'YXZ');

interface CheckpointData {
  name: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
}

export class HorrorGameEngine {
  private container: HTMLElement;
  private onHudUpdate: (hud: HudSnapshot) => void;
  private onVictory: (hud: HudSnapshot) => void;

  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private mats!: MaterialLibrary;
  private world!: WorldBuildResult;
  private isSoftwareGl = false;

  private flashlight!: THREE.SpotLight;
  private flashlightTarget!: THREE.Object3D;
  private ambientLight!: THREE.HemisphereLight;
  private dangerLight!: THREE.PointLight;

  private enemies: EnemyRuntime[] = [];

  private frameId = 0;
  private lastTime = performance.now();
  private elapsed = 0;
  private hudSyncTimer = 0;
  private disposed = false;

  // Input state
  private heldKeys = new Set<string>();
  private pointerLocked = false;
  private draggingLook = false;
  private lastMouseX = 0;
  private lastMouseY = 0;

  // Player state
  private phase: GamePhase = 'title';
  private difficulty: Difficulty = 'normal';
  private settings: GameSettings;

  private playerPos = new THREE.Vector3(0, 0, 21.5);
  private yaw = 0;
  private pitch = 0;
  private velY = 0;
  private isGrounded = true;
  private coyoteTimer = 0;
  private eyeHeight = 1.65;
  private walkBob = 0;
  private stepDistAccum = 0;

  private health = 100;
  private maxHealth = 100;
  private stamina = 100;
  private maxStamina = 100;
  private battery = 100;
  private maxBattery = 100;
  private flashlightOn = true;
  private isCrouching = false;
  private isSprinting = false;
  private isHiding = false;
  private hidingLocker: LockerRuntime | null = null;
  private preHidePos = new THREE.Vector3();
  private preHideYaw = 0;

  private noiseLevel = 0;
  private dangerLevel = 0;
  private hitstopTimer = 0;
  private shakeIntensity = 0;
  private damageFlash = 0;
  private jumpscareTimer = 0;

  private powerRestored = false;
  private timeRemaining = 480; // 8 minutes until 6:00 AM sunrise
  private runElapsed = 0;
  private score = 0;
  private damageHits = 0;
  private timesCaught = 0;

  private checkpoint: CheckpointData = {
    name: 'South Foyer',
    x: 0,
    y: 0,
    z: 21.5,
    yaw: 0,
  };

  private inventory: InventoryItem[] = [];
  private securityCodes: string[] = [];
  private relicsCount = 0;
  private cluesCount = 0;
  private missionsCompleted: string[] = [];
  private newlyUnlockedAchievements: string[] = [];

  private activePuzzle: ActivePuzzle = null;
  private promptText: string | null = null;
  private toastText: string | null = null;
  private toastTimer = 0;
  private hoveredAction: (() => void) | null = null;

  // Combat & Weapons State
  private weaponRig!: THREE.Group;
  private weaponModels!: Record<WeaponId, THREE.Group>;
  private muzzleLight!: THREE.PointLight;
  private muzzleTimer = 0;
  private weaponCooldown = 0;
  private recoilAmount = 0;
  private swingProgress = 0;
  private mouseDownX = 0;
  private mouseDownY = 0;

  private weapons: WeaponInfo[] = [];
  private activeWeaponId: WeaponId = 'axe';
  private enemiesHunted = 0;
  private hitMarker: 'none' | 'hit' | 'immune' | 'kill' = 'none';
  private hitMarkerTimer = 0;

  private projectiles: Array<{
    mesh: THREE.Group;
    pos: THREE.Vector3;
    vel: THREE.Vector3;
    life: number;
    kind: 'fire' | 'tracer';
  }> = [];

  private particles: Array<{
    mesh: THREE.Mesh;
    vel: THREE.Vector3;
    life: number;
    maxLife: number;
  }> = [];

  constructor(
    container: HTMLElement,
    initialSettings: GameSettings,
    onHudUpdate: (hud: HudSnapshot) => void,
    onVictory: (hud: HudSnapshot) => void,
  ) {
    this.container = container;
    this.settings = { ...initialSettings };
    this.onHudUpdate = onHudUpdate;
    this.onVictory = onVictory;

    this.initScene();
    this.bindEvents();
    this.emitHud();
    this.startLoop();
  }

  private initScene(): void {
    this.isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2),
    );
    this.renderer.setSize(
      this.container.clientWidth || window.innerWidth,
      this.container.clientHeight || window.innerHeight,
    );
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x040609);
    this.scene.fog = new THREE.FogExp2(0x05080d, 0.058);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.24;
    pmrem.dispose();

    const aspect =
      (this.container.clientWidth || window.innerWidth) /
      (this.container.clientHeight || window.innerHeight);
    this.camera = new THREE.PerspectiveCamera(this.settings.fov, aspect, 0.08, 70);
    this.scene.add(this.camera);

    // Warm/cool midnight contrast fill
    this.ambientLight = new THREE.HemisphereLight(0x283b54, 0x0b0c10, 0.42);
    this.scene.add(this.ambientLight);

    // Flashlight Spotlight attached to camera
    this.flashlight = new THREE.SpotLight(
      0xfff3db,
      4.4,
      26,
      Math.PI / 5.2,
      0.48,
      1.35,
    );
    this.flashlight.castShadow = !this.isSoftwareGl;
    this.flashlight.shadow.mapSize.width = 1024;
    this.flashlight.shadow.mapSize.height = 1024;
    this.flashlight.shadow.bias = -0.0005;
    this.flashlightTarget = new THREE.Object3D();
    this.flashlightTarget.position.set(0, -0.05, -1);
    this.camera.add(this.flashlight);
    this.camera.add(this.flashlightTarget);
    this.flashlight.position.set(0.14, -0.1, -0.08);
    this.flashlight.target = this.flashlightTarget;

    // Subtle danger crimson pulse light near player when stalked
    this.dangerLight = new THREE.PointLight(0xff1122, 0, 7, 2);
    this.camera.add(this.dangerLight);

    // First-person weapon viewmodel rig attached to camera
    this.weaponRig = new THREE.Group();
    this.weaponRig.position.set(0.24, -0.22, -0.44);
    this.weaponModels = {
      axe: createWeaponModel('axe'),
      pistol: createWeaponModel('pistol'),
      shotgun: createWeaponModel('shotgun'),
      firegun: createWeaponModel('firegun'),
    };
    this.weaponModels.axe.rotation.set(-0.2, -0.15, 0.12);
    this.weaponModels.axe.position.set(0.02, -0.18, 0.04);
    (Object.keys(this.weaponModels) as WeaponId[]).forEach((id) => {
      const m = this.weaponModels[id];
      m.visible = id === 'axe';
      this.weaponRig.add(m);
    });
    this.muzzleLight = new THREE.PointLight(0xffaa33, 0, 6.5, 2);
    this.muzzleLight.position.set(0, 0.08, -0.55);
    this.weaponRig.add(this.muzzleLight);
    this.weaponRig.visible = false;
    this.camera.add(this.weaponRig);

    this.mats = createMaterialLibrary(this.renderer, this.isSoftwareGl);
    this.world = buildSchoolWorld(this.mats, this.isSoftwareGl);
    this.scene.add(this.world.worldGroup);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }
  }

  private bindEvents(): void {
    window.addEventListener('resize', this.onResize);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onWindowBlur);
    window.addEventListener('wheel', this.onWheel, { passive: true });
    document.addEventListener('pointerlockchange', this.onPointerLockChange);
    document.addEventListener('mousemove', this.onMouseMove);
    this.renderer.domElement.addEventListener('mousedown', this.onMouseDown);
    window.addEventListener('mouseup', this.onMouseUp);
  }

  private onResize = (): void => {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private onWindowBlur = (): void => {
    this.heldKeys.clear();
    this.draggingLook = false;
  };

  private onPointerLockChange = (): void => {
    this.pointerLocked = document.pointerLockElement === this.renderer.domElement;
    if (!this.pointerLocked && this.phase === 'playing') {
      // Allow mouse-drag look or pause via Esc; don't force pause on pointer unlock so iframe/sandbox users can still play smoothly!
    }
    this.emitHud();
  };

  private onMouseDown = (e: MouseEvent): void => {
    if (this.phase !== 'playing') return;
    audioEngine.init();
    this.mouseDownX = e.clientX;
    this.mouseDownY = e.clientY;
    if (e.button === 0) {
      if (this.pointerLocked) {
        this.fireActiveWeapon();
      } else {
        try {
          this.renderer.domElement.requestPointerLock?.();
        } catch {
          // Fallback to drag look
        }
      }
    }
    this.draggingLook = true;
    this.lastMouseX = e.clientX;
    this.lastMouseY = e.clientY;
  };

  private onMouseUp = (e: MouseEvent): void => {
    if (
      this.phase === 'playing' &&
      e.button === 0 &&
      !this.pointerLocked &&
      this.draggingLook
    ) {
      const moved = Math.hypot(
        e.clientX - this.mouseDownX,
        e.clientY - this.mouseDownY,
      );
      if (moved < 5) {
        this.fireActiveWeapon();
      }
    }
    this.draggingLook = false;
  };

  private onWheel = (e: WheelEvent): void => {
    if (this.phase !== 'playing') return;
    const unlocked = this.weapons.filter((w) => w.unlocked);
    if (unlocked.length <= 1) return;
    const curIdx = unlocked.findIndex((w) => w.id === this.activeWeaponId);
    const dir = e.deltaY > 0 ? 1 : -1;
    const next = unlocked[(curIdx + dir + unlocked.length) % unlocked.length];
    if (next) this.selectWeapon(next.id);
  };

  private onMouseMove = (e: MouseEvent): void => {
    if (this.phase !== 'playing') return;
    const sens = 0.0022 * this.settings.mouseSensitivity;

    if (this.pointerLocked) {
      this.yaw -= e.movementX * sens;
      this.pitch -= e.movementY * sens;
    } else if (this.draggingLook) {
      const dx = e.clientX - this.lastMouseX;
      const dy = e.clientY - this.lastMouseY;
      this.lastMouseX = e.clientX;
      this.lastMouseY = e.clientY;
      this.yaw -= dx * sens * 1.3;
      this.pitch -= dy * sens * 1.3;
    }
    this.pitch = Math.max(-Math.PI / 2.2, Math.min(Math.PI / 2.2, this.pitch));
  };

  private onKeyDown = (e: KeyboardEvent): void => {
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
      if (this.phase === 'playing') e.preventDefault();
    }

    const wasDown = this.heldKeys.has(e.code);
    this.heldKeys.add(e.code);

    if (wasDown) return;

    if (e.code === 'Escape' || e.code === 'KeyP') {
      if (this.phase === 'playing') {
        this.pauseGame();
      } else if (this.phase === 'paused') {
        this.resumeGame();
      } else if (this.phase === 'puzzle') {
        this.closePuzzle();
      }
      return;
    }

    if (this.phase !== 'playing') return;

    if (e.code === 'KeyF') {
      this.toggleFlashlight();
    } else if (e.code === 'KeyC' || e.code === 'ControlLeft') {
      this.isCrouching = !this.isCrouching;
      this.emitHud();
    } else if (e.code === 'Space') {
      if (!this.isHiding && (this.isGrounded || this.coyoteTimer > 0)) {
        this.velY = 5.4;
        this.isGrounded = false;
        this.coyoteTimer = 0;
        this.isCrouching = false;
      }
    } else if (e.code === 'KeyE') {
      this.triggerInteract();
    } else if (e.code === 'KeyV') {
      this.fireActiveWeapon();
    } else if (e.code === 'Digit1') {
      this.selectWeapon('axe');
    } else if (e.code === 'Digit2') {
      this.selectWeapon('pistol');
    } else if (e.code === 'Digit3') {
      this.selectWeapon('shotgun');
    } else if (e.code === 'Digit4') {
      this.selectWeapon('firegun');
    } else if (e.code === 'KeyM') {
      this.updateSettings({ ...this.settings, muted: !this.settings.muted });
    }
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.heldKeys.delete(e.code);
  };

  // Public Controls API
  public startNewGame(difficulty: Difficulty): void {
    audioEngine.init();
    audioEngine.setVolume(this.settings.masterVolume, this.settings.muted);

    this.difficulty = difficulty;
    this.resetWorldState();
    this.phase = 'playing';

    try {
      this.renderer.domElement.requestPointerLock?.();
    } catch {
      // Safe fallback
    }
    this.showToast('Midnight at Blackwood High. Find the Classroom 101 Key.');
    this.emitHud();
  }

  private resetWorldState(): void {
    // Clear existing enemies
    for (const e of this.enemies) {
      this.scene.remove(e.rig.group);
    }
    this.enemies = spawnEnemies(ENEMY_SPAWNS, this.difficulty, this.scene);

    // Reset doors
    for (const d of this.world.doors) {
      const origLocked =
        Boolean(d.def.requiredKeyId) ||
        Boolean(d.def.requiresPower) ||
        Boolean(d.def.isExitGate);
      d.def.locked = origLocked;
      d.isOpen = false;
      d.openProgress = 0;
      d.hinge.rotation.y = 0;
      d.statusMat.color.setHex(origLocked ? 0xff2222 : 0x22dd66);
      d.statusMat.emissive.setHex(origLocked ? 0xdd1111 : 0x11aa44);
    }

    // Reset lockers
    for (const l of this.world.lockers) {
      l.openProgress = 0;
      l.doorPivot.rotation.y = 0;
    }

    // Reset pickups
    for (const p of this.world.pickups) {
      p.collected = false;
      p.group.visible = true;
    }

    // Reset emergency lights & breaker LEDs
    this.powerRestored = false;
    for (const l of this.world.lights) {
      if (l.emergencyOnPower) {
        l.light.intensity = 0;
        l.bulbMat.emissiveIntensity = 0;
      }
    }
    for (const led of this.world.breakerLedMats) {
      led.color.setHex(0xef4444);
      led.emissive.setHex(0xdc2626);
    }
    this.world.exitSignMat.color.setHex(0x991111);
    this.world.exitSignMat.emissive.setHex(0xff2222);

    // Player stats scaled by difficulty
    this.playerPos.set(0, 0, 21.5);
    this.yaw = 0;
    this.pitch = 0;
    this.velY = 0;
    this.isGrounded = true;
    this.isCrouching = false;
    this.isHiding = false;
    this.hidingLocker = null;

    this.maxHealth = 100;
    this.health = 100;
    this.maxStamina = 100;
    this.stamina = 100;
    this.maxBattery = 100;
    this.battery = this.difficulty === 'nightmare' ? 75 : 100;
    this.flashlightOn = true;

    this.timeRemaining =
      this.difficulty === 'easy'
        ? 600
        : this.difficulty === 'nightmare'
          ? 390
          : 480;
    this.runElapsed = 0;
    this.score = 0;
    this.damageHits = 0;
    this.timesCaught = 0;
    this.damageFlash = 0;
    this.shakeIntensity = 0;
    this.hitstopTimer = 0;
    this.jumpscareTimer = 0;

    this.checkpoint = {
      name: 'South Foyer',
      x: 0,
      y: 0,
      z: 21.5,
      yaw: 0,
    };

    this.inventory = [];
    this.securityCodes = [];
    this.relicsCount = 0;
    this.cluesCount = 0;
    this.missionsCompleted = [];
    this.newlyUnlockedAchievements = [];
    this.activePuzzle = null;

    // Clear active projectiles & particles
    for (const pr of this.projectiles) this.scene.remove(pr.mesh);
    this.projectiles = [];
    for (const pt of this.particles) this.scene.remove(pt.mesh);
    this.particles = [];

    // Initialize weapon arsenal (Fire Axe unlocked from start)
    this.weapons = [
      {
        id: 'axe',
        name: 'Fire Axe',
        slot: 1,
        unlocked: true,
        ammo: -1,
        maxAmmo: -1,
        huntRole: 'Melee · Hunts Zombies & Skeletons',
      },
      {
        id: 'pistol',
        name: '9mm Pistol',
        slot: 2,
        unlocked: false,
        ammo: 0,
        maxAmmo: 48,
        huntRole: 'Bullets · Hunts Zombies & Skeletons',
      },
      {
        id: 'shotgun',
        name: 'Shotgun',
        slot: 3,
        unlocked: false,
        ammo: 0,
        maxAmmo: 24,
        huntRole: 'Buckshot · Heavy Stopper (No Ghosts)',
      },
      {
        id: 'firegun',
        name: 'Hellfire Gun',
        slot: 4,
        unlocked: false,
        ammo: 0,
        maxAmmo: 36,
        huntRole: 'Special Fire · Hunts GHOSTS & All',
      },
    ];
    this.enemiesHunted = 0;
    this.hitMarker = 'none';
    this.hitMarkerTimer = 0;
    this.weaponCooldown = 0;
    this.recoilAmount = 0;
    this.swingProgress = 0;
    this.selectWeapon('axe');
  }

  public pauseGame(): void {
    if (this.phase !== 'playing') return;
    this.phase = 'paused';
    this.heldKeys.clear();
    if (document.pointerLockElement) {
      document.exitPointerLock?.();
    }
    this.emitHud();
  }

  public resumeGame(): void {
    if (this.phase !== 'paused') return;
    this.phase = 'playing';
    try {
      this.renderer.domElement.requestPointerLock?.();
    } catch {
      // Safe
    }
    this.emitHud();
  }

  public returnToTitle(): void {
    this.phase = 'title';
    this.activePuzzle = null;
    this.heldKeys.clear();
    if (document.pointerLockElement) {
      document.exitPointerLock?.();
    }
    this.emitHud();
  }

  public respawnAtCheckpoint(): void {
    this.playerPos.set(this.checkpoint.x, this.checkpoint.y, this.checkpoint.z);
    this.yaw = this.checkpoint.yaw;
    this.pitch = 0;
    this.health = 100;
    this.stamina = 100;
    this.battery = Math.max(this.battery, 40);
    this.isHiding = false;
    this.hidingLocker = null;
    this.damageFlash = 0;
    this.score = Math.max(0, this.score - 250);

    // Push living enemies back to patrol waypoints away from checkpoint
    for (const e of this.enemies) {
      if (!e.alive) continue;
      const wp = e.waypoints[0];
      e.pos.set(wp.x, wp.y, wp.z);
      e.state = 'patrol';
      e.stateTimer = 0;
      e.burnTimer = 0;
    }

    this.phase = 'playing';
    this.showToast(`Respawned at ${this.checkpoint.name} (-250 pts penalty).`);
    try {
      this.renderer.domElement.requestPointerLock?.();
    } catch {
      // Safe
    }
    this.emitHud();
  }

  public triggerGameOver(): void {
    this.phase = 'gameover';
    if (document.pointerLockElement) {
      document.exitPointerLock?.();
    }
    this.emitHud();
  }

  public updateSettings(next: GameSettings): void {
    this.settings = { ...next };
    audioEngine.setVolume(next.masterVolume, next.muted);
    if (this.camera && this.camera.fov !== next.fov) {
      this.camera.fov = next.fov;
      this.camera.updateProjectionMatrix();
    }
    this.emitHud();
  }

  public toggleFlashlight(): void {
    if (this.isHiding) return;
    audioEngine.playFlashlightClick();
    if (this.battery <= 0) {
      this.flashlightOn = false;
      this.showToast('Flashlight battery depleted! Find batteries.');
    } else {
      this.flashlightOn = !this.flashlightOn;
    }
    this.emitHud();
  }

  public closePuzzle(): void {
    this.activePuzzle = null;
    if (this.phase === 'puzzle') {
      this.phase = 'playing';
      try {
        this.renderer.domElement.requestPointerLock?.();
      } catch {
        // Safe
      }
    }
    this.emitHud();
  }

  public completeBreakerPuzzle(): void {
    if (this.powerRestored) {
      this.closePuzzle();
      return;
    }
    this.powerRestored = true;
    audioEngine.playPowerRestore();
    this.score += 350;
    this.completeMission('m_restore_power');
    this.tryUnlockAchievement('power_on');

    // Unlock Science Lab magnetic locks & light emergency lights
    for (const d of this.world.doors) {
      if (d.def.requiresPower) {
        d.def.locked = false;
        d.statusMat.color.setHex(0x22dd66);
        d.statusMat.emissive.setHex(0x11aa44);
      }
    }
    for (const l of this.world.lights) {
      if (l.emergencyOnPower) {
        l.light.intensity = l.baseIntensity;
        l.bulbMat.emissive.copy(l.light.color);
        l.bulbMat.emissiveIntensity = 1.4;
      }
    }
    for (const led of this.world.breakerLedMats) {
      led.color.setHex(0x22c55e);
      led.emissive.setHex(0x16a34a);
    }

    this.checkpoint = {
      name: 'Basement Breaker Room',
      x: 36,
      y: -4,
      z: -18,
      yaw: Math.PI / 2,
    };

    this.closePuzzle();
    this.showToast('Electricity Restored! Science Lab maglocks are now unlocked.');
    this.emitHud();
  }

  public completeExitKeypad(): void {
    const exitDoor = this.world.doors.find((d) => d.def.isExitGate);
    if (exitDoor) {
      exitDoor.def.locked = false;
      exitDoor.isOpen = true;
      exitDoor.statusMat.color.setHex(0x22dd66);
      exitDoor.statusMat.emissive.setHex(0x11aa44);
    }
    this.world.exitSignMat.color.setHex(0x22c55e);
    this.world.exitSignMat.emissive.setHex(0x16a34a);

    this.completeMission('m_escape_gate');

    // Calculate Final Competitive Score & Achievements
    const timeBonus = Math.max(0, Math.round(this.timeRemaining * 3.5));
    const noDamageBonus = this.damageHits === 0 ? 1000 : 0;
    const rawTotal = this.score + 500 + timeBonus + noDamageBonus;
    this.score = Math.round(rawTotal * getDifficultyMultiplier(this.difficulty));

    if (this.damageHits === 0) this.tryUnlockAchievement('untouchable');
    if (this.runElapsed <= 240) this.tryUnlockAchievement('speedrunner');
    if (this.difficulty === 'nightmare') this.tryUnlockAchievement('nightmare_survivor');
    if (this.score >= 4000) this.tryUnlockAchievement('master_blackwood');

    audioEngine.playVictory();
    this.activePuzzle = null;
    this.phase = 'victory';
    if (document.pointerLockElement) {
      document.exitPointerLock?.();
    }
    const snap = this.buildSnapshot();
    this.onHudUpdate(snap);
    this.onVictory(snap);
  }

  private tryUnlockAchievement(id: string): void {
    if (unlockAchievement(id)) {
      this.newlyUnlockedAchievements.push(id);
    }
  }

  private completeMission(id: string): void {
    if (!this.missionsCompleted.includes(id)) {
      this.missionsCompleted.push(id);
      this.score += 300;
    }
  }

  private showToast(msg: string): void {
    this.toastText = msg;
    this.toastTimer = 4.2;
  }

  private triggerInteract(): void {
    if (this.isHiding && this.hidingLocker) {
      // Exit locker
      this.isHiding = false;
      this.playerPos.copy(this.preHidePos);
      this.yaw = this.preHideYaw;
      this.hidingLocker = null;
      audioEngine.playLockerClang();
      this.emitHud();
      return;
    }

    if (this.hoveredAction) {
      this.hoveredAction();
      this.emitHud();
    }
  }

  private startLoop(): void {
    const tick = () => {
      if (this.disposed) return;
      const now = performance.now();
      const rawDt = (now - this.lastTime) / 1000;
      this.lastTime = now;
      const dt = Math.min(rawDt, 0.05);

      this.update(dt);
      this.renderer.render(this.scene, this.camera);

      if (this.isSoftwareGl) {
        this.afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };

    if (this.isSoftwareGl) {
      this.afterDraw(tick);
    } else {
      this.frameId = requestAnimationFrame(tick);
    }
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private update(dt: number): void {
    this.elapsed += dt;

    // Animate environment lights, curtains, pickups, dust
    this.updateAtmosphere(dt);

    if (this.phase === 'title') {
      // Slow cinematic corridor pan for Title Screen backdrop
      const driftZ = 18 - Math.sin(this.elapsed * 0.14) * 9;
      const driftX = Math.sin(this.elapsed * 0.22) * 0.65;
      this.camera.position.set(driftX, 1.75, driftZ);
      this.camera.lookAt(0, 1.45, -10);
      this.flashlight.intensity = 2.6;
      this.weaponRig.visible = false;
      return;
    }

    this.weaponRig.visible = this.phase === 'playing' && !this.isHiding;

    if (this.phase !== 'playing') {
      return;
    }

    if (this.toastTimer > 0) {
      this.toastTimer = Math.max(0, this.toastTimer - dt);
      if (this.toastTimer === 0) this.toastText = null;
    }

    if (this.damageFlash > 0) {
      this.damageFlash = Math.max(0, this.damageFlash - dt * 2.2);
    }
    if (this.jumpscareTimer > 0) {
      this.jumpscareTimer = Math.max(0, this.jumpscareTimer - dt);
    }
    if (this.shakeIntensity > 0) {
      this.shakeIntensity = Math.max(0, this.shakeIntensity - dt * 2.8);
    }
    if (this.hitMarkerTimer > 0) {
      this.hitMarkerTimer = Math.max(0, this.hitMarkerTimer - dt);
      if (this.hitMarkerTimer === 0) this.hitMarker = 'none';
    }
    this.weaponCooldown = Math.max(0, this.weaponCooldown - dt);
    if (this.muzzleTimer > 0) {
      this.muzzleTimer = Math.max(0, this.muzzleTimer - dt);
      if (this.muzzleTimer === 0) this.muzzleLight.intensity = 0;
    }

    // Brief hitstop on heavy enemy hit
    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= dt;
      return;
    }

    // Sunrise countdown
    this.runElapsed += dt;
    this.timeRemaining = Math.max(0, this.timeRemaining - dt);
    if (this.timeRemaining <= 0) {
      this.showToast('Sunrise arrived before you could escape...');
      this.triggerGameOver();
      return;
    }

    // Keyboard look fallback
    if (this.heldKeys.has('ArrowLeft')) this.yaw += 1.9 * dt;
    if (this.heldKeys.has('ArrowRight')) this.yaw -= 1.9 * dt;

    // Update doors & lockers animation
    for (const d of this.world.doors) {
      const target = d.isOpen ? 1 : 0;
      d.openProgress = THREE.MathUtils.damp(d.openProgress, target, 8, dt);
      d.hinge.rotation.y = d.openProgress * (Math.PI * 0.52);
    }
    for (const l of this.world.lockers) {
      const target = this.hidingLocker === l ? 0.2 : 0;
      l.openProgress = THREE.MathUtils.damp(l.openProgress, target, 10, dt);
      l.doorPivot.rotation.y = -l.openProgress * 0.8;
    }

    // Player movement
    this.updatePlayerMovement(dt);

    // Weapon viewmodel sway, recoil & swing animation
    this.updateWeaponViewmodel(dt);

    // Projectiles & combat particles
    this.updateCombatEffects(dt);

    // Flashlight battery & spotlight
    this.updateFlashlight(dt);

    // Interaction ray/proximity check
    this.updateInteractionTarget();

    // Update enemies
    const { dangerLevel } = updateEnemies({
      enemies: this.enemies,
      playerPos: this.playerPos,
      playerIsHiding: this.isHiding,
      playerFlashlightOn: this.flashlightOn && !this.isHiding,
      playerNoiseLevel: this.noiseLevel,
      difficulty: this.difficulty,
      doors: this.world.doors,
      propColliders: this.world.propColliders,
      dt,
      elapsed: this.elapsed,
      onPlayerHit: (damage, isJumpscare) => this.handlePlayerHit(damage, isJumpscare),
      onEnemyBurnKill: (enemy) => this.handleEnemyKilled(enemy),
    });
    this.dangerLevel = dangerLevel;
    this.dangerLight.intensity = dangerLevel * (1.2 + Math.sin(this.elapsed * 12) * 0.4);

    // Audio ambience & heartbeat
    audioEngine.update(this.elapsed, this.dangerLevel, true);

    // Throttled HUD sync
    this.hudSyncTimer += dt;
    if (this.hudSyncTimer >= 0.08) {
      this.hudSyncTimer = 0;
      this.emitHud();
    }
  }

  private updateAtmosphere(dt: number): void {
    // Flickering school ceiling lights
    for (const lf of this.world.lights) {
      if (lf.emergencyOnPower && !this.powerRestored) continue;
      if (lf.flicker) {
        const wave =
          Math.sin(this.elapsed * 17 + lf.phase) *
          Math.cos(this.elapsed * 29 + lf.phase);
        const dim = wave > 0.72 ? 0.2 : 1.0;
        lf.light.intensity = lf.baseIntensity * dim;
        lf.bulbMat.emissiveIntensity = 1.4 * dim;
      }
    }

    // Gently swaying tattered window curtains
    for (let i = 0; i < this.world.curtains.length; i++) {
      const c = this.world.curtains[i];
      c.rotation.z = Math.sin(this.elapsed * 1.4 + i) * 0.09;
      c.rotation.x = Math.cos(this.elapsed * 1.1 + i) * 0.05;
    }

    // Floating pickup rotation
    for (const p of this.world.pickups) {
      if (!p.collected) {
        p.group.rotation.y += dt * 1.1;
        p.group.position.y = p.baseY + Math.sin(this.elapsed * 2.4 + p.def.x) * 0.04;
      }
    }

    // Subtle dust drift
    this.world.dustPoints.rotation.y += dt * 0.012;
  }

  private updatePlayerMovement(dt: number): void {
    if (this.isHiding && this.hidingLocker) {
      this.noiseLevel = THREE.MathUtils.damp(this.noiseLevel, 0, 10, dt);
      this.stamina = Math.min(this.maxStamina, this.stamina + 18 * dt);
      // Camera inside locker looking out through slats
      const lx = this.hidingLocker.def.x;
      const ly = this.hidingLocker.def.y + 1.45;
      const lz = this.hidingLocker.def.z;
      this.camera.position.set(lx, ly, lz);
      _lookEuler.set(this.pitch * 0.5, this.hidingLocker.def.rotY, 0, 'YXZ');
      this.camera.quaternion.setFromEuler(_lookEuler);
      return;
    }

    const fwd =
      (this.heldKeys.has('KeyW') || this.heldKeys.has('ArrowUp') ? 1 : 0) -
      (this.heldKeys.has('KeyS') || this.heldKeys.has('ArrowDown') ? 1 : 0);
    const strafe =
      (this.heldKeys.has('KeyD') ? 1 : 0) - (this.heldKeys.has('KeyA') ? 1 : 0);

    const wantsSprint =
      (this.heldKeys.has('ShiftLeft') || this.heldKeys.has('ShiftRight')) &&
      fwd > 0 &&
      !this.isCrouching &&
      this.stamina > 2;

    this.isSprinting = wantsSprint;
    if (wantsSprint) {
      this.stamina = Math.max(0, this.stamina - 22 * dt);
    } else {
      this.stamina = Math.min(this.maxStamina, this.stamina + 16 * dt);
    }

    const speed = this.isCrouching ? 2.1 : wantsSprint ? 5.9 : 3.6;

    _forward.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    _right.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
    _move.set(0, 0, 0);
    _move.addScaledVector(_forward, fwd);
    _move.addScaledVector(_right, strafe);

    const moving = _move.lengthSq() > 0.001;
    if (moving) {
      _move.normalize();
      this.playerPos.x += _move.x * speed * dt;
      this.playerPos.z += _move.z * speed * dt;
    }

    resolveCircleXZ(
      this.playerPos,
      0.38,
      this.world.doors,
      this.world.propColliders,
      this.playerPos.y,
    );

    // Vertical gravity & smooth basement ramp support
    const floorY = getFloorY(this.playerPos.x, this.playerPos.z);
    if (this.isGrounded) {
      this.playerPos.y = floorY;
      this.coyoteTimer = 0.1;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
      this.velY -= 16 * dt;
      this.playerPos.y += this.velY * dt;
      if (this.playerPos.y <= floorY) {
        this.playerPos.y = floorY;
        this.velY = 0;
        this.isGrounded = true;
      }
    }

    // Footsteps & Noise level
    const targetNoise = !moving
      ? 0.04
      : this.isCrouching
        ? 0.16
        : wantsSprint
          ? 0.95
          : 0.45;
    this.noiseLevel = THREE.MathUtils.damp(this.noiseLevel, targetNoise, 8, dt);

    if (moving && this.isGrounded) {
      this.walkBob += dt * (wantsSprint ? 13 : this.isCrouching ? 6 : 9);
      this.stepDistAccum += speed * dt;
      const stepStride = wantsSprint ? 1.55 : this.isCrouching ? 1.1 : 1.35;
      if (this.stepDistAccum >= stepStride) {
        this.stepDistAccum = 0;
        audioEngine.playFootstep(
          wantsSprint,
          this.isCrouching,
          this.playerPos.y < -1.5,
        );
      }
    }

    // Eye height + headbob + camera shake
    const targetEye = this.isCrouching ? 1.02 : 1.65;
    this.eyeHeight = THREE.MathUtils.damp(this.eyeHeight, targetEye, 12, dt);
    const bobOffset = moving ? Math.sin(this.walkBob) * 0.035 : 0;
    const shakeX =
      this.shakeIntensity > 0 ? (Math.random() - 0.5) * this.shakeIntensity : 0;
    const shakeY =
      this.shakeIntensity > 0 ? (Math.random() - 0.5) * this.shakeIntensity : 0;

    this.camera.position.set(
      this.playerPos.x + shakeX,
      this.playerPos.y + this.eyeHeight + bobOffset + shakeY,
      this.playerPos.z,
    );
    _lookEuler.set(this.pitch, this.yaw, 0, 'YXZ');
    this.camera.quaternion.setFromEuler(_lookEuler);
  }

  private updateFlashlight(dt: number): void {
    if (this.flashlightOn && !this.isHiding && this.battery > 0) {
      const drainRate =
        this.difficulty === 'easy'
          ? 0.55
          : this.difficulty === 'nightmare'
            ? 1.45
            : 0.9;
      this.battery = Math.max(0, this.battery - drainRate * dt);
      if (this.battery <= 0) {
        this.flashlightOn = false;
        audioEngine.playFlashlightClick();
        this.showToast('Flashlight battery died!');
      }
      // Subtle flicker when battery < 18%
      const lowFlicker =
        this.battery < 18 && Math.sin(this.elapsed * 32) > 0.75 ? 0.35 : 1.0;
      this.flashlight.intensity = 4.6 * lowFlicker;
    } else {
      this.flashlight.intensity = 0;
    }
  }

  private updateInteractionTarget(): void {
    this.promptText = null;
    this.hoveredAction = null;

    _forward.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw)).normalize();

    let bestScore = Infinity;

    // 1. Check Pickups
    for (const p of this.world.pickups) {
      if (p.collected) continue;
      const dist = Math.hypot(
        p.def.x - this.playerPos.x,
        p.def.z - this.playerPos.z,
      );
      if (dist > 2.35 || Math.abs(p.def.y - this.playerPos.y) > 2.4) continue;
      _toTarget
        .set(p.def.x - this.playerPos.x, 0, p.def.z - this.playerPos.z)
        .normalize();
      const dot = _forward.dot(_toTarget);
      if (dot > 0.45 && dist < bestScore) {
        bestScore = dist;
        this.promptText = `[E] Pick up ${p.def.name}`;
        this.hoveredAction = () => this.collectPickup(p);
      }
    }

    // 2. Check Circuit Breaker Panel
    const distBreaker = this.playerPos.distanceTo(
      new THREE.Vector3(
        this.world.breakerPos.x,
        -4,
        this.world.breakerPos.z,
      ),
    );
    if (distBreaker < 2.6 && Math.abs(this.playerPos.y + 4) < 1.2) {
      this.promptText = this.powerRestored
        ? 'Main Breaker Online [POWER RESTORED]'
        : '[E] Inspect Main Circuit Breaker Panel';
      if (!this.powerRestored) {
        this.hoveredAction = () => {
          this.phase = 'puzzle';
          this.activePuzzle = { type: 'breaker' };
          this.heldKeys.clear();
          if (document.pointerLockElement) document.exitPointerLock?.();
        };
      }
    }

    // 3. Check Main Exit Keypad
    const distExit = Math.hypot(
      this.world.exitKeypadPos.x - this.playerPos.x,
      this.world.exitKeypadPos.z - this.playerPos.z,
    );
    if (distExit < 2.6 && Math.abs(this.playerPos.y) < 1.2) {
      this.promptText = '[E] Access Main Exit Security Keypad';
      this.hoveredAction = () => {
        if (!this.powerRestored) {
          audioEngine.playDoorOpen(true);
          this.showToast('No Power! Restore electricity in the Underground Basement first.');
          return;
        }
        const hasKeycard = this.inventory.some((i) => i.id === 'keycard_exit');
        if (this.securityCodes.length < 3 || !hasKeycard) {
          audioEngine.playDoorOpen(true);
          this.showToast(
            `Need all 3 Security Codes (${this.securityCodes.length}/3) & Master Exit Keycard!`,
          );
          return;
        }
        this.phase = 'puzzle';
        this.activePuzzle = { type: 'exit_keypad' };
        this.heldKeys.clear();
        if (document.pointerLockElement) document.exitPointerLock?.();
      };
    }

    // 4. Check Doors
    if (!this.hoveredAction) {
      for (const d of this.world.doors) {
        const dist = Math.hypot(
          d.def.x - this.playerPos.x,
          d.def.z - this.playerPos.z,
        );
        if (dist > 2.55 || Math.abs(d.def.y - this.playerPos.y) > 2.0) continue;
        _toTarget
          .set(d.def.x - this.playerPos.x, 0, d.def.z - this.playerPos.z)
          .normalize();
        if (_forward.dot(_toTarget) > 0.38) {
          if (d.def.isExitGate && d.def.locked) {
            this.promptText = 'Main Exit Gate Locked — Use Security Keypad to the right';
            this.hoveredAction = () => {
              audioEngine.playDoorOpen(true);
              this.showToast('Use the Security Keypad on the right wall to unlock the Exit.');
            };
          } else if (d.def.locked) {
            const hasKey =
              d.def.requiredKeyId &&
              this.inventory.some((i) => i.id === d.def.requiredKeyId);
            if (d.def.requiresPower && !this.powerRestored) {
              this.promptText = `${d.def.label} — Maglock Offline (Restore Basement Power)`;
            } else if (hasKey) {
              this.promptText = `[E] Unlock ${d.def.label}`;
            } else {
              this.promptText = `${d.def.label} — Locked`;
            }
            this.hoveredAction = () => this.interactDoor(d);
          } else {
            this.promptText = d.isOpen
              ? `[E] Close ${d.def.label}`
              : `[E] Open ${d.def.label}`;
            this.hoveredAction = () => this.interactDoor(d);
          }
          break;
        }
      }
    }

    // 5. Check Hiding Lockers
    if (!this.hoveredAction) {
      for (const l of this.world.lockers) {
        if (!l.def.canHide) continue;
        const dist = Math.hypot(
          l.def.x - this.playerPos.x,
          l.def.z - this.playerPos.z,
        );
        if (dist > 1.95 || Math.abs(l.def.y - this.playerPos.y) > 1.8) continue;
        _toTarget
          .set(l.def.x - this.playerPos.x, 0, l.def.z - this.playerPos.z)
          .normalize();
        if (_forward.dot(_toTarget) > 0.45) {
          this.promptText = '[E] Hide Inside Locker';
          this.hoveredAction = () => {
            this.preHidePos.copy(this.playerPos);
            this.preHideYaw = this.yaw;
            this.isHiding = true;
            this.hidingLocker = l;
            this.flashlightOn = false;
            audioEngine.playLockerClang();
            this.showToast('Hiding inside locker. Press [E] to exit.');
          };
          break;
        }
      }
    }
  }

  private interactDoor(d: DoorRuntime): void {
    if (d.def.locked) {
      if (d.def.requiresPower && !this.powerRestored) {
        audioEngine.playDoorOpen(true);
        this.showToast('Electronic maglock inactive. Restore Basement Power first.');
        return;
      }
      if (d.def.requiredKeyId) {
        const keyItem = this.inventory.find((i) => i.id === d.def.requiredKeyId);
        if (!keyItem) {
          audioEngine.playDoorOpen(true);
          this.showToast(`Locked! You need the key for ${d.def.label}.`);
          return;
        }
        // Unlock both library or lab paired doors smoothly
        d.def.locked = false;
        d.statusMat.color.setHex(0x22dd66);
        d.statusMat.emissive.setHex(0x11aa44);
        d.isOpen = true;
        audioEngine.playDoorOpen(false);
        this.showToast(`Unlocked ${d.def.label} with ${keyItem.name}!`);

        if (d.def.id === 'door_classroom') {
          this.completeMission('m_classroom_enter');
          this.tryUnlockAchievement('first_bell');
          this.checkpoint = {
            name: 'Classroom 101',
            x: -16,
            y: 0,
            z: 8.5,
            yaw: 0,
          };
        } else if (d.def.id === 'door_library' || d.def.id === 'door_library_north') {
          for (const other of this.world.doors) {
            if (other.def.requiredKeyId === 'key_library') {
              other.def.locked = false;
              other.statusMat.color.setHex(0x22dd66);
              other.statusMat.emissive.setHex(0x11aa44);
            }
          }
        } else if (d.def.id === 'door_principal') {
          this.completeMission('m_unlock_principal');
          this.checkpoint = {
            name: "Principal's Office",
            x: 7,
            y: 0,
            z: -6.5,
            yaw: 0,
          };
        }
        return;
      }
    }

    d.isOpen = !d.isOpen;
    audioEngine.playDoorOpen(false);
    // Opening doors makes moderate sound that nearby zombies can hear
    this.noiseLevel = Math.max(this.noiseLevel, 0.55);
  }

  private collectPickup(p: PickupRuntime): void {
    p.collected = true;
    p.group.visible = false;
    this.score += p.def.points;

    const isKey = p.def.category === 'key' || p.def.category === 'keycard';
    audioEngine.playPickup(isKey);

    if (p.def.category === 'battery') {
      this.battery = Math.min(this.maxBattery, this.battery + 45);
      this.showToast(`Picked up ${p.def.name} (+45% Battery)`);
      return;
    }

    if (p.def.category === 'medkit') {
      this.health = Math.min(this.maxHealth, this.health + 40);
      this.showToast(`Used ${p.def.name} (+40 Health)`);
      return;
    }

    if (p.def.category === 'relic') {
      this.relicsCount += 1;
      this.showToast(
        `Found ${p.def.name}! (${this.relicsCount}/5 Hidden Relics · +250 pts)`,
      );
      if (this.relicsCount >= 5) {
        this.tryUnlockAchievement('relic_hunter');
      }
      return;
    }

    if (p.def.category === 'weapon' && p.def.weaponId) {
      const w = this.weapons.find((item) => item.id === p.def.weaponId);
      if (w) {
        w.unlocked = true;
        if (w.maxAmmo > 0 && p.def.ammoAmount) {
          w.ammo = Math.min(w.maxAmmo, w.ammo + p.def.ammoAmount);
        }
        this.selectWeapon(w.id);
        this.showToast(`Equipped ${p.def.name}! (${w.huntRole})`);
      }
      return;
    }

    if (p.def.category === 'ammo' && p.def.ammoWeapon) {
      const w = this.weapons.find((item) => item.id === p.def.ammoWeapon);
      if (w && w.maxAmmo > 0 && p.def.ammoAmount) {
        w.ammo = Math.min(w.maxAmmo, w.ammo + p.def.ammoAmount);
        this.showToast(`Collected ${p.def.name}`);
      }
      return;
    }

    this.inventory.push({
      id: p.def.id,
      name: p.def.name,
      category: p.def.category,
      description: p.def.description,
      codeValue: p.def.codeValue,
    });

    if (p.def.category === 'code' && p.def.codeValue) {
      this.securityCodes.push(p.def.codeValue);
      this.showToast(
        `Recovered ${p.def.name} (${p.def.codeValue}) — ${this.securityCodes.length}/3 Codes`,
      );
      if (this.securityCodes.includes('516') && this.inventory.some((i) => i.id === 'key_principal')) {
        this.completeMission('m_lab_codes');
      }
    } else if (p.def.category === 'clue') {
      this.cluesCount += 1;
      if (this.cluesCount >= 3) {
        this.tryUnlockAchievement('truth_seeker');
      }
      // Show Lore document reader modal
      this.phase = 'puzzle';
      this.activePuzzle = {
        type: 'lore_note',
        title: p.def.loreTitle || p.def.name,
        subtitle: p.def.loreSubtitle || 'Blackwood High Archive',
        body: p.def.loreBody || p.def.description,
      };
      this.heldKeys.clear();
      if (document.pointerLockElement) document.exitPointerLock?.();
    } else {
      this.showToast(`Collected ${p.def.name}`);
    }

    // Check mission completions
    if (p.def.id === 'key_classroom') {
      this.completeMission('m_classroom_key');
    }
    if (
      this.inventory.some((i) => i.id === 'clue_2') &&
      this.inventory.some((i) => i.id === 'code_alpha') &&
      this.inventory.some((i) => i.id === 'key_basement')
    ) {
      this.completeMission('m_library_clues');
    }
    if (
      this.inventory.some((i) => i.id === 'code_beta') &&
      this.inventory.some((i) => i.id === 'key_principal')
    ) {
      this.completeMission('m_lab_codes');
    }
    if (
      this.inventory.some((i) => i.id === 'code_gamma') &&
      this.inventory.some((i) => i.id === 'keycard_exit')
    ) {
      this.completeMission('m_principal_secret');
    }
  }

  private handlePlayerHit(damage: number, isJumpscare: boolean): void {
    this.health = Math.max(0, this.health - damage);
    this.damageHits += 1;
    this.damageFlash = 1.0;
    this.hitstopTimer = 0.055;
    this.shakeIntensity = isJumpscare ? 0.16 : 0.1;

    if (isJumpscare) {
      this.jumpscareTimer = 0.65;
      audioEngine.playJumpscare();
    } else {
      audioEngine.playDamageHit();
    }

    if (this.health <= 0) {
      this.timesCaught += 1;
      this.phase = 'caught';
      this.heldKeys.clear();
      if (document.pointerLockElement) {
        document.exitPointerLock?.();
      }
    }
    this.emitHud();
  }

  private getCurrentMissionIndex(): number {
    for (let i = 0; i < MISSIONS.length; i++) {
      if (!this.missionsCompleted.includes(MISSIONS[i].id)) {
        return i;
      }
    }
    return MISSIONS.length - 1;
  }

  private buildSnapshot(): HudSnapshot {
    const mIdx = this.getCurrentMissionIndex();
    const curMission = MISSIONS[mIdx];

    let compassAngleDeg: number | null = null;
    let compassDist: number | null = null;

    if (this.settings.showCompass && curMission.targetPos) {
      const dx = curMission.targetPos.x - this.playerPos.x;
      const dz = curMission.targetPos.z - this.playerPos.z;
      compassDist = Math.round(Math.hypot(dx, dz));
      const worldAngle = Math.atan2(-dx, -dz); // matches yaw=0 facing -Z
      let rel = worldAngle - this.yaw;
      while (rel > Math.PI) rel -= Math.PI * 2;
      while (rel < -Math.PI) rel += Math.PI * 2;
      compassAngleDeg = Math.round(THREE.MathUtils.radToDeg(rel));
    }

    return {
      phase: this.phase,
      difficulty: this.difficulty,
      health: Math.round(this.health),
      maxHealth: this.maxHealth,
      stamina: Math.round(this.stamina),
      maxStamina: this.maxStamina,
      battery: Math.round(this.battery),
      maxBattery: this.maxBattery,
      flashlightOn: this.flashlightOn,
      isCrouching: this.isCrouching,
      isSprinting: this.isSprinting,
      isHiding: this.isHiding,
      noiseLevel: this.noiseLevel,
      dangerLevel: this.dangerLevel,
      powerRestored: this.powerRestored,
      timeRemaining: Math.ceil(this.timeRemaining),
      elapsedSeconds: Math.round(this.runElapsed),
      score: this.score,
      damageHits: this.damageHits,
      timesCaught: this.timesCaught,
      checkpointName: this.checkpoint.name,
      hasCheckpoint: true,
      missionsCompleted: [...this.missionsCompleted],
      currentMissionIndex: mIdx,
      currentMissionTitle: curMission.title,
      currentMissionDesc: curMission.description,
      compassAngleDeg,
      compassDist,
      promptText: this.promptText,
      toastText: this.toastText,
      inventory: [...this.inventory],
      securityCodes: [...this.securityCodes],
      relicsCount: this.relicsCount,
      cluesCount: this.cluesCount,
      pointerLocked: this.pointerLocked,
      activePuzzle: this.activePuzzle,
      damageFlash: this.damageFlash,
      jumpscareActive: this.jumpscareTimer > 0,
      newlyUnlockedAchievements: [...this.newlyUnlockedAchievements],
      weapons: this.weapons.map((w) => ({ ...w })),
      activeWeaponId: this.activeWeaponId,
      enemiesHunted: this.enemiesHunted,
      hitMarker: this.hitMarker,
    };
  }

  public selectWeapon(id: WeaponId): void {
    const w = this.weapons.find((item) => item.id === id);
    if (!w || !w.unlocked) return;
    this.activeWeaponId = id;
    (Object.keys(this.weaponModels) as WeaponId[]).forEach((k) => {
      this.weaponModels[k].visible = k === id;
    });
    this.emitHud();
  }

  private fireActiveWeapon(): void {
    if (this.phase !== 'playing' || this.isHiding || this.weaponCooldown > 0) {
      return;
    }
    const weapon = this.weapons.find((w) => w.id === this.activeWeaponId);
    if (!weapon || !weapon.unlocked) return;

    if (weapon.maxAmmo > 0 && weapon.ammo <= 0) {
      audioEngine.playWeaponEmpty();
      this.weaponCooldown = 0.25;
      this.showToast(`${weapon.name} is out of ammo! Switch weapons [1-4].`);
      this.emitHud();
      return;
    }

    if (weapon.maxAmmo > 0) {
      weapon.ammo -= 1;
    }

    audioEngine.playWeaponFire(weapon.id);
    this.noiseLevel = Math.max(
      this.noiseLevel,
      weapon.id === 'axe' ? 0.45 : weapon.id === 'shotgun' ? 1.0 : 0.85,
    );

    if (weapon.id === 'axe') {
      this.weaponCooldown = 0.52;
      this.swingProgress = 1.0;
      this.performMeleeHit();
      this.emitHud();
      return;
    }

    // Firearms & Special Fire Gun muzzle flash + recoil
    this.recoilAmount = weapon.id === 'shotgun' ? 0.14 : 0.08;
    this.shakeIntensity = Math.max(
      this.shakeIntensity,
      weapon.id === 'shotgun' ? 0.05 : 0.022,
    );
    this.muzzleLight.color.setHex(
      weapon.id === 'firegun' ? 0xff5500 : 0xffcc66,
    );
    this.muzzleLight.intensity = weapon.id === 'firegun' ? 4.2 : 3.2;
    this.muzzleTimer = 0.065;

    if (weapon.id === 'firegun') {
      this.weaponCooldown = 0.48;
      this.spawnFireboltProjectile();
    } else if (weapon.id === 'shotgun') {
      this.weaponCooldown = 0.78;
      this.performGunRayAttack(5, 0.075, 22, true);
    } else {
      this.weaponCooldown = 0.28;
      this.performGunRayAttack(1, 0.008, 42, false);
    }

    this.emitHud();
  }

  private performMeleeHit(): void {
    const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(this.camera.quaternion);
    const origin = this.camera.position;

    let bestEnemy: EnemyRuntime | null = null;
    let bestDist = 2.55;
    for (const e of this.enemies) {
      if (!e.alive) continue;
      const targetPos = new THREE.Vector3(e.pos.x, e.pos.y + 1.25, e.pos.z);
      const toE = targetPos.sub(origin);
      const dist = toE.length();
      if (dist < bestDist && toE.normalize().dot(dir) > 0.6) {
        bestDist = dist;
        bestEnemy = e;
      }
    }

    if (bestEnemy) {
      if (bestEnemy.type === 'ghost') {
        audioEngine.playGhostDeflect();
        this.spawnBurst(
          new THREE.Vector3(bestEnemy.pos.x, bestEnemy.pos.y + 1.4, bestEnemy.pos.z),
          0x45e0ff,
          8,
        );
        this.setHitMarker('immune');
        this.showToast('Fire Axe passed right through the Ghost! Find the Special Fire Gun!');
      } else {
        const dmg = bestEnemy.type === 'stalker' ? 16 : 38;
        this.applyEnemyDamage(bestEnemy, dmg, dir, 5.0, false);
      }
    }
  }

  private performGunRayAttack(
    pellets: number,
    spread: number,
    dmgPerPellet: number,
    isShotgun: boolean,
  ): void {
    const baseDir = new THREE.Vector3(0, 0, -1).applyQuaternion(
      this.camera.quaternion,
    );
    const origin = this.camera.position.clone();
    let hitGhostNotice = false;

    for (let p = 0; p < pellets; p++) {
      const rayDir = baseDir.clone();
      rayDir.x += (Math.random() - 0.5) * spread;
      rayDir.y += (Math.random() - 0.5) * spread;
      rayDir.z += (Math.random() - 0.5) * spread;
      rayDir.normalize();

      const maxWallDist = this.raycastWallsDistance(origin, rayDir, 28);
      let hitEnemy: EnemyRuntime | null = null;
      let hitDist = maxWallDist;

      for (const e of this.enemies) {
        if (!e.alive) continue;
        const center = new THREE.Vector3(e.pos.x, e.pos.y + 1.15, e.pos.z);
        const toCenter = center.clone().sub(origin);
        const proj = toCenter.dot(rayDir);
        if (proj < 0.2 || proj > hitDist) continue;
        const closest = origin.clone().addScaledVector(rayDir, proj);
        const perp = closest.distanceTo(center);
        if (perp < 0.56) {
          hitDist = proj;
          hitEnemy = e;
        }
      }

      const endPoint = origin.clone().addScaledVector(rayDir, hitDist);
      this.spawnTracer(origin.clone().addScaledVector(rayDir, 0.55), endPoint);

      if (hitEnemy) {
        if (hitEnemy.type === 'ghost') {
          hitGhostNotice = true;
          audioEngine.playGhostDeflect();
          this.spawnBurst(endPoint, 0x45e0ff, 6);
          this.setHitMarker('immune');
        } else {
          const dmg =
            hitEnemy.type === 'stalker'
              ? Math.round(dmgPerPellet * (isShotgun ? 0.55 : 0.4))
              : dmgPerPellet;
          this.applyEnemyDamage(
            hitEnemy,
            dmg,
            rayDir,
            isShotgun ? 4.5 : 2.2,
            false,
          );
        }
      } else {
        this.spawnBurst(endPoint, 0xfbbf24, 3);
      }
    }

    if (hitGhostNotice) {
      this.showToast(
        'Normal bullets cannot harm the Ghost! Hunt Ghosts with the Special Fire Gun!',
      );
    }
  }

  private spawnFireboltProjectile(): void {
    const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(
      this.camera.quaternion,
    );
    const startPos = this.camera.position
      .clone()
      .addScaledVector(dir, 0.65);
    startPos.y -= 0.08;

    const mesh = new THREE.Group();
    const core = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 10, 10),
      new THREE.MeshStandardMaterial({
        color: 0xffdd55,
        emissive: 0xff5500,
        emissiveIntensity: 3.2,
      }),
    );
    const halo = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 10, 10),
      new THREE.MeshStandardMaterial({
        color: 0xff4500,
        emissive: 0xff2200,
        emissiveIntensity: 2.0,
        transparent: true,
        opacity: 0.45,
      }),
    );
    const glow = new THREE.PointLight(0xff6600, 2.5, 6.5, 2);
    mesh.add(core, halo, glow);
    mesh.position.copy(startPos);
    this.scene.add(mesh);

    this.projectiles.push({
      mesh,
      pos: startPos,
      vel: dir.multiplyScalar(22),
      life: 1.6,
      kind: 'fire',
    });
  }

  private spawnTracer(start: THREE.Vector3, end: THREE.Vector3): void {
    const dist = start.distanceTo(end);
    if (dist < 0.2) return;
    const mesh = new THREE.Group();
    const geo = new THREE.CylinderGeometry(0.012, 0.012, dist, 6);
    geo.rotateX(Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({
      color: 0xfde047,
      transparent: true,
      opacity: 0.75,
    });
    const beam = new THREE.Mesh(geo, mat);
    mesh.add(beam);
    mesh.position.copy(start).lerp(end, 0.5);
    mesh.lookAt(end);
    this.scene.add(mesh);
    this.projectiles.push({
      mesh,
      pos: mesh.position.clone(),
      vel: new THREE.Vector3(),
      life: 0.07,
      kind: 'tracer',
    });
  }

  private spawnBurst(pos: THREE.Vector3, colorHex: number, count: number): void {
    const geo = new THREE.SphereGeometry(0.045, 6, 6);
    const mat = new THREE.MeshBasicMaterial({ color: colorHex });
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(geo, mat);
      m.position.copy(pos);
      this.scene.add(m);
      this.particles.push({
        mesh: m,
        vel: new THREE.Vector3(
          (Math.random() - 0.5) * 4.5,
          1.2 + Math.random() * 2.8,
          (Math.random() - 0.5) * 4.5,
        ),
        life: 0.35 + Math.random() * 0.2,
        maxLife: 0.55,
      });
    }
  }

  private raycastWallsDistance(
    origin: THREE.Vector3,
    dir: THREE.Vector3,
    maxDist: number,
  ): number {
    const step = 0.25;
    const probe = origin.clone();
    for (let d = step; d <= maxDist; d += step) {
      probe.copy(origin).addScaledVector(dir, d);
      const floor = getFloorY(probe.x, probe.z);
      if (probe.y < floor || probe.y > floor + 3.85) return d;
      for (let i = 0; i < STATIC_WALLS.length; i++) {
        const w = STATIC_WALLS[i];
        if (
          probe.x >= w.minX &&
          probe.x <= w.maxX &&
          probe.z >= w.minZ &&
          probe.z <= w.maxZ &&
          probe.y >= w.minY &&
          probe.y <= w.maxY
        ) {
          return d;
        }
      }
      for (let i = 0; i < this.world.doors.length; i++) {
        const door = this.world.doors[i];
        if (!door.isOpen && door.openProgress < 0.5) {
          if (
            probe.x >= door.collider.minX &&
            probe.x <= door.collider.maxX &&
            probe.z >= door.collider.minZ &&
            probe.z <= door.collider.maxZ &&
            probe.y >= door.def.y &&
            probe.y <= door.def.y + 2.8
          ) {
            return d;
          }
        }
      }
    }
    return maxDist;
  }

  private applyEnemyDamage(
    e: EnemyRuntime,
    damage: number,
    dir: THREE.Vector3,
    knockback: number,
    isFire: boolean,
  ): void {
    e.hp -= damage;
    e.hitFlashTimer = 0.14;
    e.state = 'chase';
    e.stateTimer = 6.0;
    e.investigateTarget = e.investigateTarget ?? new THREE.Vector3();
    e.investigateTarget.copy(this.playerPos);
    e.knockbackVel.set(dir.x * knockback, 0, dir.z * knockback);

    if (isFire) {
      e.burnTimer = 3.0;
    }

    const hitPos = new THREE.Vector3(e.pos.x, e.pos.y + 1.25, e.pos.z);
    this.spawnBurst(hitPos, isFire ? 0xff6600 : 0xb91c1c, isFire ? 12 : 8);

    if (e.hp <= 0) {
      e.hp = 0;
      e.alive = false;
      e.rig.group.visible = false;
      e.respawnTimer = this.difficulty === 'nightmare' ? 45 : 0;
      this.setHitMarker('kill');
      this.handleEnemyKilled(e);
    } else {
      this.setHitMarker('hit');
    }
  }

  private handleEnemyKilled(e: EnemyRuntime): void {
    const isGhost = e.type === 'ghost';
    audioEngine.playEnemyBanish(isGhost);
    const pts =
      e.type === 'stalker'
        ? 500
        : isGhost
          ? 450
          : e.type === 'skeleton'
            ? 250
            : 200;
    this.score += pts;
    this.enemiesHunted += 1;

    this.spawnBurst(
      new THREE.Vector3(e.pos.x, e.pos.y + 1.2, e.pos.z),
      isGhost ? 0xff7722 : 0xdc2626,
      18,
    );

    if (isGhost) {
      this.tryUnlockAchievement('ghost_exorcist');
      this.showToast(`Ghost Teacher Banished with Fire! (+${pts} pts)`);
    } else {
      const label =
        e.type === 'stalker'
          ? 'Shadow Stalker'
          : e.type === 'skeleton'
            ? 'Guard Skeleton'
            : 'Zombie Student';
      this.showToast(`${label} Hunted! (+${pts} pts)`);
    }

    if (this.enemiesHunted >= 3) {
      this.tryUnlockAchievement('zombie_hunter');
    }
  }

  private setHitMarker(kind: 'hit' | 'immune' | 'kill'): void {
    this.hitMarker = kind;
    this.hitMarkerTimer = 0.24;
  }

  private updateWeaponViewmodel(dt: number): void {
    this.recoilAmount = THREE.MathUtils.damp(this.recoilAmount, 0, 14, dt);
    if (this.swingProgress > 0) {
      this.swingProgress = Math.max(0, this.swingProgress - dt * 3.4);
    }

    const swayX = Math.sin(this.walkBob * 0.5) * 0.012;
    const swayY = Math.abs(Math.cos(this.walkBob * 0.5)) * 0.012;
    const swingAngle = Math.sin(this.swingProgress * Math.PI) * 1.15;

    this.weaponRig.position.set(
      0.24 + swayX - swingAngle * 0.14,
      -0.22 - swayY + (this.activeWeaponId === 'axe' ? swingAngle * 0.08 : 0),
      -0.44 + this.recoilAmount - swingAngle * 0.12,
    );
    this.weaponRig.rotation.set(
      this.recoilAmount * 2.2 - swingAngle * 0.9,
      swingAngle * 0.5,
      0,
    );
  }

  private updateCombatEffects(dt: number): void {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const pr = this.projectiles[i];
      pr.life -= dt;
      if (pr.kind === 'fire') {
        pr.pos.addScaledVector(pr.vel, dt);
        pr.mesh.position.copy(pr.pos);
        pr.mesh.rotation.y += dt * 10;

        let hitSomething = false;
        // Check enemy collision
        for (const e of this.enemies) {
          if (!e.alive) continue;
          const distXZ = Math.hypot(e.pos.x - pr.pos.x, e.pos.z - pr.pos.z);
          if (distXZ < 0.72 && pr.pos.y >= e.pos.y && pr.pos.y <= e.pos.y + 2.2) {
            const dir = pr.vel.clone().normalize();
            const dmg = e.type === 'ghost' ? 68 : e.type === 'stalker' ? 58 : 65;
            this.applyEnemyDamage(e, dmg, dir, 3.6, true);
            hitSomething = true;
            break;
          }
        }
        // Check wall/floor collision
        if (!hitSomething) {
          const floor = getFloorY(pr.pos.x, pr.pos.z);
          if (pr.pos.y < floor || pr.pos.y > floor + 3.85) {
            hitSomething = true;
          } else {
            for (let wIdx = 0; wIdx < STATIC_WALLS.length; wIdx++) {
              const w = STATIC_WALLS[wIdx];
              if (
                pr.pos.x >= w.minX &&
                pr.pos.x <= w.maxX &&
                pr.pos.z >= w.minZ &&
                pr.pos.z <= w.maxZ &&
                pr.pos.y >= w.minY &&
                pr.pos.y <= w.maxY
              ) {
                hitSomething = true;
                break;
              }
            }
          }
          if (hitSomething) {
            this.spawnBurst(pr.pos, 0xff5500, 10);
          }
        }
        if (hitSomething) pr.life = 0;
      }

      if (pr.life <= 0) {
        this.scene.remove(pr.mesh);
        this.projectiles.splice(i, 1);
      }
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= dt;
      pt.vel.y -= 9.8 * dt;
      pt.mesh.position.addScaledVector(pt.vel, dt);
      pt.mesh.scale.setScalar(Math.max(0.1, pt.life / pt.maxLife));
      if (pt.life <= 0) {
        this.scene.remove(pt.mesh);
        this.particles.splice(i, 1);
      }
    }
  }

  private emitHud(): void {
    this.onHudUpdate(this.buildSnapshot());
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);

    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onWindowBlur);
    window.removeEventListener('wheel', this.onWheel);
    document.removeEventListener('pointerlockchange', this.onPointerLockChange);
    document.removeEventListener('mousemove', this.onMouseMove);
    this.renderer.domElement.removeEventListener('mousedown', this.onMouseDown);
    window.removeEventListener('mouseup', this.onMouseUp);

    this.mats.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
