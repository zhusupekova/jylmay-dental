import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';

export type ToothExpression =
  | 'nervous'
  | 'inhale'
  | 'happy'
  | 'curious'
  | 'sleepy'
  | 'admiring'
  | 'wink';

export type RepairStep = 'numb' | 'clean' | 'fill' | 'seal';

export type TreatmentPreviewId =
  | 'fill'
  | 'white'
  | 'align'
  | 'implant'
  | 'canal'
  | 'crown'
  | null;

export interface ToothStageProps {
  chapter: number;
  inPartB: boolean;
  isCalm: boolean;
  breatheProgress: number;
  isInhaling: boolean;
  waitingAlert: boolean;
  repairStep: RepairStep;
  activeTreatment: TreatmentPreviewId;
  bookingCelebration: boolean;
  onToothHoldStart?: () => void;
  onToothHoldEnd?: () => void;
}

// Pre-allocated math helpers outside render loop (zero GC)
const _targetColorKey = new THREE.Color();
const _targetColorRim = new THREE.Color();
const _targetColorHemiSky = new THREE.Color();
const _targetMoteColor = new THREE.Color();
const _lookVec = new THREE.Vector3();
const _dummy = new THREE.Object3D();

/**
 * Computes front surface Z offset on our rounded-squircle molar crown
 * so every 3D facial feature sits flush along the curved enamel.
 */
function crownFrontZ(x: number, y: number): number {
  const ny = THREE.MathUtils.clamp((y - 0.25) / 0.85, -1, 1);
  const nx = THREE.MathUtils.clamp(x / 1.05, -1, 1);
  const radial = Math.sqrt(Math.max(0, 1 - ny * ny * 0.26 - nx * nx * 0.42));
  return 0.86 * radial + 0.04;
}

function createMolarCrownGeometry(): THREE.BufferGeometry {
  const geom = new THREE.SphereGeometry(1, 76, 68);
  const pos = geom.attributes.position;
  const colors = new Float32Array(pos.count * 3);

  const cuspWhite = new THREE.Color(0xfefcf6);
  const fossaWarm = new THREE.Color(0xf2e8d4);
  const collarIvory = new THREE.Color(0xf1e3ca);
  const tmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x0 = pos.getX(i);
    const y0 = pos.getY(i);
    const z0 = pos.getZ(i);

    // Superellipsoid squircle shaping in XZ so molar has soft rounded corners
    const horizLen = Math.hypot(x0, z0);
    let sx = x0;
    let sz = z0;
    if (horizLen > 1e-5) {
      const ca = x0 / horizLen;
      const sa = z0 / horizLen;
      const p = 3.2; // soft pillowy rounded cube
      const superR = Math.pow(
        Math.pow(Math.abs(ca), p) + Math.pow(Math.abs(sa), p),
        -1 / p
      );
      const blend = THREE.MathUtils.smoothstep(y0, -0.45, 0.45);
      const radScale = THREE.MathUtils.lerp(1.0, Math.min(1.18, superR), blend * 0.65);
      sx *= radScale;
      sz *= radScale;
    }

    // Width/depth proportions & crown height mapping
    let x = sx * 1.04;
    let z = sz * 0.82;
    let y = y0 * 0.82 + 0.28; // crown spans roughly y = -0.54 to +1.10

    // Upper crown bulge + 4 anatomical rounded molar cusps + developmental grooves
    let grooveShade = 0;
    if (y0 > -0.1) {
      const crownT = (y0 + 0.1) / 1.1;
      const shoulder = 1 + 0.12 * Math.sin(crownT * Math.PI * 0.82);
      x *= shoulder;
      z *= 1 + 0.08 * Math.sin(crownT * Math.PI * 0.82);

      // Gentle front/back buccal-lingual groove for tactile tooth realism
      const vertGroove = Math.exp(-x0 * x0 * 18) * Math.max(0, Math.abs(z0) - 0.35) * crownT;
      z -= Math.sign(z0) * vertGroove * 0.055;

      if (y0 > 0.34) {
        const topT = (y0 - 0.34) / 0.66;
        // 4 soft molar cusps in the 4 quadrants
        const c1 = Math.exp(-(Math.pow(x0 - 0.46, 2) + Math.pow(z0 - 0.38, 2)) * 3.8);
        const c2 = Math.exp(-(Math.pow(x0 + 0.46, 2) + Math.pow(z0 - 0.38, 2)) * 3.8);
        const c3 = Math.exp(-(Math.pow(x0 - 0.46, 2) + Math.pow(z0 + 0.38, 2)) * 3.8);
        const c4 = Math.exp(-(Math.pow(x0 + 0.46, 2) + Math.pow(z0 + 0.38, 2)) * 3.8);
        const cusps = (c1 + c2 + c3 + c4) * 0.13 * Math.pow(topT, 1.3);

        // Soft occlusal central fossa dimple
        const fossa = -0.11 * Math.pow(topT, 1.65) * Math.exp(-(x0 * x0 + z0 * z0) * 3.8);
        y += cusps + fossa;
        grooveShade = Math.max(0, -fossa * 4.5);
      }
    } else {
      // Soft cervical taper & gentle arch between the two roots
      const baseT = Math.min(1, (-0.1 - y0) / 0.9);
      const neckTaper = 1 - 0.18 * Math.pow(baseT, 1.15);
      x *= neckTaper;
      z *= neckTaper * (1 - 0.12 * baseT);
      // Slight saddle lift in the middle so twin roots tuck naturally into furcation
      const furcationLift = Math.exp(-x0 * x0 * 8.0) * Math.pow(baseT, 1.5) * 0.24;
      y += furcationLift;
    }

    pos.setXYZ(i, x, y, z);

    // Subtle porcelain-to-cervix vertex shading + occlusal groove warmth
    const neckBlend = THREE.MathUtils.smoothstep(y, 0.25, -0.45);
    tmp.copy(cuspWhite).lerp(collarIvory, neckBlend * 0.85);
    tmp.lerp(fossaWarm, Math.min(0.65, grooveShade));
    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }

  geom.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geom.computeVertexNormals();
  return geom;
}

