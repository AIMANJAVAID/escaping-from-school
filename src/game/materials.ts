import * as THREE from 'three';

export interface MaterialLibrary {
  floorTile: THREE.MeshStandardMaterial;
  basementFloor: THREE.MeshStandardMaterial;
  corridorWall: THREE.MeshStandardMaterial;
  basementWall: THREE.MeshStandardMaterial;
  ceiling: THREE.MeshStandardMaterial;
  woodDark: THREE.MeshStandardMaterial;
  woodDesk: THREE.MeshStandardMaterial;
  lockerSteel: THREE.MeshStandardMaterial;
  rustedPipe: THREE.MeshStandardMaterial;
  bloodDecal: THREE.MeshStandardMaterial;
  chalkboard: THREE.MeshStandardMaterial;
  curtain: THREE.MeshStandardMaterial;
  glassPane: THREE.MeshPhysicalMaterial;
  exitSignMat: THREE.MeshStandardMaterial;
  doorLocked: THREE.MeshStandardMaterial;
  doorUnlocked: THREE.MeshStandardMaterial;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function configureTex(
  canvas: HTMLCanvasElement,
  repeatX: number,
  repeatY: number,
  maxAnisotropy: number,
  isColor = true,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createMaterialLibrary(
  renderer: THREE.WebGLRenderer,
  isSoftwareGl: boolean,
): MaterialLibrary {
  const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const textures: THREE.Texture[] = [];
  const materials: THREE.Material[] = [];

  const regTex = (t: THREE.Texture) => {
    textures.push(t);
    return t;
  };
  const regMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  // 1. Cracked Linoleum School Tile Floor
  const [tileC, tileCtx] = makeCanvas(512, 512);
  tileCtx.fillStyle = '#2b2d30';
  tileCtx.fillRect(0, 0, 512, 512);
  const tileSize = 128;
  for (let y = 0; y < 512; y += tileSize) {
    for (let x = 0; x < 512; x += tileSize) {
      const checker = ((x / tileSize + y / tileSize) % 2) === 0;
      const shade = checker ? 46 : 36;
      tileCtx.fillStyle = `rgb(${shade}, ${shade + 3}, ${shade + 1})`;
      tileCtx.fillRect(x + 2, y + 2, tileSize - 4, tileSize - 4);
      // Scuffs & grime speckles
      for (let i = 0; i < 45; i++) {
        tileCtx.fillStyle =
          Math.random() > 0.5 ? 'rgba(12,14,16,0.22)' : 'rgba(90,95,88,0.08)';
        tileCtx.fillRect(
          x + Math.random() * tileSize,
          y + Math.random() * tileSize,
          2 + Math.random() * 6,
          1 + Math.random() * 4,
        );
      }
    }
  }
  // Grout lines & hairline cracks
  tileCtx.strokeStyle = '#141618';
  tileCtx.lineWidth = 3;
  for (let i = 0; i <= 512; i += tileSize) {
    tileCtx.beginPath();
    tileCtx.moveTo(i, 0);
    tileCtx.lineTo(i, 512);
    tileCtx.stroke();
    tileCtx.beginPath();
    tileCtx.moveTo(0, i);
    tileCtx.lineTo(512, i);
    tileCtx.stroke();
  }
  const tileTex = regTex(configureTex(tileC, 18, 18, maxAniso, true));

  // 2. Peeling Stained Plaster & Wainscoting Wall
  const [wallC, wallCtx] = makeCanvas(512, 512);
  wallCtx.fillStyle = '#333638';
  wallCtx.fillRect(0, 0, 512, 310);
  // Lower wainscoting panel
  wallCtx.fillStyle = '#222629';
  wallCtx.fillRect(0, 310, 512, 202);
  wallCtx.fillStyle = '#16191b';
  wallCtx.fillRect(0, 304, 512, 10);
  // Grime & water damage streaks
  for (let i = 0; i < 90; i++) {
    const gx = Math.random() * 512;
    const gy = Math.random() * 512;
    const gw = 10 + Math.random() * 35;
    const gh = 18 + Math.random() * 90;
    const g = wallCtx.createLinearGradient(gx, gy, gx, gy + gh);
    g.addColorStop(0, 'rgba(12, 14, 12, 0.25)');
    g.addColorStop(1, 'rgba(12, 14, 12, 0)');
    wallCtx.fillStyle = g;
    wallCtx.fillRect(gx, gy, gw, gh);
  }
  const wallTex = regTex(configureTex(wallC, 8, 1, maxAniso, true));

  // 3. Damp Concrete Basement
  const [concC, concCtx] = makeCanvas(512, 512);
  concCtx.fillStyle = '#25272a';
  concCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 1600; i++) {
    const v = 24 + Math.floor(Math.random() * 32);
    concCtx.fillStyle = `rgba(${v},${v + 2},${v + 3},0.35)`;
    concCtx.fillRect(
      Math.random() * 512,
      Math.random() * 512,
      2 + Math.random() * 5,
      2 + Math.random() * 5,
    );
  }
  const concTex = regTex(configureTex(concC, 6, 6, maxAniso, true));

  // 4. Aged Oak Wood
  const [woodC, woodCtx] = makeCanvas(256, 256);
  woodCtx.fillStyle = '#3b281c';
  woodCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 3) {
    woodCtx.fillStyle =
      Math.random() > 0.5 ? 'rgba(22,12,6,0.32)' : 'rgba(84,56,36,0.18)';
    woodCtx.fillRect(0, y, 256, 1 + Math.random() * 2);
  }
  const woodTex = regTex(configureTex(woodC, 2, 2, maxAniso, true));

  // 5. Brushed / Rusted Locker Steel
  const [steelC, steelCtx] = makeCanvas(256, 256);
  steelCtx.fillStyle = '#37424a';
  steelCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 2) {
    steelCtx.fillStyle = 'rgba(255,255,255,0.03)';
    steelCtx.fillRect(0, y, 256, 1);
  }
  for (let i = 0; i < 24; i++) {
    steelCtx.fillStyle = 'rgba(92, 46, 24, 0.25)';
    steelCtx.beginPath();
    steelCtx.arc(
      Math.random() * 256,
      Math.random() * 256,
      4 + Math.random() * 14,
      0,
      Math.PI * 2,
    );
    steelCtx.fill();
  }
  const steelTex = regTex(configureTex(steelC, 1, 1, maxAniso, true));

  // 6. Chalkboard Texture with Eerie Clues
  const [chalkC, chalkCtx] = makeCanvas(512, 256);
  chalkCtx.fillStyle = '#18241d';
  chalkCtx.fillRect(0, 0, 512, 256);
  // Chalk dust smudge
  chalkCtx.fillStyle = 'rgba(210, 225, 215, 0.08)';
  chalkCtx.fillRect(30, 30, 450, 190);
  chalkCtx.fillStyle = 'rgba(225, 232, 226, 0.78)';
  chalkCtx.font = 'bold 26px Georgia, serif';
  chalkCtx.fillText('BLACKWOOD HIGH - OCT 31, 1998', 36, 56);
  chalkCtx.font = '20px monospace';
  chalkCtx.fillText('BREAKER SEQUENCE: 3 - 1 - 4 - 2', 36, 108);
  chalkCtx.fillStyle = 'rgba(210, 80, 80, 0.85)';
  chalkCtx.font = 'bold 24px Georgia, serif';
  chalkCtx.fillText('TURN OFF YOUR LIGHT WHEN IT WATCHES', 36, 164);
  chalkCtx.fillStyle = 'rgba(215, 220, 215, 0.65)';
  chalkCtx.font = '18px monospace';
  chalkCtx.fillText('HIDE INSIDE LOCKERS [E]', 36, 210);
  const chalkTex = regTex(configureTex(chalkC, 1, 1, maxAniso, true));
  chalkTex.wrapS = THREE.ClampToEdgeWrapping;
  chalkTex.wrapT = THREE.ClampToEdgeWrapping;

  // 7. Blood Splatter Decal Texture
  const [bloodC, bloodCtx] = makeCanvas(256, 256);
  bloodCtx.clearRect(0, 0, 256, 256);
  const rad = bloodCtx.createRadialGradient(128, 128, 12, 128, 128, 95);
  rad.addColorStop(0, 'rgba(95, 6, 8, 0.92)');
  rad.addColorStop(0.55, 'rgba(72, 4, 6, 0.72)');
  rad.addColorStop(1, 'rgba(40, 0, 0, 0)');
  bloodCtx.fillStyle = rad;
  bloodCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 28; i++) {
    const a = Math.random() * Math.PI * 2;
    const d = 30 + Math.random() * 82;
    bloodCtx.fillStyle = 'rgba(85, 5, 8, 0.85)';
    bloodCtx.beginPath();
    bloodCtx.arc(
      128 + Math.cos(a) * d,
      128 + Math.sin(a) * d,
      2 + Math.random() * 7,
      0,
      Math.PI * 2,
    );
    bloodCtx.fill();
  }
  const bloodTex = regTex(configureTex(bloodC, 1, 1, maxAniso, true));
  bloodTex.wrapS = THREE.ClampToEdgeWrapping;
  bloodTex.wrapT = THREE.ClampToEdgeWrapping;

  return {
    floorTile: regMat(
      new THREE.MeshStandardMaterial({
        map: tileTex,
        roughness: 0.62,
        metalness: 0.08,
      }),
    ),
    basementFloor: regMat(
      new THREE.MeshStandardMaterial({
        map: concTex,
        color: 0x7e858c,
        roughness: 0.85,
        metalness: 0.05,
      }),
    ),
    corridorWall: regMat(
      new THREE.MeshStandardMaterial({
        map: wallTex,
        roughness: 0.88,
        metalness: 0.04,
      }),
    ),
    basementWall: regMat(
      new THREE.MeshStandardMaterial({
        map: concTex,
        color: 0x6b7075,
        roughness: 0.92,
        metalness: 0.05,
      }),
    ),
    ceiling: regMat(
      new THREE.MeshStandardMaterial({
        color: 0x181b1e,
        roughness: 0.95,
        metalness: 0.02,
      }),
    ),
    woodDark: regMat(
      new THREE.MeshStandardMaterial({
        map: woodTex,
        color: 0x8f6b54,
        roughness: 0.72,
        metalness: 0.05,
      }),
    ),
    woodDesk: regMat(
      new THREE.MeshStandardMaterial({
        map: woodTex,
        color: 0xb68a65,
        roughness: 0.58,
        metalness: 0.05,
      }),
    ),
    lockerSteel: regMat(
      new THREE.MeshStandardMaterial({
        map: steelTex,
        roughness: 0.42,
        metalness: 0.72,
      }),
    ),
    rustedPipe: regMat(
      new THREE.MeshStandardMaterial({
        map: steelTex,
        color: 0x6b4b3e,
        roughness: 0.55,
        metalness: 0.78,
      }),
    ),
    bloodDecal: regMat(
      new THREE.MeshStandardMaterial({
        map: bloodTex,
        transparent: true,
        roughness: 0.22,
        metalness: 0.12,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      }),
    ),
    chalkboard: regMat(
      new THREE.MeshStandardMaterial({
        map: chalkTex,
        roughness: 0.85,
        metalness: 0.02,
      }),
    ),
    curtain: regMat(
      new THREE.MeshStandardMaterial({
        color: 0x3b3532,
        roughness: 0.92,
        metalness: 0.0,
        side: THREE.DoubleSide,
      }),
    ),
    glassPane: regMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x9ab8c8,
        roughness: 0.08,
        metalness: 0.0,
        transmission: isSoftwareGl ? 0 : 0.85,
        transparent: true,
        opacity: isSoftwareGl ? 0.35 : 0.92,
        ior: 1.52,
        thickness: 0.2,
        depthWrite: false,
      }),
    ),
    exitSignMat: regMat(
      new THREE.MeshStandardMaterial({
        color: 0x991111,
        emissive: 0xff2222,
        emissiveIntensity: 1.8,
        roughness: 0.3,
      }),
    ),
    doorLocked: regMat(
      new THREE.MeshStandardMaterial({
        color: 0x5c2626,
        map: woodTex,
        roughness: 0.65,
        metalness: 0.1,
      }),
    ),
    doorUnlocked: regMat(
      new THREE.MeshStandardMaterial({
        color: 0x564336,
        map: woodTex,
        roughness: 0.6,
        metalness: 0.08,
      }),
    ),
    dispose: () => {
      textures.forEach((t) => t.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