function createSculptedRootGeometry(side: -1 | 1): THREE.BufferGeometry {
  // Parametric curved tapered root lofted along a smooth anatomical Bezier curve
  const lengthSteps = 32;
  const radialSteps = 36;
  const positions: number[] = [];
  const colors: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(side * 0.34, -0.02, 0),
    new THREE.Vector3(side * 0.45, -0.42, 0.01),
    new THREE.Vector3(side * 0.51, -0.86, 0.02),
    new THREE.Vector3(side * 0.44, -1.19, 0),
    new THREE.Vector3(side * 0.39, -1.28, -0.01),
  ]);

  const topCol = new THREE.Color(0xf3e8d4);
  const tipCol = new THREE.Color(0xe6d2b1);
  const tmp = new THREE.Color();

  for (let i = 0; i <= lengthSteps; i++) {
    const t = i / lengthSteps;
    const pt = curve.getPoint(t);
    const tangent = curve.getTangent(t);

    // Smooth root radius tapering cleanly to a plump rounded apex
    let r = 0.44 * (1 - 0.56 * Math.pow(t, 0.85));
    if (t > 0.82) {
      const capT = (t - 0.82) / 0.18;
      r *= Math.sqrt(Math.max(0.002, 1 - capT * capT));
    }

    const normal = new THREE.Vector3(-tangent.y, tangent.x, 0).normalize();
    const binormal = new THREE.Vector3(0, 0, 1);

    tmp.copy(topCol).lerp(tipCol, Math.pow(t, 1.1));

    for (let j = 0; j <= radialSteps; j++) {
      const u = j / radialSteps;
      const theta = u * Math.PI * 2;
      const rx = Math.cos(theta) * r * 1.04;
      const rz = Math.sin(theta) * r * 0.92; // slightly broader laterally

      const vx = pt.x + normal.x * rx + binormal.x * rz;
      const vy = pt.y + normal.y * rx + binormal.y * rz;
      const vz = pt.z + normal.z * rx + binormal.z * rz;

      positions.push(vx, vy, vz);
      colors.push(tmp.r, tmp.g, tmp.b);
      uvs.push(u, t);
    }
  }

  const rowStride = radialSteps + 1;
  for (let i = 0; i < lengthSteps; i++) {
    for (let j = 0; j < radialSteps; j++) {
      const a = i * rowStride + j;
      const b = (i + 1) * rowStride + j;
      const c = (i + 1) * rowStride + (j + 1);
      const d = i * rowStride + (j + 1);
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

function createMicroEnamelBumpTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 4) {
    const v = Math.round(128 + Math.sin(y * 0.34) * 12);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(0, y, 256, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 3);
  return tex;
}

function createKnitTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#6db3a4';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.lineWidth = 3;
  for (let y = 0; y < 256; y += 16) {
    for (let x = 0; x < 256; x += 16) {
      ctx.beginPath();
      ctx.moveTo(x, y + 8);
      ctx.lineTo(x + 8, y);
      ctx.lineTo(x + 16, y + 8);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 2);
  return tex;
}

function createMagazineCoverTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 320;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#2d6875';
  ctx.fillRect(0, 0, 256, 320);

  ctx.fillStyle = '#f8f2e4';
  ctx.fillRect(16, 20, 224, 46);
  ctx.fillStyle = '#1b353b';
  ctx.font = 'bold 21px Georgia, serif';
  ctx.fillText('ЗДОРОВЬЕ', 28, 51);

  ctx.fillStyle = '#9fdcc3';
  ctx.beginPath();
  ctx.arc(128, 178, 58, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#f2c94c';
  ctx.beginPath();
  ctx.arc(154, 154, 22, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(248,242,228,0.8)';
  ctx.fillRect(24, 266, 150, 8);
  ctx.fillRect(24, 284, 110, 8);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 128, 12, 128, 128, 120);
  grad.addColorStop(0, 'rgba(18, 36, 42, 0.44)');
  grad.addColorStop(0.5, 'rgba(18, 36, 42, 0.16)');
  grad.addColorStop(1, 'rgba(18, 36, 42, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(c);
}

function createTeardropGeometry(): THREE.BufferGeometry {
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= 20; i++) {
    const t = i / 20;
    const y = (t - 0.5) * 0.24;
    const r = 0.085 * Math.sin(Math.PI * t) * Math.pow(1 - t * 0.55, 0.75);
    pts.push(new THREE.Vector2(Math.max(0.001, r), y));
  }
  return new THREE.LatheGeometry(pts, 20);
}

export function ToothStage({
  chapter,
  inPartB,
  isCalm,
  breatheProgress,
  isInhaling,
  waitingAlert,
  repairStep,
  activeTreatment,
  bookingCelebration,
  onToothHoldStart,
  onToothHoldEnd,
}: ToothStageProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const stateRef = useRef({
    chapter,
    inPartB,
    isCalm,
    breatheProgress,
    isInhaling,
    waitingAlert,
    repairStep,
    activeTreatment,
    bookingCelebration,
    onToothHoldStart,
    onToothHoldEnd,
  });

  stateRef.current = {
    chapter,
    inPartB,
    isCalm,
    breatheProgress,
    isInhaling,
    waitingAlert,
    repairStep,
    activeTreatment,
    bookingCelebration,
    onToothHoldStart,
    onToothHoldEnd,
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    const renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(
      container.clientWidth || window.innerWidth,
      container.clientHeight || window.innerHeight
    );
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const handleContextLost = (e: Event) => e.preventDefault();
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);

    const scene = new THREE.Scene();

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envRT = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envRT.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(
      34,
      (container.clientWidth || window.innerWidth) /
        (container.clientHeight || window.innerHeight),
      0.1,
      100
    );
    camera.position.set(0, 0.14, 7.6);

    // 3-Point Studio Lighting + RectAreaLight Softboxes
    const hemiLight = new THREE.HemisphereLight(0xf6fbff, 0xbecdc8, 1.08);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfffaf2, 2.05);
    keyLight.position.set(3.8, 5.4, 5.6);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 18;
      keyLight.shadow.camera.left = -4;
      keyLight.shadow.camera.right = 4;
      keyLight.shadow.camera.top = 4;
      keyLight.shadow.camera.bottom = -4;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x9fdcc3, 1.75);
    rimLight.position.set(-4.4, 2.6, -3.5);
    scene.add(rimLight);

    if (!isSoftwareGl) {
      RectAreaLightUniformsLib.init();
      const softboxTop = new THREE.RectAreaLight(0xffffff, 2.5, 3.8, 1.8);
      softboxTop.position.set(1.2, 4.4, 2.9);
      softboxTop.lookAt(0.4, 0, 0);
      scene.add(softboxTop);
    }

    const cureSpot = new THREE.PointLight(0x4aa8ff, 0, 5.5);
    cureSpot.position.set(0.9, 1.15, 1.45);
    scene.add(cureSpot);

    // Floating Ambient Motes (InstancedMesh)
    const moteCount = 28;
    const moteGeom = new THREE.OctahedronGeometry(0.036, 1);
    const moteMat = new THREE.MeshBasicMaterial({
      color: 0x9fdcc3,
      transparent: true,
      opacity: 0.42,
    });
    const moteMesh = new THREE.InstancedMesh(moteGeom, moteMat, moteCount);
    moteMesh.frustumCulled = false;
    const moteSeeds = Array.from({ length: moteCount }, (_, i) => ({
      x: Math.sin(i * 12.7) * 4.2,
      y: Math.cos(i * 5.3) * 2.7,
      z: -1.4 - (i % 5) * 0.65,
      speed: 0.35 + (i % 7) * 0.09,
      phase: i * 1.1,
      scale: 0.55 + (i % 4) * 0.25,
    }));
    scene.add(moteMesh);

    const toothRoot = new THREE.Group();
    scene.add(toothRoot);

    const rigGroup = new THREE.Group();
    toothRoot.add(rigGroup);

    // Ground Contact Shadow
    const contactShadowTex = createContactShadowTexture();
    const contactShadowMat = new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
    });
    const contactShadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(2.65, 1.5),
      contactShadowMat
    );
    contactShadowPlane.rotation.x = -Math.PI * 0.45;
    contactShadowPlane.position.set(0, -1.52, -0.05);
    scene.add(contactShadowPlane);

    // 1. Composite Sculpted Anatomical Tooth Body (Squircle Crown + Twin Curved Roots)
    const crownGeom = createMolarCrownGeometry();
    const rootLeftGeom = createSculptedRootGeometry(-1);
    const rootRightGeom = createSculptedRootGeometry(1);
    const bumpTex = createMicroEnamelBumpTexture();

    const enamelMat = new THREE.MeshPhysicalMaterial({
      vertexColors: true,
      roughness: 0.17,
      metalness: 0.01,
      clearcoat: 0.96,
      clearcoatRoughness: 0.1,
      iridescence: 0.15,
      iridescenceIOR: 1.33,
      sheen: 0.28,
      sheenRoughness: 0.45,
      sheenColor: new THREE.Color(0xfff1dc),
      emissive: new THREE.Color(0x281e12),
      emissiveIntensity: 0.12,
      bumpMap: bumpTex,
      bumpScale: 0.006,
      transparent: true,
      opacity: 1,
    });

    // Subtle warm porcelain Fresnel rim-scatter via onBeforeCompile
    enamelMat.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <dithering_fragment>',
        `
        float fresnelRim = pow(1.0 - clamp(abs(dot(normalize(vNormal), normalize(vViewPosition))), 0.0, 1.0), 2.6);
        gl_FragColor.rgb += vec3(0.11, 0.085, 0.055) * fresnelRim;
        #include <dithering_fragment>
        `
      );
    };

    const toothHitProxy = new THREE.Group();
    const crownMesh = new THREE.Mesh(crownGeom, enamelMat);
    const rootLeftMesh = new THREE.Mesh(rootLeftGeom, enamelMat);
    const rootRightMesh = new THREE.Mesh(rootRightGeom, enamelMat);
    [crownMesh, rootLeftMesh, rootRightMesh].forEach((m) => {
      m.castShadow = !isSoftwareGl;
      m.receiveShadow = !isSoftwareGl;
      toothHitProxy.add(m);
    });
    rigGroup.add(toothHitProxy);

    // 2. True 3D Branching Pulp Chamber & Twin Root Canal Tree (X-ray core)
    const pulpGroup = new THREE.Group();
    const pulpMat = new THREE.MeshStandardMaterial({
      color: 0x6ce0ff,
      emissive: 0x26baff,
      emissiveIntensity: 0,
      roughness: 0.25,
      transparent: true,
      opacity: 0,
    });
    const chamberCore = new THREE.Mesh(new THREE.SphereGeometry(0.42, 24, 24), pulpMat);
    chamberCore.scale.set(1.12, 0.85, 0.72);
    chamberCore.position.set(0, 0.26, 0);
    pulpGroup.add(chamberCore);

    const makeCanalTube = (side: -1 | 1) => {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.24, 0.24, 0),
        new THREE.Vector3(side * 0.41, -0.35, 0.01),
        new THREE.Vector3(side * 0.47, -0.82, 0.015),
        new THREE.Vector3(side * 0.41, -1.16, 0),
      ]);
      return new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.072, 12, false), pulpMat);
    };
    pulpGroup.add(makeCanalTube(-1), makeCanalTube(1));
    rigGroup.add(pulpGroup);

    // 3. True 3D Sculpted Facial Rig (Eyes, Eyelids, Brows, Blush Cheeks, 3D Mouth, Teardrop)
    const faceGroup = new THREE.Group();
    rigGroup.add(faceGroup);

    const eyeBlackMat = new THREE.MeshPhysicalMaterial({
      color: 0x131b1f,
      roughness: 0.05,
      metalness: 0.02,
      clearcoat: 1.0,
      clearcoatRoughness: 0.03,
    });
    const lidMat = new THREE.MeshPhysicalMaterial({
      color: 0xfbf7ee,
      roughness: 0.24,
      clearcoat: 0.85,
      clearcoatRoughness: 0.14,
      side: THREE.DoubleSide,
    });
    const catchlightMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const browMat = new THREE.MeshStandardMaterial({ color: 0x1f2b30, roughness: 0.36 });
    const cheekMat = new THREE.MeshStandardMaterial({
      color: 0xf18a82,
      roughness: 0.72,
      transparent: true,
      opacity: 0.0,
    });

    const create3DEye = (side: -1 | 1) => {
      const ex = side * 0.32;
      const ey = 0.35;
      const ez = crownFrontZ(ex, ey) - 0.02;

      const eyeSocket = new THREE.Group();
      eyeSocket.position.set(ex, ey, ez);
      eyeSocket.rotation.y = side * 0.22;

      // Glossy eyeball
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.145, 28, 24), eyeBlackMat);
      ball.scale.set(0.95, 1.08, 0.45);
      eyeSocket.add(ball);

      // 2 real 3D specular catchlights inside a movable pupil pivot
      const glintPivot = new THREE.Group();
      const glintBig = new THREE.Mesh(new THREE.SphereGeometry(0.038, 14, 14), catchlightMat);
      glintBig.position.set(-0.045, 0.052, 0.062);
      glintBig.scale.set(1, 1, 0.45);
      const glintSmall = new THREE.Mesh(new THREE.SphereGeometry(0.018, 12, 12), catchlightMat);
      glintSmall.position.set(0.046, -0.042, 0.064);
      glintSmall.scale.set(1, 1, 0.45);
      glintPivot.add(glintBig, glintSmall);
      eyeSocket.add(glintPivot);

      // Animated upper eyelid shell
      const upperLid = new THREE.Mesh(
        new THREE.SphereGeometry(0.158, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.52),
        lidMat
      );
      upperLid.scale.set(0.98, 1.1, 0.5);
      upperLid.rotation.x = -Math.PI * 0.56; // open position
      eyeSocket.add(upperLid);

      // Cute closed-eye happy crescent arc (shown during inhale / blink / wink)
      const crescentCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.11, -0.01, 0.072),
        new THREE.Vector3(0, 0.055, 0.088),
        new THREE.Vector3(0.11, -0.01, 0.072),
      ]);
      const crescentMesh = new THREE.Mesh(
        new THREE.TubeGeometry(crescentCurve, 16, 0.022, 8, false),
        browMat
      );
      crescentMesh.visible = false;
      eyeSocket.add(crescentMesh);

      faceGroup.add(eyeSocket);
      return { eyeSocket, ball, glintPivot, upperLid, crescentMesh };
    };

    const leftEye = create3DEye(-1);
    const rightEye = create3DEye(1);

    // 3D Sculpted Eyebrows
    const createBrow = (side: -1 | 1) => {
      const bx = side * 0.33;
      const by = 0.58;
      const bz = crownFrontZ(bx, by) + 0.015;
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.12, -0.015, 0),
        new THREE.Vector3(0, 0.025, 0.02),
        new THREE.Vector3(0.12, -0.015, 0),
      ]);
      const brow = new THREE.Mesh(new THREE.TubeGeometry(curve, 14, 0.026, 10, false), browMat);
      brow.position.set(bx, by, bz);
      brow.rotation.y = side * 0.2;
      faceGroup.add(brow);
      return brow;
    };
    const leftBrow = createBrow(-1);
    const rightBrow = createBrow(1);

    // 3D Blush Cheeks
    const createCheek = (side: -1 | 1) => {
      const cx = side * 0.52;
      const cy = 0.14;
      const cz = crownFrontZ(cx, cy) - 0.025;
      const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.135, 18, 16), cheekMat);
      cheek.scale.set(1.15, 0.62, 0.28);
      cheek.position.set(cx, cy, cz);
      cheek.rotation.y = side * 0.36;
      faceGroup.add(cheek);
      return cheek;
    };
    createCheek(-1);
    createCheek(1);

    // 3D Expressive Mouth Variants nestled cleanly at y = 0.03
    const mouthAnchor = new THREE.Group();
    mouthAnchor.position.set(0, 0.03, crownFrontZ(0, 0.03) + 0.01);
    faceGroup.add(mouthAnchor);

    // Happy grin (D-shape coral cushion + dark lip outline)
    const happyMouthGroup = new THREE.Group();
    const smileCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.2, 0.04, -0.02),
      new THREE.Vector3(-0.09, -0.06, 0.02),
      new THREE.Vector3(0.09, -0.06, 0.02),
      new THREE.Vector3(0.2, 0.04, -0.02),
    ]);
    const smileLip = new THREE.Mesh(new THREE.TubeGeometry(smileCurve, 20, 0.024, 10, false), browMat);
    const upperSmileLip = new THREE.Mesh(
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(-0.2, 0.04, -0.02),
          new THREE.Vector3(0, 0.045, 0.025),
          new THREE.Vector3(0.2, 0.04, -0.02),
        ]),
        16,
        0.02,
        8,
        false
      ),
      browMat
    );
    const tongueGeo = new THREE.CircleGeometry(0.17, 24, Math.PI, Math.PI);
    const tongueMesh = new THREE.Mesh(
      tongueGeo,
      new THREE.MeshStandardMaterial({ color: 0xe7726d, roughness: 0.45, side: THREE.DoubleSide })
    );
    tongueMesh.position.set(0, 0.035, 0.004);
    tongueMesh.scale.set(1.12, 0.72, 1);
    happyMouthGroup.add(tongueMesh, smileLip, upperSmileLip);
    mouthAnchor.add(happyMouthGroup);

    // Nervous wavy mouth
    const nervousMouthMesh = new THREE.Mesh(
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(-0.17, -0.02, -0.015),
          new THREE.Vector3(-0.08, 0.035, 0.018),
          new THREE.Vector3(0, -0.025, 0.025),
          new THREE.Vector3(0.08, 0.035, 0.018),
          new THREE.Vector3(0.17, -0.02, -0.015),
        ]),
        24,
        0.023,
        10,
        false
      ),
      browMat
    );
    mouthAnchor.add(nervousMouthMesh);

    // Inhale "O" mouth
    const inhaleMouthMesh = new THREE.Mesh(
      new THREE.TorusGeometry(0.075, 0.025, 12, 24),
      browMat
    );
    inhaleMouthMesh.position.set(0, -0.01, 0.018);
    inhaleMouthMesh.scale.set(0.85, 1.15, 0.7);
    mouthAnchor.add(inhaleMouthMesh);

    // Curious / Sleepy soft smile line
    const softMouthMesh = new THREE.Mesh(
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(-0.14, 0.02, -0.01),
          new THREE.Vector3(0, -0.045, 0.025),
          new THREE.Vector3(0.14, 0.02, -0.01),
        ]),
        16,
        0.022,
        10,
        false
      ),
      browMat
    );
    mouthAnchor.add(softMouthMesh);

    // 3D Glossy Sweat Droplet (nervous mode)
    const sweatMat = new THREE.MeshPhysicalMaterial({
      color: 0x8fdcff,
      roughness: 0.05,
      clearcoat: 1,
      transparent: true,
      opacity: 0.9,
    });
    const sweatDrop = new THREE.Mesh(createTeardropGeometry(), sweatMat);
    sweatDrop.position.set(0.76, 0.72, crownFrontZ(0.76, 0.72) + 0.05);
    sweatDrop.rotation.z = -0.18;
    faceGroup.add(sweatDrop);

    // 4. Articulated Two-Segment Arms & Sculpted Hands
    const armMat = new THREE.MeshPhysicalMaterial({
      color: 0xfbf7ee,
      roughness: 0.3,
      clearcoat: 0.65,
      clearcoatRoughness: 0.2,
    });
    const createArm = (side: -1 | 1) => {
      const shoulder = new THREE.Group();
      shoulder.position.set(side * 1.0, 0.08, 0.12);

      // Upper arm
      const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.115, 0.24, 10, 16), armMat);
      upper.position.set(side * 0.08, -0.12, 0.03);
      upper.rotation.z = side * 0.28;
      shoulder.add(upper);

      // Forearm + sculpted mitt palm + thumb
      const elbow = new THREE.Group();
      elbow.position.set(side * 0.16, -0.26, 0.06);
      shoulder.add(elbow);

      const fore = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.22, 10, 16), armMat);
      fore.position.set(side * 0.06, -0.12, 0.05);
      fore.rotation.z = side * 0.2;
      elbow.add(fore);

      const palm = new THREE.Mesh(new THREE.SphereGeometry(0.155, 18, 18), armMat);
      palm.scale.set(0.95, 1.1, 0.85);
      palm.position.set(side * 0.11, -0.28, 0.09);
      elbow.add(palm);

      const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.11, 8, 12), armMat);
      thumb.position.set(side * 0.05, -0.22, 0.18);
      thumb.rotation.z = side * -0.55;
      elbow.add(thumb);

      rigGroup.add(shoulder);
      return { shoulder, elbow };
    };
    const leftArm = createArm(-1);
    const rightArm = createArm(1);

    // 5. Chapter Props
    // 5a. Knitted Blanket
    const blanketGroup = new THREE.Group();
    const knitTex = createKnitTexture();
    const blanketMat = new THREE.MeshStandardMaterial({
      map: knitTex,
      roughness: 0.9,
      metalness: 0,
      transparent: true,
      opacity: 1,
      side: THREE.DoubleSide,
    });
    const blanketWrap = new THREE.Mesh(
      new THREE.CylinderGeometry(1.19, 1.07, 1.24, 32, 1, true, -Math.PI * 0.35, Math.PI * 1.7),
      blanketMat
    );
    blanketWrap.position.set(0, -0.3, 0.02);
    blanketGroup.add(blanketWrap);
    const blanketCollar = new THREE.Mesh(new THREE.TorusGeometry(0.97, 0.16, 14, 32), blanketMat);
    blanketCollar.rotation.x = Math.PI * 0.52;
    blanketCollar.position.set(0, 0.25, 0.05);
    blanketGroup.add(blanketCollar);
    rigGroup.add(blanketGroup);

    // 5b. Printed Magazine ("ЗДОРОВЬЕ")
    const magazineGroup = new THREE.Group();
    const magCoverTex = createMagazineCoverTexture();
    const magCover = new THREE.Mesh(
      new THREE.BoxGeometry(0.92, 0.65, 0.045),
      new THREE.MeshStandardMaterial({ map: magCoverTex, roughness: 0.45 })
    );
    const magPages = new THREE.Mesh(
      new THREE.BoxGeometry(0.86, 0.59, 0.06),
      new THREE.MeshStandardMaterial({ color: 0xfbf8f1, roughness: 0.85 })
    );
    magazineGroup.add(magCover, magPages);
    magazineGroup.position.set(0, -0.26, 0.98);
    magazineGroup.rotation.x = -0.45;
    rigGroup.add(magazineGroup);

    // 5c. Dental Bib
    const bibGroup = new THREE.Group();
    const bibMesh = new THREE.Mesh(
      new THREE.BoxGeometry(1.26, 0.9, 0.08),
      new THREE.MeshStandardMaterial({ color: 0xcce8e2, roughness: 0.82 })
    );
    bibMesh.position.set(0, -0.36, 0.8);
    const clipMat = new THREE.MeshStandardMaterial({
      color: 0xcad4d9,
      metalness: 0.88,
      roughness: 0.2,
    });
    const bibClipL = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 12), clipMat);
    bibClipL.position.set(-0.52, 0.07, 0.84);
    const bibClipR = bibClipL.clone();
    bibClipR.position.x = 0.52;
    bibGroup.add(bibMesh, bibClipL, bibClipR);
    rigGroup.add(bibGroup);

    // 5d. Safety Goggles nestled accurately over the 3D eyes (y = 0.35, z = 0.90)
    const gogglesGroup = new THREE.Group();
    const frameMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.25 });
    const lensMat = new THREE.MeshPhysicalMaterial({
      color: 0x67d8e8,
      roughness: 0.06,
      transparent: true,
      opacity: 0.44,
      clearcoat: 1,
    });
    const lensL = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.23, 0.06, 26), lensMat);
    lensL.rotation.x = Math.PI / 2;
    lensL.position.set(-0.33, 0.35, 0.93);
    const lensR = lensL.clone();
    lensR.position.x = 0.33;
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.07, 0.05), frameMat);
    bridge.position.set(0, 0.37, 0.94);
    const templeL = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.06, 0.68), frameMat);
    templeL.position.set(-0.57, 0.35, 0.61);
    const templeR = templeL.clone();
    templeR.position.x = 0.57;
    gogglesGroup.add(lensL, lensR, bridge, templeL, templeR);
    rigGroup.add(gogglesGroup);

    // 5e. Cavity & Healing Seal Ring on Upper Right Cusp
    const cavityMat = new THREE.MeshStandardMaterial({
      color: 0x523f35,
      roughness: 0.72,
      transparent: true,
      opacity: 1,
    });
    const cavitySpot = new THREE.Mesh(new THREE.SphereGeometry(0.15, 18, 18), cavityMat);
    cavitySpot.scale.set(1.1, 0.65, 0.8);
    cavitySpot.position.set(0.49, 1.04, 0.34);
    rigGroup.add(cavitySpot);

    const sealRing = new THREE.Mesh(
      new THREE.RingGeometry(0.12, 0.22, 28),
      new THREE.MeshBasicMaterial({
        color: 0x70c4ff,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
      })
    );
    sealRing.position.set(0.5, 1.13, 0.36);
    sealRing.rotation.x = -Math.PI * 0.42;
    rigGroup.add(sealRing);

    // 5f. Brushed Steel Dental Mirror
    const mirrorToolGroup = new THREE.Group();
    const chromeMat = new THREE.MeshPhysicalMaterial({
      color: 0xe1e8ed,
      metalness: 0.92,
      roughness: 0.14,
      anisotropy: 0.8,
    });
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.042, 1.25, 18), chromeMat);
    handle.rotation.z = -0.7;
    handle.position.set(0.65, -0.35, 0);
    const mirrorHead = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.04, 28), chromeMat);
    mirrorHead.rotation.x = Math.PI * 0.42;
    mirrorHead.position.set(0.18, 0.12, 0.05);
    const mirrorDisk = new THREE.Mesh(
      new THREE.CircleGeometry(0.18, 24),
      new THREE.MeshPhysicalMaterial({ color: 0xe8f6fa, metalness: 0.95, roughness: 0.05 })
    );
    mirrorDisk.position.set(0.18, 0.14, 0.07);
    mirrorDisk.rotation.x = -0.08;
    mirrorToolGroup.add(handle, mirrorHead, mirrorDisk);
    mirrorToolGroup.position.set(1.12, 0.78, 0.82);
    rigGroup.add(mirrorToolGroup);

    // 5g. Curing Light Wand & UV Beam
    const cureGroup = new THREE.Group();
    const wandBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.1, 0.9, 18),
      new THREE.MeshStandardMaterial({ color: 0xeaf0f2, roughness: 0.28, metalness: 0.22 })
    );
    wandBody.rotation.z = 0.68;
    wandBody.position.set(0.55, 0.55, 0);
    const beamCone = new THREE.Mesh(
      new THREE.ConeGeometry(0.4, 1.18, 28, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0x54a8ff,
        transparent: true,
        opacity: 0.44,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    beamCone.rotation.z = 0.68;
    beamCone.position.set(0.05, 0.05, 0);
    cureGroup.add(wandBody, beamCone);
    cureGroup.position.set(1.02, 1.38, 0.55);
    rigGroup.add(cureGroup);

    // 5h. Prophy Polishing Cup
    const prophyGroup = new THREE.Group();
    const prophyHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 1.1, 18), chromeMat);
    prophyHandle.rotation.z = -0.35;
    prophyHandle.position.set(0.3, 0.62, 0);
    const prophyHead = new THREE.Mesh(
      new THREE.ConeGeometry(0.23, 0.28, 24),
      new THREE.MeshStandardMaterial({ color: 0x8ad8be, roughness: 0.42 })
    );
    prophyHead.rotation.x = Math.PI;
    prophyGroup.add(prophyHandle, prophyHead);
    prophyGroup.position.set(0.15, 1.32, 0.22);
    rigGroup.add(prophyGroup);

    // 5i. Clear Aligner Tray
    const alignerMesh = new THREE.Mesh(
      new THREE.TorusGeometry(0.88, 0.2, 18, 40),
      new THREE.MeshPhysicalMaterial({
        color: 0xd4f4ff,
        roughness: 0.06,
        clearcoat: 1,
        iridescence: 0.25,
        transparent: true,
        opacity: 0.54,
      })
    );
    alignerMesh.rotation.x = Math.PI * 0.5;
    alignerMesh.scale.set(1.16, 0.85, 1.1);
    alignerMesh.position.set(0, 1.25, 0.02);
    rigGroup.add(alignerMesh);

    // 5j. Titanium Implant Fixture
    const implantGroup = new THREE.Group();
    const tiMat = new THREE.MeshPhysicalMaterial({
      color: 0xc2ccd4,
      metalness: 0.9,
      roughness: 0.18,
      anisotropy: 0.85,
    });
    const implantShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.14, 1.1, 22), tiMat);
    implantGroup.add(implantShaft);
    for (let k = 0; k < 6; k++) {
      const thread = new THREE.Mesh(new THREE.TorusGeometry(0.25 - k * 0.015, 0.032, 10, 26), tiMat);
      thread.rotation.x = Math.PI / 2;
      thread.position.y = 0.36 - k * 0.16;
      implantGroup.add(thread);
    }
    implantGroup.position.set(0, -1.35, 0);
    rigGroup.add(implantGroup);

    // 5k. All-Ceramic Crown Cap
    const crownCapMesh = new THREE.Mesh(
      new THREE.SphereGeometry(1.08, 36, 26, 0, Math.PI * 2, 0, Math.PI * 0.52),
      new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        roughness: 0.08,
        clearcoat: 1,
        clearcoatRoughness: 0.06,
        iridescence: 0.2,
        transparent: true,
        opacity: 0.96,
      })
    );
    crownCapMesh.scale.set(1.06, 0.9, 0.84);
    crownCapMesh.position.set(0, 0.85, 0);
    rigGroup.add(crownCapMesh);

    // 5l. Gold Hand Mirror
    const handMirrorGroup = new THREE.Group();
    const goldMat = new THREE.MeshPhysicalMaterial({
      color: 0xdec27f,
      metalness: 0.84,
      roughness: 0.2,
      anisotropy: 0.7,
    });
    const mirrorRim = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.042, 14, 32), goldMat);
    const mirrorGlass = new THREE.Mesh(
      new THREE.CircleGeometry(0.3, 28),
      new THREE.MeshPhysicalMaterial({
        color: 0xe3f2f6,
        metalness: 0.94,
        roughness: 0.04,
        clearcoat: 1,
      })
    );
    const mirrorStick = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.03, 0.46, 14), goldMat);
    mirrorStick.position.y = -0.5;
    handMirrorGroup.add(mirrorRim, mirrorGlass, mirrorStick);
    handMirrorGroup.position.set(1.18, 0.15, 0.75);
    handMirrorGroup.rotation.y = -0.65;
    rigGroup.add(handMirrorGroup);

    // 6. Sparkle Stars
    const sparkleGroup = new THREE.Group();
    const sparkleMeshes: THREE.Mesh[] = [];
    for (let i = 0; i < 10; i++) {
      const sp = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.075, 0),
        new THREE.MeshBasicMaterial({ color: 0x9fdcc3, transparent: true, opacity: 0 })
      );
      const angle = (i / 10) * Math.PI * 2;
      sp.position.set(Math.cos(angle) * 1.4, Math.sin(angle) * 1.15 + 0.15, 0.5);
      sparkleGroup.add(sp);
      sparkleMeshes.push(sp);
    }
    rigGroup.add(sparkleGroup);

    // Pointer tracking + drag inspection
    const pointer = { x: 0, y: 0, dragX: 0, dragY: 0, dragging: false, startX: 0, startY: 0 };
    const handlePointerMove = (e: PointerEvent) => {
      pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
      if (pointer.dragging) {
        pointer.dragX = THREE.MathUtils.clamp((e.clientX - pointer.startX) * 0.005, -0.65, 0.65);
        pointer.dragY = THREE.MathUtils.clamp((e.clientY - pointer.startY) * 0.0035, -0.3, 0.3);
      }
    };
    window.addEventListener('pointermove', handlePointerMove, { passive: true });

    const raycaster = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    let holdingTooth = false;

    const handlePointerDown = (e: PointerEvent) => {
      if (stateRef.current.inPartB) return;
      if ((e.target as HTMLElement)?.closest('button, a, input, select, textarea')) return;

      const rect = renderer.domElement.getBoundingClientRect();
      ndc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      ndc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(ndc, camera);
      const hits = raycaster.intersectObject(toothHitProxy, true);

      if (stateRef.current.chapter === 0 && hits.length > 0) {
        holdingTooth = true;
        stateRef.current.onToothHoldStart?.();
      } else if (hits.length > 0) {
        pointer.dragging = true;
        pointer.startX = e.clientX;
        pointer.startY = e.clientY;
      }
    };

    const handlePointerUp = () => {
      if (holdingTooth) {
        holdingTooth = false;
        stateRef.current.onToothHoldEnd?.();
      }
      pointer.dragging = false;
      pointer.dragX = 0;
      pointer.dragY = 0;
    };

    window.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);

    const handleResize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    const anim = {
      x: 1.5,
      y: -0.05,
      s: 1.0,
      yaw: -0.15,
      dragYaw: 0,
      dragPitch: 0,
      xray: 0,
      blanket: 1,
      magazine: 0,
      bib: 0,
      goggles: 0,
      cavity: 0,
      mirrorTool: 0,
      cure: 0,
      prophy: 0,
      aligner: 0,
      implant: 0,
      crownCap: 0,
      handMirror: 0,
      sparkleBurst: 0,
      blinkTimer: 2.5,
      hopPhase: 0,
      blushAlpha: 0,
    };

    let prevCalm = stateRef.current.isCalm;
    let prevCelebration = stateRef.current.bookingCelebration;
    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      if (!sync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      gl.flush();
      const poll = () => {
        if (disposed) {
          gl.deleteSync(sync);
          return;
        }
        const status = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (disposed) return;
      const dt = Math.min(clock.getDelta(), 0.05);
      const t = clock.elapsedTime;
      const s = stateRef.current;

      if (s.isCalm && !prevCalm) anim.sparkleBurst = 1.4;
      prevCalm = s.isCalm;

      if (s.bookingCelebration && !prevCelebration) {
        anim.hopPhase = 1.0;
        anim.sparkleBurst = 1.6;
      }
      prevCelebration = s.bookingCelebration;

      const width = container.clientWidth || window.innerWidth;
      const isNarrow = width < 820;

      let tx = isNarrow ? 0 : 1.55;
      let ty = isNarrow ? -0.32 : -0.05;
      let ts = isNarrow ? 0.78 : 1.06;
      let tyaw = -0.16;

      let targetKeyHex = 0xfffaf2;
      let targetRimHex = 0x9fdcc3;
      let targetSkyHex = 0xf6fbff;
      let targetMoteHex = 0x9fdcc3;
      let targetXray = 0;
      let targetBlanket = 0;
      let targetMagazine = 0;
      let targetBib = 0;
      let targetGoggles = 0;
      let targetCavity = 0;
      let targetMirrorTool = 0;
      let targetCure = 0;
      let targetProphy = 0;
      let targetAligner = 0;
      let targetImplant = 0;
      let targetCrownCap = 0;
      let targetHandMirror = 0;

      let expr: ToothExpression = 'happy';
      let armPose: 'blanket' | 'thumbsUp' | 'reading' | 'relaxed' | 'mirror' | 'wave' = 'relaxed';

      if (s.inPartB) {
        ts = 0.001;
      } else if (s.chapter === 0) {
        tx = isNarrow ? 0 : 1.68;
        ty = isNarrow ? -0.22 : -0.08;
        ts = isNarrow ? 0.76 : 1.05;
        tyaw = -0.15;
        targetBlanket = s.isCalm ? 0 : 1;
        if (s.isInhaling) {
          expr = 'inhale';
          armPose = s.isCalm ? 'relaxed' : 'blanket';
        } else if (s.isCalm) {
          expr = 'happy';
          armPose = 'thumbsUp';
        } else {
          expr = 'nervous';
          armPose = 'blanket';
        }
      } else if (s.chapter === 1) {
        tx = isNarrow ? 0 : 1.38;
        ty = isNarrow ? -0.28 : -0.28;
        ts = isNarrow ? 0.7 : 0.94;
        tyaw = -0.2;
        targetKeyHex = 0xfefaf2;
        targetRimHex = 0x8cc3cb;
        targetMoteHex = 0x8cc3cb;
        if (s.waitingAlert) {
          expr = 'nervous';
          armPose = 'relaxed';
          targetMagazine = 0.2;
        } else {
          expr = 'curious';
          armPose = 'reading';
          targetMagazine = 1;
        }
      } else if (s.chapter === 2) {
        tx = isNarrow ? 0 : 1.42;
        ty = isNarrow ? -0.24 : -0.06;
        ts = isNarrow ? 0.74 : 1.02;
        tyaw = -0.22;
        targetKeyHex = 0xdff5ff;
        targetRimHex = 0x5ed6ff;
        targetSkyHex = 0xcfefff;
        targetMoteHex = 0x5ed6ff;
        targetBib = 1;
        targetCavity = 1;
        targetMirrorTool = 1;
        targetXray = 0.88;
        expr = 'curious';
      } else if (s.chapter === 3) {
        tx = isNarrow ? 0 : 1.38;
        ty = isNarrow ? -0.24 : -0.05;
        ts = isNarrow ? 0.74 : 1.02;
        tyaw = -0.18;
        targetKeyHex = 0xfff5e4;
        targetRimHex = 0x8ff0d0;
        targetMoteHex = 0x8ff0d0;
        targetBib = 1;
        if (s.repairStep === 'numb') {
          expr = 'sleepy';
          targetCavity = 1;
        } else if (s.repairStep === 'clean') {
          expr = 'curious';
          targetGoggles = 1;
          targetCavity = 0.45;
          targetMirrorTool = 0.85;
        } else if (s.repairStep === 'fill') {
          expr = 'happy';
          targetGoggles = 1;
          targetCavity = 0.12;
        } else {
          expr = 'happy';
          targetGoggles = 1;
          targetCavity = 0;
          targetCure = 1;
        }
      } else if (s.chapter === 4) {
        tx = isNarrow ? 0 : 1.45;
        ty = isNarrow ? -0.2 : -0.05;
        ts = isNarrow ? 0.76 : 1.04;
        tyaw = -0.12;
        targetKeyHex = 0xfff6e5;
        targetRimHex = 0xa7dcc0;
        targetMoteHex = 0xa7dcc0;
        targetProphy = 1;
        expr = Math.sin(t * 0.9) > 0.86 ? 'wink' : 'happy';
      } else if (s.chapter === 5) {
        tx = isNarrow ? 0 : -1.85;
        ty = isNarrow ? 0.15 : -0.12;
        ts = isNarrow ? 0.66 : 0.9;
        tyaw = 0.25;
        targetKeyHex = 0xfff8eb;
        targetRimHex = 0x9fdcc3;
        targetMoteHex = 0xd8c48e;
        expr = s.activeTreatment ? 'curious' : 'happy';
        if (s.activeTreatment === 'fill') targetCure = 1;
        if (s.activeTreatment === 'white') anim.sparkleBurst = Math.max(anim.sparkleBurst, 0.55);
        if (s.activeTreatment === 'align') targetAligner = 1;
        if (s.activeTreatment === 'implant') {
          targetImplant = 1;
          targetXray = 0.65;
        }
        if (s.activeTreatment === 'canal') {
          targetXray = 0.92;
        }
        if (s.activeTreatment === 'crown') targetCrownCap = 1;
      } else if (s.chapter === 6) {
        tx = isNarrow ? 0 : -1.38;
        ty = isNarrow ? 0.15 : -0.08;
        ts = isNarrow ? 0.72 : 1.0;
        tyaw = 0.22;
        targetKeyHex = 0xfff3dc;
        targetRimHex = 0xf2d68c;
        targetMoteHex = 0xf2d68c;
        if (s.bookingCelebration) {
          expr = 'happy';
          armPose = 'wave';
          targetHandMirror = 0;
        } else {
          expr = 'admiring';
          armPose = 'mirror';
          targetHandMirror = 1;
        }
      }

      // Smooth damping
      anim.x = THREE.MathUtils.damp(anim.x, tx, 5.5, dt);
      anim.y = THREE.MathUtils.damp(anim.y, ty, 5.5, dt);
      anim.s = THREE.MathUtils.damp(anim.s, ts, 6, dt);
      anim.yaw = THREE.MathUtils.damp(anim.yaw, tyaw, 5, dt);
      anim.dragYaw = THREE.MathUtils.damp(anim.dragYaw, pointer.dragX, 8, dt);
      anim.dragPitch = THREE.MathUtils.damp(anim.dragPitch, pointer.dragY, 8, dt);

      anim.xray = THREE.MathUtils.damp(anim.xray, targetXray, 5, dt);
      anim.blanket = THREE.MathUtils.damp(anim.blanket, targetBlanket, 5, dt);
      anim.magazine = THREE.MathUtils.damp(anim.magazine, targetMagazine, 6, dt);
      anim.bib = THREE.MathUtils.damp(anim.bib, targetBib, 6, dt);
      anim.goggles = THREE.MathUtils.damp(anim.goggles, targetGoggles, 6, dt);
      anim.cavity = THREE.MathUtils.damp(anim.cavity, targetCavity, 6, dt);
      anim.mirrorTool = THREE.MathUtils.damp(anim.mirrorTool, targetMirrorTool, 6, dt);
      anim.cure = THREE.MathUtils.damp(anim.cure, targetCure, 7, dt);
      anim.prophy = THREE.MathUtils.damp(anim.prophy, targetProphy, 6, dt);
      anim.aligner = THREE.MathUtils.damp(anim.aligner, targetAligner, 6, dt);
      anim.implant = THREE.MathUtils.damp(anim.implant, targetImplant, 6, dt);
      anim.crownCap = THREE.MathUtils.damp(anim.crownCap, targetCrownCap, 6, dt);
      anim.handMirror = THREE.MathUtils.damp(anim.handMirror, targetHandMirror, 6, dt);

      // Lighting mood interpolation
      _targetColorKey.setHex(targetKeyHex);
      _targetColorRim.setHex(targetRimHex);
      _targetColorHemiSky.setHex(targetSkyHex);
      _targetMoteColor.setHex(targetMoteHex);
      keyLight.color.lerp(_targetColorKey, 1 - Math.exp(-5 * dt));
      rimLight.color.lerp(_targetColorRim, 1 - Math.exp(-5 * dt));
      hemiLight.color.lerp(_targetColorHemiSky, 1 - Math.exp(-5 * dt));
      moteMat.color.lerp(_targetMoteColor, 1 - Math.exp(-4 * dt));
      cureSpot.intensity = anim.cure * 5.6;

      // X-ray enamel translucency & branching pulp canals
      enamelMat.opacity = 1 - anim.xray * 0.64;
      pulpMat.opacity = anim.xray * 0.94;
      pulpMat.emissiveIntensity = anim.xray * (s.activeTreatment === 'canal' ? 2.6 : 1.5);

      // Floating motes
      moteMat.opacity = s.inPartB ? 0 : 0.36;
      for (let i = 0; i < moteCount; i++) {
        const seed = moteSeeds[i];
        const py = seed.y + Math.sin(t * seed.speed + seed.phase) * 0.25;
        const px = seed.x + Math.cos(t * seed.speed * 0.6 + seed.phase) * 0.18;
        _dummy.position.set(px, py, seed.z);
        _dummy.rotation.set(t * 0.4 + seed.phase, t * 0.5, 0);
        _dummy.scale.setScalar(seed.scale);
        _dummy.updateMatrix();
        moteMesh.setMatrixAt(i, _dummy.matrix);
      }
      moteMesh.instanceMatrix.needsUpdate = true;

      // Organic idle motion, breathing expansion & celebratory hop
      const shiver =
        (s.chapter === 0 && !s.isCalm && !s.isInhaling) || (s.chapter === 1 && s.waitingAlert)
          ? Math.sin(t * 42) * 0.025
          : 0;
      const breathScale =
        s.chapter === 0 && s.isInhaling
          ? 1 + s.breatheProgress * 0.095
          : 1 + Math.sin(t * 2.1) * 0.015;
      const bobY = Math.sin(t * 1.9) * 0.052;
      let hopY = 0;
      if (anim.hopPhase > 0) {
        anim.hopPhase = Math.max(0, anim.hopPhase - dt * 1.5);
        hopY = Math.sin(anim.hopPhase * Math.PI) * 0.44;
      }

      toothRoot.position.set(anim.x + shiver, anim.y + bobY + hopY, 0);
      toothRoot.scale.setScalar(anim.s * breathScale);

      // Contact Shadow sync
      contactShadowPlane.position.x = anim.x;
      contactShadowPlane.position.y = anim.y - 1.48 * anim.s;
      const heightFade = Math.max(0.25, 1 - (bobY + hopY) * 0.7);
      contactShadowPlane.scale.setScalar(anim.s * (1.05 - hopY * 0.35));
      contactShadowMat.opacity = s.inPartB ? 0 : 0.55 * heightFade;

      _lookVec.set(pointer.x * 0.16, pointer.y * 0.1, 0);
      toothRoot.rotation.y = anim.yaw + _lookVec.x + anim.dragYaw;
      toothRoot.rotation.x = -_lookVec.y * 0.65 + anim.dragPitch;

      // Natural blinking
      anim.blinkTimer -= dt;
      if (anim.blinkTimer < -0.14) {
        anim.blinkTimer = 2.6 + Math.random() * 2.5;
      }
      const isBlinking = anim.blinkTimer < 0;

      // Drive 3D Facial Rig
      const useCrescentL = expr === 'inhale' || isBlinking;
      const useCrescentR = expr === 'inhale' || isBlinking || expr === 'wink';

      leftEye.ball.visible = !useCrescentL;
      leftEye.glintPivot.visible = !useCrescentL;
      leftEye.upperLid.visible = !useCrescentL;
      leftEye.crescentMesh.visible = useCrescentL;

      rightEye.ball.visible = !useCrescentR;
      rightEye.glintPivot.visible = !useCrescentR;
      rightEye.upperLid.visible = !useCrescentR;
      rightEye.crescentMesh.visible = useCrescentR;

      // Gaze catchlights track cursor
      leftEye.glintPivot.position.set(pointer.x * 0.028, pointer.y * 0.02, 0);
      rightEye.glintPivot.position.set(pointer.x * 0.028, pointer.y * 0.02, 0);

      // Eyelid openness (nervous = wide open, sleepy = heavy half-lid)
      const targetLidRot =
        expr === 'sleepy' ? -0.35 : expr === 'nervous' ? -Math.PI * 0.64 : -Math.PI * 0.56;
      leftEye.upperLid.rotation.x = THREE.MathUtils.damp(leftEye.upperLid.rotation.x, targetLidRot, 10, dt);
      rightEye.upperLid.rotation.x = THREE.MathUtils.damp(rightEye.upperLid.rotation.x, targetLidRot, 10, dt);

      // Eyebrows emotion
      let lBrowZ = 0;
      let rBrowZ = 0;
      let lBrowY = 0.58;
      let rBrowY = 0.58;
      if (expr === 'nervous') {
        lBrowZ = 0.28;
        rBrowZ = -0.28;
        lBrowY = 0.61;
        rBrowY = 0.61;
      } else if (expr === 'curious') {
        lBrowZ = 0.05;
        rBrowZ = -0.15;
        rBrowY = 0.63;
      } else if (expr === 'happy' || expr === 'admiring') {
        lBrowY = 0.61;
        rBrowY = 0.61;
      }
      leftBrow.rotation.z = THREE.MathUtils.damp(leftBrow.rotation.z, lBrowZ, 8, dt);
      rightBrow.rotation.z = THREE.MathUtils.damp(rightBrow.rotation.z, rBrowZ, 8, dt);
      leftBrow.position.y = THREE.MathUtils.damp(leftBrow.position.y, lBrowY, 8, dt);
      rightBrow.position.y = THREE.MathUtils.damp(rightBrow.position.y, rBrowY, 8, dt);

      // Blush cheeks intensity
      const targetBlush =
        expr === 'happy' || expr === 'admiring' || expr === 'inhale'
          ? 0.42
          : expr === 'sleepy'
            ? 0.26
            : 0.0;
      anim.blushAlpha = THREE.MathUtils.damp(anim.blushAlpha, targetBlush, 6, dt);
      cheekMat.opacity = anim.blushAlpha;

      // Mouth expression visibility
      happyMouthGroup.visible = expr === 'happy' || expr === 'admiring' || expr === 'wink';
      nervousMouthMesh.visible = expr === 'nervous';
      inhaleMouthMesh.visible = expr === 'inhale';
      softMouthMesh.visible = expr === 'curious' || expr === 'sleepy';

      // Sweat droplet visible + gentle bob when nervous
      sweatDrop.visible = expr === 'nervous';
      if (sweatDrop.visible) {
        sweatDrop.position.y = 0.72 - ((t * 0.16) % 0.1) * 0.5;
      }

      // 2-Segment Articulated Arm Poses
      let lShZ = 0.22;
      let lShX = 0;
      let lElbZ = 0.08;
      let rShZ = -0.22;
      let rShX = 0;
      let rElbZ = -0.08;

      if (armPose === 'blanket') {
        lShZ = -0.48;
        lShX = -0.45;
        lElbZ = -0.35;
        rShZ = 0.48;
        rShX = -0.45;
        rElbZ = 0.35;
      } else if (armPose === 'thumbsUp') {
        lShZ = 0.24;
        rShZ = -1.42;
        rShX = -0.38;
        rElbZ = -0.45;
      } else if (armPose === 'reading') {
        lShZ = -0.36;
        lShX = -0.68;
        lElbZ = -0.3;
        rShZ = 0.36;
        rShX = -0.68;
        rElbZ = 0.3;
      } else if (armPose === 'mirror') {
        lShZ = 0.22;
        rShZ = -1.02;
        rShX = -0.6;
        rElbZ = -0.32;
      } else if (armPose === 'wave') {
        lShZ = 0.32;
        rShZ = -1.75 + Math.sin(t * 9) * 0.25;
        rShX = -0.22;
        rElbZ = -0.35 + Math.sin(t * 9 + 0.5) * 0.22;
      }

      leftArm.shoulder.rotation.z = THREE.MathUtils.damp(leftArm.shoulder.rotation.z, lShZ, 7, dt);
      leftArm.shoulder.rotation.x = THREE.MathUtils.damp(leftArm.shoulder.rotation.x, lShX, 7, dt);
      leftArm.elbow.rotation.z = THREE.MathUtils.damp(leftArm.elbow.rotation.z, lElbZ, 7, dt);
      rightArm.shoulder.rotation.z = THREE.MathUtils.damp(rightArm.shoulder.rotation.z, rShZ, 7, dt);
      rightArm.shoulder.rotation.x = THREE.MathUtils.damp(rightArm.shoulder.rotation.x, rShX, 7, dt);
      rightArm.elbow.rotation.z = THREE.MathUtils.damp(rightArm.elbow.rotation.z, rElbZ, 7, dt);

      // Props visibility & micro-motion
      blanketGroup.visible = anim.blanket > 0.02;
      blanketMat.opacity = anim.blanket;
      blanketGroup.position.y = (1 - anim.blanket) * -0.9;

      magazineGroup.visible = anim.magazine > 0.02;
      magazineGroup.scale.setScalar(Math.max(0.001, anim.magazine));

      bibGroup.visible = anim.bib > 0.02;
      bibGroup.scale.setScalar(Math.max(0.001, anim.bib));

      gogglesGroup.visible = anim.goggles > 0.02;
      gogglesGroup.scale.setScalar(Math.max(0.001, anim.goggles));

      cavitySpot.visible = anim.cavity > 0.02;
      cavitySpot.scale.setScalar(Math.max(0.001, anim.cavity));

      (sealRing.material as THREE.MeshBasicMaterial).opacity =
        anim.cure * (0.45 + 0.35 * Math.sin(t * 6));
      sealRing.scale.setScalar(0.9 + 0.2 * Math.sin(t * 6));

      mirrorToolGroup.visible = anim.mirrorTool > 0.02;
      mirrorToolGroup.position.y = 0.72 + Math.sin(t * 2.2) * 0.08 + (1 - anim.mirrorTool) * 0.9;

      cureGroup.visible = anim.cure > 0.02;
      cureGroup.scale.setScalar(Math.max(0.001, anim.cure));

      prophyGroup.visible = anim.prophy > 0.02;
      prophyGroup.position.y = 1.28 + (1 - anim.prophy) * 0.9;
      prophyGroup.rotation.y = t * 8;

      alignerMesh.visible = anim.aligner > 0.02;
      alignerMesh.position.y = 0.68 + (1 - anim.aligner) * 0.9;

      implantGroup.visible = anim.implant > 0.02;
      implantGroup.position.y = -1.25 + anim.implant * 0.55;
      implantGroup.rotation.y = t * 2.8;

      crownCapMesh.visible = anim.crownCap > 0.02;
      crownCapMesh.position.y = 0.65 + (1 - anim.crownCap) * 0.85;

      handMirrorGroup.visible = anim.handMirror > 0.02;
      handMirrorGroup.scale.setScalar(Math.max(0.001, anim.handMirror));

      // Sparkle burst
      if (anim.sparkleBurst > 0 || s.chapter === 4) {
        anim.sparkleBurst = Math.max(0, anim.sparkleBurst - dt * 0.85);
        const spAlpha = s.chapter === 4 ? 0.6 : Math.min(1, anim.sparkleBurst);
        sparkleMeshes.forEach((sp, idx) => {
          const mat = sp.material as THREE.MeshBasicMaterial;
          mat.opacity = spAlpha * (0.5 + 0.5 * Math.sin(t * 5 + idx));
          sp.rotation.y = t * 2 + idx;
          sp.scale.setScalar(0.6 + 0.5 * Math.sin(t * 3 + idx));
        });
      } else {
        sparkleMeshes.forEach((sp) => {
          (sp.material as THREE.MeshBasicMaterial).opacity = 0;
        });
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }
    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
      window.removeEventListener('resize', handleResize);
      envRT.dispose();
      bumpTex.dispose();
      knitTex.dispose();
      magCoverTex.dispose();
      contactShadowTex.dispose();
      crownGeom.dispose();
      rootLeftGeom.dispose();
      rootRightGeom.dispose();
      moteGeom.dispose();
      moteMat.dispose();
      enamelMat.dispose();
      pulpMat.dispose();
      armMat.dispose();
      eyeBlackMat.dispose();
      lidMat.dispose();
      catchlightMat.dispose();
      browMat.dispose();
      cheekMat.dispose();
      sweatMat.dispose();
      blanketMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={mountRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-20"
    />
  );
}
