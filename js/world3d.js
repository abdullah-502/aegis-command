/* =====================================================================
   AEGIS COMMAND OS V10 — REAL-TIME 3D VISTA ENGINE (js/world3d.js)
   Three.js 0.169.0 ES Module • Custom GLSL Ocean & Fresnel Hex Shield
   60/120fps Dynamic PixelRatio Scaling • GSAP Camera Flights • Zero Audio
   ===================================================================== */
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.169.0/build/three.module.js';

const QUALITY_PROFILES = {
  smooth: { label: 'سلس 120Hz', minDpr: 0.75, maxDpr: 1.15, targetMs: 11.5, motesScale: 0.65 },
  balanced: { label: 'متوازن', minDpr: 0.85, maxDpr: 1.5, targetMs: 16.5, motesScale: 1.0 },
  ultra: { label: 'فائق', minDpr: 1.0, maxDpr: 1.75, targetMs: 20.0, motesScale: 1.3 }
};

const CAMERA_PRESETS = {
  vista: {
    pos: [0, 14.5, 38],
    target: [0, 4.2, 0],
    warmth: 0.18,
    driftX: 3.4,
    driftY: 1.6
  },
  rally_sync: {
    pos: [0, 22.5, 25.5],
    target: [0, 2.2, 0],
    warmth: 0.12,
    driftX: 2.2,
    driftY: 1.0
  },
  troop_calc: {
    pos: [24.5, 6.2, 22.0],
    target: [-3.0, 3.0, -2.0],
    warmth: 0.22,
    driftX: 1.8,
    driftY: 0.9
  },
  hero_wheel: {
    pos: [-22.0, 9.2, 25.0],
    target: [0, 5.2, -5.0],
    warmth: 0.88,
    driftX: 2.2,
    driftY: 1.1
  },
  joiner_heroes: {
    pos: [18.5, 12.2, 34.0],
    target: [0, 4.0, 0],
    warmth: 0.25,
    driftX: 2.0,
    driftY: 1.0
  },
  event_card: {
    pos: [-17.5, 13.0, 35.0],
    target: [0, 4.2, 0],
    warmth: 0.34,
    driftX: 2.0,
    driftY: 1.0
  }
};

const TOWER_DEFS = [
  { id: 'tower_nw', label: 'برج الشمال الغربي', pos: [-9.2, 0, -7.4] },
  { id: 'tower_ne', label: 'برج الشمال الشرقي', pos: [9.2, 0, -7.4] },
  { id: 'tower_sw', label: 'برج الجنوب الغربي', pos: [-9.2, 0, 7.4] },
  { id: 'tower_se', label: 'برج الجنوب الشرقي', pos: [9.2, 0, 7.4] }
];

// ---------------------------------------------------------------------
// CUSTOM GLSL SHADERS (SKY DOME, LIVING OCEAN, FRESNEL HEX SHIELD, MOTES)
// ---------------------------------------------------------------------
const SKY_VERTEX = `
  varying vec3 vWorldPos;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const SKY_FRAGMENT = `
  uniform float uTime;
  uniform float uWarmth;
  varying vec3 vWorldPos;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  void main() {
    vec3 dir = normalize(vWorldPos);
    float h = clamp(dir.y * 0.5 + 0.5, 0.0, 1.0);
    float elev = clamp(dir.y, 0.0, 1.0);

    // Cool oceanic twilight vs warm golden wheel vista
    vec3 zenithCool = vec3(0.015, 0.045, 0.115);
    vec3 midCool    = vec3(0.035, 0.135, 0.255);
    vec3 horCool    = vec3(0.140, 0.435, 0.625);

    vec3 zenithWarm = vec3(0.040, 0.050, 0.125);
    vec3 midWarm    = vec3(0.125, 0.145, 0.260);
    vec3 horWarm    = vec3(0.840, 0.560, 0.240);

    vec3 zenith = mix(zenithCool, zenithWarm, uWarmth);
    vec3 midSky = mix(midCool, midWarm, uWarmth);
    vec3 horizon = mix(horCool, horWarm, uWarmth);

    vec3 col = mix(horizon, midSky, smoothstep(0.0, 0.28, elev));
    col = mix(col, zenith, smoothstep(0.22, 0.78, elev));

    // Soft glowing sun/moon disc near horizon
    vec3 sunDir = normalize(vec3(0.22, 0.14 + uWarmth * 0.05, -0.96));
    float sunDot = max(dot(dir, sunDir), 0.0);
    vec3 sunColor = mix(vec3(0.62, 0.88, 1.0), vec3(1.0, 0.84, 0.52), uWarmth);
    col += sunColor * pow(sunDot, 22.0) * 0.55;
    col += sunColor * pow(sunDot, 220.0) * 1.15;

    // Soft drifting atmospheric cloud bands
    if (dir.y > 0.02) {
      vec2 cloudUv = dir.xz / (dir.y + 0.28) * 1.35 + vec2(uTime * 0.012, uTime * 0.005);
      float c1 = noise(cloudUv * 1.6);
      float c2 = noise(cloudUv * 3.4 - vec2(uTime * 0.018, 0.0));
      float cloud = smoothstep(0.52, 0.82, c1 * 0.65 + c2 * 0.35);
      float cloudFade = smoothstep(0.02, 0.20, dir.y) * smoothstep(0.88, 0.25, dir.y);
      vec3 cloudCol = mix(vec3(0.45, 0.72, 0.90), vec3(1.0, 0.82, 0.58), uWarmth * 0.85);
      col = mix(col, cloudCol, cloud * cloudFade * 0.28);
    }

    // Horizon mist band
    float mist = exp(-abs(dir.y) * 12.0);
    col = mix(col, horizon * 1.08, mist * 0.42);

    gl_FragColor = vec4(col, 1.0);
  }
`;

const OCEAN_VERTEX = `
  uniform float uTime;
  varying vec3 vWorldPos;
  varying vec3 vNormal;
  varying float vWaveH;

  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    float t = uTime;

    float w1 = sin(wp.x * 0.11 + t * 1.15) * cos(wp.z * 0.09 + t * 0.85) * 0.42;
    float w2 = sin(wp.x * 0.24 - wp.z * 0.19 + t * 1.65) * 0.19;
    float w3 = cos(wp.x * 0.05 + wp.z * 0.07 - t * 0.62) * 0.34;
    float h = w1 + w2 + w3;

    // Damp waves gently right under the central base
    float distCenter = length(wp.xz);
    float centerDamp = smoothstep(3.5, 11.0, distCenter);
    h *= (0.28 + 0.72 * centerDamp);

    wp.y += h;
    vWorldPos = wp.xyz;
    vWaveH = h;

    // Analytical approximate normal
    float dHx = (
      cos(wp.x * 0.11 + t * 1.15) * 0.11 * cos(wp.z * 0.09 + t * 0.85) * 0.42 +
      cos(wp.x * 0.24 - wp.z * 0.19 + t * 1.65) * 0.24 * 0.19 -
      sin(wp.x * 0.05 + wp.z * 0.07 - t * 0.62) * 0.05 * 0.34
    ) * (0.28 + 0.72 * centerDamp);

    float dHz = (
      -sin(wp.x * 0.11 + t * 1.15) * sin(wp.z * 0.09 + t * 0.85) * 0.09 * 0.42 -
      cos(wp.x * 0.24 - wp.z * 0.19 + t * 1.65) * 0.19 * 0.19 -
      sin(wp.x * 0.05 + wp.z * 0.07 - t * 0.62) * 0.07 * 0.34
    ) * (0.28 + 0.72 * centerDamp);

    vNormal = normalize(vec3(-dHx, 1.0, -dHz));
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const OCEAN_FRAGMENT = `
  uniform float uTime;
  uniform float uWarmth;
  uniform float uShock;
  varying vec3 vWorldPos;
  varying vec3 vNormal;
  varying float vWaveH;

  void main() {
    vec3 V = normalize(cameraPosition - vWorldPos);
    // Fine ripple perturbation for crisp moon/sun glitter
    float r1 = sin(vWorldPos.x * 0.95 + uTime * 2.1) * cos(vWorldPos.z * 0.85 - uTime * 1.7);
    float r2 = sin(vWorldPos.x * 1.75 - vWorldPos.z * 1.45 + uTime * 2.8);
    vec3 N = normalize(vNormal + vec3(r1 * 0.045, 0.0, r2 * 0.045));

    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 4.0);

    vec3 deepSea = mix(vec3(0.012, 0.052, 0.125), vec3(0.025, 0.062, 0.130), uWarmth);
    vec3 shallowSea = mix(vec3(0.032, 0.215, 0.355), vec3(0.085, 0.235, 0.345), uWarmth);
    vec3 skyReflect = mix(vec3(0.18, 0.56, 0.78), vec3(0.92, 0.66, 0.34), uWarmth);

    vec3 col = mix(deepSea, shallowSea, smoothstep(-0.55, 0.65, vWaveH) * 0.65);
    col = mix(col, skyReflect, clamp(fresnel * 0.88, 0.0, 0.88));

    // Moon/Sun specular shimmer across waves
    vec3 sunDir = normalize(vec3(0.22, 0.17 + uWarmth * 0.04, -0.96));
    vec3 H = normalize(sunDir + V);
    float spec = pow(max(dot(N, H), 0.0), 110.0);
    float broadSpec = pow(max(dot(N, H), 0.0), 18.0);
    vec3 shimmerCol = mix(vec3(0.68, 0.92, 1.0), vec3(1.0, 0.86, 0.56), uWarmth);
    col += shimmerCol * (spec * 1.25 + broadSpec * 0.18);

    // Subtle sea foam ring around central base
    float distCenter = length(vWorldPos.xz);
    float baseRing = smoothstep(7.2, 5.2, distCenter) * smoothstep(3.8, 5.0, distCenter);
    float foamWave = 0.55 + 0.45 * sin(distCenter * 3.5 - uTime * 2.4);
    col += vec3(0.55, 0.86, 0.98) * baseRing * foamWave * 0.22;

    // Expanding shockwave ring on water when rally hits
    if (uShock > 0.001) {
      float shockR = 6.0 + uShock * 28.0;
      float ring = exp(-pow(distCenter - shockR, 2.0) * 0.35) * (1.0 - uShock);
      col += vec3(1.0, 0.78, 0.32) * ring * 0.95;
    }

    // Smooth atmospheric fog fade into horizon
    float dist = length(cameraPosition - vWorldPos);
    float fogFactor = 1.0 - exp(-pow(dist * 0.0085, 2.0));
    vec3 fogColor = mix(vec3(0.115, 0.360, 0.535), vec3(0.70, 0.47, 0.22), uWarmth * 0.85);
    col = mix(col, fogColor, clamp(fogFactor, 0.0, 0.98));

    gl_FragColor = vec4(col, 1.0);
  }
`;

const SHIELD_VERTEX = `
  varying vec3 vNormal;
  varying vec3 vViewDir;
  varying vec3 vLocalPos;
  void main() {
    vLocalPos = position;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vNormal = normalize(mat3(modelMatrix) * normal);
    vViewDir = normalize(cameraPosition - wp.xyz);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const SHIELD_FRAGMENT = `
  uniform float uTime;
  uniform float uShock;
  uniform float uWarmth;
  varying vec3 vNormal;
  varying vec3 vViewDir;
  varying vec3 vLocalPos;

  // Crisp procedural hexagonal grid
  float hexEdge(vec2 p) {
    p *= 1.0;
    vec2 r = vec2(1.0, 1.7320508);
    vec2 h = r * 0.5;
    vec2 a = mod(p, r) - h;
    vec2 b = mod(p - h, r) - h;
    vec2 gv = dot(a, a) < dot(b, b) ? a : b;
    float d = max(abs(gv.x), dot(abs(gv), normalize(r)));
    return smoothstep(0.43, 0.495, d);
  }

  void main() {
    float ndv = abs(dot(normalize(vNormal), normalize(vViewDir)));
    float fresnel = pow(1.0 - ndv, 2.35);

    // Spherical UV for clean hex dome pattern
    vec3 p = normalize(vLocalPos);
    vec2 uv = vec2(atan(p.z, p.x) * 3.8, asin(clamp(p.y, -1.0, 1.0)) * 7.2);
    float hex = hexEdge(uv + vec2(uTime * 0.06, -uTime * 0.04));

    // Gentle vertical energy scan wave
    float scan = smoothstep(0.88, 1.0, sin(p.y * 8.0 - uTime * 1.9));

    // Impact shockwave traveling down the dome
    float shockBand = 0.0;
    if (uShock > 0.001) {
      float targetY = 1.0 - uShock * 1.5;
      shockBand = exp(-pow((p.y - targetY) * 5.2, 2.0)) * (1.0 - uShock);
    }

    vec3 baseCol = mix(vec3(0.22, 0.74, 0.97), vec3(0.96, 0.72, 0.28), uWarmth * 0.45);
    vec3 shockCol = vec3(1.0, 0.80, 0.30);

    vec3 col = baseCol * (0.65 + hex * 0.75 + scan * 0.45);
    col = mix(col, shockCol, clamp(shockBand * 1.25, 0.0, 1.0));

    float alpha = fresnel * 0.52 + hex * 0.18 + scan * 0.08 + shockBand * 0.65;
    // Soft fade near waterline
    alpha *= smoothstep(-0.08, 0.16, p.y);

    gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.85));
  }
`;

// ---------------------------------------------------------------------
// ENGINE STATE & INITIALIZATION
// ---------------------------------------------------------------------
class AegisWorld3DEngine {
  constructor() {
    this.container = null;
    this.renderer = null;
    this.scene = null;
    this.camera = null;
    this.webglReady = false;
    this.rafId = null;
    this.lastTime = 0;
    this.elapsed = 0;

    // Performance & Dynamic Resolution Scaling (with Hysteresis + 1.8s Cooldown)
    this.quality = 'balanced';
    this.currentDpr = 1.25;
    this.emaFrameMs = 10;
    this.perfCheckTimer = 0;
    this.lowFpsStreak = 0;
    this.highFpsStreak = 0;
    this.contextLost = false;
    this.arcTween = null;
    this.arcCleanupTimer = null;

    // Camera & Interactive Vista Drift
    this.activePreset = 'vista';
    this.baseCamPos = new THREE.Vector3(0, 14.5, 38);
    this.baseCamTarget = new THREE.Vector3(0, 4.2, 0);
    this.currentLookAt = new THREE.Vector3(0, 4.2, 0);
    this.camTween = null;
    this.pointerTarget = { x: 0, y: 0 };
    this.pointerSmooth = { x: 0, y: 0 };
    this.isDragging = false;
    this.dragOffset = { x: 0, y: 0 };
    this.dragStart = { x: 0, y: 0 };
    this.warmthObj = { value: 0.18 };
    this.shockObj = { value: 0 };

    // Scene entities
    this.skyMat = null;
    this.oceanMat = null;
    this.shieldMat = null;
    this.beaconBeamGroup = null;
    this.towerCrowns = [];
    this.drones = [];
    this.motes = null;
    this.clickables = [];
    this.raycaster = new THREE.Raycaster();

    // Rally 3D markers & arcs (ONLY visible in rally_sync mode)
    this.rallyModeActive = false;
    this.rallyGroup = new THREE.Group();
    this.rallyLeaderMeshes = [];
    this.rallyLeadersData = [];
    this.rallyArcGroup = new THREE.Group();
    this.activeArcs = [];
    this.onObjectClick = null;
    this.onProjectedMarkers = null;
  }

  init(containerEl, opts = {}) {
    this.container = containerEl;
    this.quality = opts.quality || 'balanced';
    this.onObjectClick = opts.onObjectClick || null;
    this.onProjectedMarkers = opts.onProjectedMarkers || null;

    if (!this.container) return false;

    try {
      const testCanvas = document.createElement('canvas');
      const gl = testCanvas.getContext('webgl2') || testCanvas.getContext('webgl');
      if (!gl) throw new Error('WebGL unavailable');

      this.renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: false,
        powerPreference: 'high-performance'
      });
      this.renderer.outputColorSpace = THREE.SRGBColorSpace;
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.08;

      const prof = QUALITY_PROFILES[this.quality] || QUALITY_PROFILES.balanced;
      this.currentDpr = Math.min(window.devicePixelRatio || 1, prof.maxDpr);
      this.renderer.setPixelRatio(this.currentDpr);
      this.renderer.setSize(window.innerWidth, window.innerHeight);

      this.renderer.domElement.id = 'aegis-3d-canvas';
      this.renderer.domElement.style.display = 'block';
      this.renderer.domElement.style.width = '100%';
      this.renderer.domElement.style.height = '100%';
      this.container.innerHTML = '';
      this.container.appendChild(this.renderer.domElement);

      this.scene = new THREE.Scene();
      this.camera = new THREE.PerspectiveCamera(46, window.innerWidth / Math.max(1, window.innerHeight), 0.5, 420);
      this.camera.position.copy(this.baseCamPos);
      this.camera.lookAt(this.baseCamTarget);

      this._buildLighting();
      this._buildSkyDome();
      this._buildOcean();
      this._buildCentralBuildingAndShield();
      this._buildFourTowers();
      this._buildSeaDrones();
      this._buildAtmosphereMotes();

      this.rallyGroup.visible = false;
      this.scene.add(this.rallyGroup);
      this.scene.add(this.rallyArcGroup);

      this._bindEvents();
      this.webglReady = true;
      this.start();
      return true;
    } catch (err) {
      // Clean fallback if WebGL is unavailable
      this.webglReady = false;
      this.container.classList.add('webgl-fallback-active');
      return false;
    }
  }

  _buildLighting() {
    const hemi = new THREE.HemisphereLight(0x88d4ff, 0x0a1c36, 1.15);
    this.scene.add(hemi);

    const dir = new THREE.DirectionalLight(0xc8ecff, 1.65);
    dir.position.set(18, 28, -32);
    this.scene.add(dir);

    const rim = new THREE.DirectionalLight(0xf59e0b, 0.55);
    rim.position.set(-22, 12, 24);
    this.scene.add(rim);

    const coreLight = new THREE.PointLight(0x38bdf8, 4.2, 28, 1.4);
    coreLight.position.set(0, 7.2, 0);
    this.scene.add(coreLight);
  }

  _buildSkyDome() {
    const geo = new THREE.SphereGeometry(260, 32, 20);
    this.skyMat = new THREE.ShaderMaterial({
      vertexShader: SKY_VERTEX,
      fragmentShader: SKY_FRAGMENT,
      uniforms: {
        uTime: { value: 0 },
        uWarmth: { value: this.warmthObj.value }
      },
      side: THREE.BackSide,
      depthWrite: false
    });
    this.scene.add(new THREE.Mesh(geo, this.skyMat));
  }

  _buildOcean() {
    const geo = new THREE.PlaneGeometry(340, 340, 96, 96);
    geo.rotateX(-Math.PI / 2);
    this.oceanMat = new THREE.ShaderMaterial({
      vertexShader: OCEAN_VERTEX,
      fragmentShader: OCEAN_FRAGMENT,
      uniforms: {
        uTime: { value: 0 },
        uWarmth: { value: this.warmthObj.value },
        uShock: { value: 0 }
      }
    });
    const mesh = new THREE.Mesh(geo, this.oceanMat);
    mesh.position.y = 0;
    this.scene.add(mesh);
  }

  _buildCentralBuildingAndShield() {
    const group = new THREE.Group();
    const darkArmor = new THREE.MeshStandardMaterial({
      color: 0x16263d,
      metalness: 0.65,
      roughness: 0.34
    });
    const trimArmor = new THREE.MeshStandardMaterial({
      color: 0x264163,
      metalness: 0.55,
      roughness: 0.28
    });
    const cyanGlow = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    const amberGlow = new THREE.MeshBasicMaterial({ color: 0xfbbf24 });

    // Armored octagonal sea foundation
    const base1 = new THREE.Mesh(new THREE.CylinderGeometry(4.8, 5.8, 1.8, 8), darkArmor);
    base1.position.y = 0.7;
    base1.userData = { clickType: 'building', label: 'المبنى', focusPos: [0, 11.5, 16.5], focusTarget: [0, 4.2, 0] };
    group.add(base1);
    this.clickables.push(base1);

    // Glowing energy collar
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(4.92, 4.92, 0.22, 8), cyanGlow);
    collar.position.y = 1.55;
    group.add(collar);

    // Mid command deck
    const deck = new THREE.Mesh(new THREE.CylinderGeometry(3.3, 4.1, 1.7, 8), trimArmor);
    deck.position.y = 2.45;
    deck.userData = base1.userData;
    group.add(deck);
    this.clickables.push(deck);

    // Lighthouse central spire
    const spire = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.9, 5.2, 12), darkArmor);
    spire.position.y = 5.6;
    spire.userData = base1.userData;
    group.add(spire);
    this.clickables.push(spire);

    // Beacon lantern crown
    const lantern = new THREE.Mesh(new THREE.CylinderGeometry(1.22, 1.22, 1.15, 12), amberGlow);
    lantern.position.y = 8.45;
    group.add(lantern);

    const roof = new THREE.Mesh(new THREE.ConeGeometry(1.55, 1.35, 12), trimArmor);
    roof.position.y = 9.65;
    group.add(roof);

    // Rotating Lighthouse Volumetric Light Beams (dual opposing soft cones)
    this.beaconBeamGroup = new THREE.Group();
    this.beaconBeamGroup.position.set(0, 8.45, 0);
    const beamGeo = new THREE.ConeGeometry(3.8, 28, 18, 1, true);
    beamGeo.translate(0, -14, 0);
    beamGeo.rotateZ(Math.PI / 2);

    const beamMat = new THREE.MeshBasicMaterial({
      color: 0xbae6fd,
      transparent: true,
      opacity: 0.14,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });

    const beam1 = new THREE.Mesh(beamGeo, beamMat);
    const beam2 = new THREE.Mesh(beamGeo, beamMat);
    beam2.rotation.y = Math.PI;
    this.beaconBeamGroup.add(beam1, beam2);
    group.add(this.beaconBeamGroup);

    // Transparent Hexagonal Fresnel Shield Dome
    const shieldGeo = new THREE.SphereGeometry(7.0, 36, 24, 0, Math.PI * 2, 0, Math.PI * 0.58);
    this.shieldMat = new THREE.ShaderMaterial({
      vertexShader: SHIELD_VERTEX,
      fragmentShader: SHIELD_FRAGMENT,
      uniforms: {
        uTime: { value: 0 },
        uShock: { value: 0 },
        uWarmth: { value: this.warmthObj.value }
      },
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending
    });
    const shieldMesh = new THREE.Mesh(shieldGeo, this.shieldMat);
    shieldMesh.position.y = 0.2;
    group.add(shieldMesh);

    this.scene.add(group);
  }

  _buildFourTowers() {
    const towerMat = new THREE.MeshStandardMaterial({ color: 0x1a314f, metalness: 0.6, roughness: 0.35 });
    const crystalMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    const ringMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.75 });

    TOWER_DEFS.forEach((td) => {
      const g = new THREE.Group();
      g.position.set(td.pos[0], 0, td.pos[2]);

      const base = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.85, 1.3, 6), towerMat);
      base.position.y = 0.55;

      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 1.05, 3.2, 6), towerMat);
      shaft.position.y = 2.6;

      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.08, 8, 18), ringMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 4.15;

      const crown = new THREE.Mesh(new THREE.OctahedronGeometry(0.62, 0), crystalMat);
      crown.position.y = 4.95;

      const dir = new THREE.Vector3(td.pos[0], 0, td.pos[2]).normalize();
      const clickInfo = {
        clickType: 'tower',
        id: td.id,
        label: td.label,
        focusPos: [td.pos[0] + dir.x * 9.5, 9.5, td.pos[2] + dir.z * 9.5 + 4],
        focusTarget: [td.pos[0], 3.2, td.pos[2]]
      };
      base.userData = clickInfo;
      shaft.userData = clickInfo;
      crown.userData = clickInfo;
      this.clickables.push(base, shaft, crown);

      g.add(base, shaft, ring, crown);
      this.scene.add(g);
      this.towerCrowns.push(crown);
    });
  }

  _buildSeaDrones() {
    const hullMat = new THREE.MeshStandardMaterial({ color: 0x1e3a5f, metalness: 0.5, roughness: 0.4 });
    const lightCyan = new THREE.MeshBasicMaterial({ color: 0x7dd3fc });
    const lightAmber = new THREE.MeshBasicMaterial({ color: 0xfbbf24 });

    for (let i = 0; i < 6; i++) {
      const boat = new THREE.Group();
      const hull = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.45, 4), hullMat);
      hull.rotation.x = Math.PI / 2;
      hull.scale.set(1.0, 1.0, 0.45);

      const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), i % 2 === 0 ? lightCyan : lightAmber);
      beacon.position.set(0, 0.24, -0.15);

      boat.add(hull, beacon);
      this.scene.add(boat);

      this.drones.push({
        mesh: boat,
        radius: 13.5 + (i % 3) * 4.8,
        speed: (0.09 + (i % 4) * 0.025) * (i % 2 === 0 ? 1 : -1),
        angle: (i / 6) * Math.PI * 2,
        bobPhase: i * 1.3
      });
    }
  }

  _buildAtmosphereMotes() {
    const count = 140;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 90;
      positions[i * 3 + 1] = 1.5 + Math.random() * 24;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 90;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const mat = new THREE.PointsMaterial({
      color: 0xbfe9ff,
      size: 0.28,
      transparent: true,
      opacity: 0.58,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    this.motes = new THREE.Points(geo, mat);
    this.scene.add(this.motes);
  }

  // -------------------------------------------------------------------
  // RALLY 3D MARKERS & 3D ENERGY ARCS (ONLY ACTIVE IN RALLY_SYNC)
  // -------------------------------------------------------------------
  setRallyMode(active) {
    this.rallyModeActive = !!active;
    this.rallyGroup.visible = this.rallyModeActive;
    if (!this.rallyModeActive) {
      this.clearRallyArcs();
      if (this.onProjectedMarkers) this.onProjectedMarkers([]);
    }
  }

  _disposeObjectTree(obj) {
    if (!obj) return;
    if (obj.children && obj.children.length) {
      while (obj.children.length > 0) {
        const c = obj.children[0];
        this._disposeObjectTree(c);
        obj.remove(c);
      }
    }
    if (obj.geometry) obj.geometry.dispose();
    if (obj.material) {
      if (Array.isArray(obj.material)) obj.material.forEach(m => m.dispose());
      else obj.material.dispose();
    }
  }

  syncRallyLeaders(rows, selectedId) {
    this.rallyLeadersData = rows || [];
    this._disposeObjectTree(this.rallyGroup);
    this.rallyLeaderMeshes = [];

    const count = Math.max(1, this.rallyLeadersData.length);
    const radius = 15.8;

    this.rallyLeadersData.forEach((r, idx) => {
      const ang = -Math.PI * 0.65 + (idx * Math.PI * 2) / count;
      const x = Math.cos(ang) * radius;
      const z = Math.sin(ang) * radius;
      const isSel = r.id === selectedId;

      const g = new THREE.Group();
      g.position.set(x, 0.35, z);

      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.85, 1.25, 24),
        new THREE.MeshBasicMaterial({
          color: isSel ? 0x38bdf8 : 0xf59e0b,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.9
        })
      );
      ring.rotation.x = -Math.PI / 2;

      const pillar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.12, 0.35, 3.0, 12),
        new THREE.MeshBasicMaterial({
          color: isSel ? 0x7dd3fc : 0xfbbf24,
          transparent: true,
          opacity: 0.85
        })
      );
      pillar.position.y = 1.5;

      const clickInfo = {
        clickType: 'leader',
        leaderId: r.id,
        label: r.name,
        focusPos: [x * 0.82, 11.5, z * 0.82 + 9.5],
        focusTarget: [x * 0.55, 2.8, z * 0.55]
      };
      pillar.userData = clickInfo;
      ring.userData = clickInfo;

      g.add(ring, pillar);
      this.rallyGroup.add(g);
      this.rallyLeaderMeshes.push({
        id: r.id,
        order: idx + 1,
        name: r.name,
        march: r.march,
        launchAt: r.launchAt,
        impactAt: r.impactAt,
        selected: isSel,
        worldPos: new THREE.Vector3(x, 3.2, z),
        originPos: new THREE.Vector3(x, 1.2, z),
        mesh: pillar
      });
    });
  }

  clearRallyArcs() {
    if (this.arcTween) {
      this.arcTween.kill();
      this.arcTween = null;
    }
    if (this.arcCleanupTimer) {
      clearTimeout(this.arcCleanupTimer);
      this.arcCleanupTimer = null;
    }
    this._disposeObjectTree(this.rallyArcGroup);
    this.activeArcs = [];
  }

  fireRallyArcs(durationSec = 4.2, onImpact) {
    this.clearRallyArcs();
    if (!this.webglReady || this.contextLost) {
      if (onImpact) this.arcCleanupTimer = setTimeout(onImpact, durationSec * 1000);
      return;
    }
    const targetPos = new THREE.Vector3(0, 5.2, 0);
    const maxImpact = Math.max(1, ...this.rallyLeaderMeshes.map(m => m.impactAt || 1));

    this.rallyLeaderMeshes.forEach((m) => {
      const mid = new THREE.Vector3()
        .addVectors(m.originPos, targetPos)
        .multiplyScalar(0.5);
      mid.y += 8.5 + Math.random() * 2.5;

      const curve = new THREE.QuadraticBezierCurve3(m.originPos.clone(), mid, targetPos.clone());
      const tubeGeo = new THREE.TubeGeometry(curve, 36, m.selected ? 0.14 : 0.09, 8, false);
      const tubeMat = new THREE.MeshBasicMaterial({
        color: m.selected ? 0x38bdf8 : 0xfbbf24,
        transparent: true,
        opacity: 0.42,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      const tube = new THREE.Mesh(tubeGeo, tubeMat);
      this.rallyArcGroup.add(tube);

      const orbGeo = new THREE.SphereGeometry(m.selected ? 0.48 : 0.36, 12, 12);
      const orbMat = new THREE.MeshBasicMaterial({
        color: m.selected ? 0xe0f2fe : 0xfef08a
      });
      const orb = new THREE.Mesh(orbGeo, orbMat);
      orb.visible = false;
      this.rallyArcGroup.add(orb);

      this.activeArcs.push({
        curve,
        orb,
        tubeMat,
        startFrac: (m.launchAt || 0) / maxImpact,
        endFrac: (m.impactAt || maxImpact) / maxImpact
      });
    });

    const prog = { p: 0 };
    if (window.gsap) {
      this.arcTween = gsap.to(prog, {
        p: 1,
        duration: durationSec,
        ease: 'none',
        onUpdate: () => {
          this.activeArcs.forEach(a => {
            const span = Math.max(0.05, a.endFrac - a.startFrac);
            const local = (prog.p - a.startFrac) / span;
            if (local >= 0 && local <= 1) {
              a.orb.visible = true;
              a.orb.position.copy(a.curve.getPoint(local));
              a.tubeMat.opacity = 0.72;
            } else {
              a.orb.visible = false;
              a.tubeMat.opacity = local > 1 ? 0.16 : 0.35;
            }
          });
        },
        onComplete: () => {
          this.arcTween = null;
          this.triggerShieldShockwave();
          if (onImpact) onImpact();
          this.arcCleanupTimer = setTimeout(() => {
            this.arcCleanupTimer = null;
            this.clearRallyArcs();
          }, 950);
        }
      });
    }
  }

  triggerShieldShockwave() {
    this.shockObj.value = 0.001;
    if (window.gsap) {
      gsap.fromTo(
        this.shockObj,
        { value: 0.001 },
        {
          value: 1,
          duration: 1.05,
          ease: 'power2.out',
          onUpdate: () => {
            if (this.shieldMat) this.shieldMat.uniforms.uShock.value = this.shockObj.value;
            if (this.oceanMat) this.oceanMat.uniforms.uShock.value = this.shockObj.value;
          },
          onComplete: () => {
            if (this.shieldMat) this.shieldMat.uniforms.uShock.value = 0;
            if (this.oceanMat) this.oceanMat.uniforms.uShock.value = 0;
          }
        }
      );
    }
  }

  // -------------------------------------------------------------------
  // GSAP CINEMATIC CAMERA FLIGHTS
  // -------------------------------------------------------------------
  flyToPreset(presetName, instant = false) {
    const p = CAMERA_PRESETS[presetName] || CAMERA_PRESETS.vista;
    this.activePreset = presetName;
    this.dragOffset.x = 0;
    this.dragOffset.y = 0;
    this.flyToCoords(p.pos, p.target, p.warmth, instant);
  }

  flyToCoords(posArr, targetArr, warmth = null, instant = false) {
    if (!this.webglReady) return;
    if (this.camTween) this.camTween.kill();

    const dstPos = { x: posArr[0], y: posArr[1], z: posArr[2] };
    const dstTgt = { x: targetArr[0], y: targetArr[1], z: targetArr[2] };

    if (instant || !window.gsap) {
      this.baseCamPos.set(dstPos.x, dstPos.y, dstPos.z);
      this.baseCamTarget.set(dstTgt.x, dstTgt.y, dstTgt.z);
      if (warmth !== null) this.warmthObj.value = warmth;
      return;
    }

    const tl = gsap.timeline({ defaults: { duration: 1.05, ease: 'power3.inOut' } });
    tl.to(this.baseCamPos, dstPos, 0);
    tl.to(this.baseCamTarget, dstTgt, 0);
    if (warmth !== null) {
      tl.to(this.warmthObj, { value: warmth, duration: 1.15, ease: 'sine.inOut' }, 0);
    }
    this.camTween = tl;
  }

  focusBuildingOrTower(targetKey) {
    if (targetKey === 'building' || targetKey === 'المبنى') {
      this.flyToCoords([0, 11.5, 16.5], [0, 4.2, 0], 0.14);
      return;
    }
    const found = TOWER_DEFS.find(t => t.id === targetKey || t.label === targetKey) || TOWER_DEFS[0];
    const dir = new THREE.Vector3(found.pos[0], 0, found.pos[2]).normalize();
    this.flyToCoords(
      [found.pos[0] + dir.x * 9.5, 9.5, found.pos[2] + dir.z * 9.5 + 4],
      [found.pos[0], 3.2, found.pos[2]],
      0.14
    );
  }

  focusLeaderById(leaderId) {
    const m = this.rallyLeaderMeshes.find(x => x.id === leaderId);
    if (!m) return;
    const p = m.originPos;
    this.flyToCoords([p.x * 0.82, 11.5, p.z * 0.82 + 9.5], [p.x * 0.55, 2.8, p.z * 0.55], 0.14);
  }

  setQuality(mode) {
    if (!QUALITY_PROFILES[mode]) return;
    this.quality = mode;
    const prof = QUALITY_PROFILES[mode];
    this.currentDpr = Math.min(window.devicePixelRatio || 1, prof.maxDpr);
    if (this.renderer) {
      this.renderer.setPixelRatio(this.currentDpr);
    }
  }

  // -------------------------------------------------------------------
  // INTERACTIVE VISTA EVENTS (MOUSE PARALLAX, TOUCH DRAG, RAYCASTING)
  // -------------------------------------------------------------------
  _bindEvents() {
    window.addEventListener('resize', () => {
      if (!this.renderer || !this.camera) return;
      this.camera.aspect = window.innerWidth / Math.max(1, window.innerHeight);
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
    });

    window.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'mouse') {
        this.pointerTarget.x = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
        this.pointerTarget.y = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
      }
      if (this.isDragging) {
        const dx = (e.clientX - this.dragStart.x) / Math.max(1, window.innerWidth);
        const dy = (e.clientY - this.dragStart.y) / Math.max(1, window.innerHeight);
        this.dragOffset.x = Math.max(-7, Math.min(7, this.dragOffset.x - dx * 12));
        this.dragOffset.y = Math.max(-3, Math.min(4, this.dragOffset.y + dy * 7));
        this.dragStart.x = e.clientX;
        this.dragStart.y = e.clientY;
      }
    }, { passive: true });

    const canvas = this.renderer.domElement;
    let downX = 0, downY = 0;

    // WebGL context loss & restore protection (prevents black screen on mobile app switch)
    canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this.contextLost = true;
      this.stop();
      if (this.container) this.container.classList.add('webgl-fallback-active');
    }, false);

    canvas.addEventListener('webglcontextrestored', () => {
      this.contextLost = false;
      if (this.container) this.container.classList.remove('webgl-fallback-active');
      if (this.renderer) {
        this.renderer.setPixelRatio(this.currentDpr);
        this.renderer.setSize(window.innerWidth, window.innerHeight);
      }
      this.start();
    }, false);

    // Only drag camera when touch/pointer starts directly on empty 3D canvas (never blocks drawer/modal scrolling)
    canvas.addEventListener('pointerdown', (e) => {
      if (e.target !== canvas) return;
      this.isDragging = true;
      downX = e.clientX;
      downY = e.clientY;
      this.dragStart.x = e.clientX;
      this.dragStart.y = e.clientY;
    }, { passive: true });

    window.addEventListener('pointerup', (e) => {
      if (!this.isDragging) return;
      this.isDragging = false;
      const moved = Math.hypot(e.clientX - downX, e.clientY - downY);
      if (moved < 6 && this.rallyModeActive && e.target === canvas) {
        this._handleCanvasClick(e.clientX, e.clientY);
      }
    });

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.stop();
      else this.start();
    });
  }

  _handleCanvasClick(clientX, clientY) {
    if (!this.camera) return;
    const ndc = new THREE.Vector2(
      (clientX / Math.max(1, window.innerWidth)) * 2 - 1,
      -(clientY / Math.max(1, window.innerHeight)) * 2 + 1
    );
    this.raycaster.setFromCamera(ndc, this.camera);
    const targets = [...this.clickables, ...this.rallyLeaderMeshes.map(m => m.mesh)];
    const hits = this.raycaster.intersectObjects(targets, false);
    if (!hits.length) return;
    const info = hits[0].object.userData;
    if (!info) return;
    if (info.focusPos && info.focusTarget) {
      this.flyToCoords(info.focusPos, info.focusTarget, 0.14);
    }
    if (this.onObjectClick) this.onObjectClick(info);
  }

  // -------------------------------------------------------------------
  // 60/120FPS RENDER LOOP + DYNAMIC RESOLUTION SCALING
  // -------------------------------------------------------------------
  start() {
    if (!this.webglReady || this.contextLost || this.rafId || document.hidden) return;
    this.lastTime = performance.now();
    const tick = (now) => {
      if (document.hidden || this.contextLost) {
        this.rafId = null;
        return;
      }
      const rawDtMs = now - this.lastTime;
      this.lastTime = now;
      const dt = Math.min(0.05, Math.max(0.001, rawDtMs / 1000));
      this.elapsed += dt;

      this._updateDynamicResolution(rawDtMs);
      this._updateScene(dt);
      this.renderer.render(this.scene, this.camera);
      this._projectRallyMarkers();

      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  stop() {
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  _updateDynamicResolution(rawDtMs) {
    if (rawDtMs <= 0 || rawDtMs > 120) return;
    this.emaFrameMs = this.emaFrameMs * 0.92 + rawDtMs * 0.08;
    this.perfCheckTimer += rawDtMs;

    // 1.8s Cooldown + Hysteresis streaks to prevent DPR oscillation
    if (this.perfCheckTimer >= 1800) {
      this.perfCheckTimer = 0;
      const prof = QUALITY_PROFILES[this.quality] || QUALITY_PROFILES.balanced;
      const maxAllowed = Math.min(window.devicePixelRatio || 1, prof.maxDpr);

      if (this.emaFrameMs > prof.targetMs * 1.32 && this.currentDpr > prof.minDpr) {
        this.highFpsStreak = 0;
        this.lowFpsStreak++;
        if (this.lowFpsStreak >= 2 || this.emaFrameMs > prof.targetMs * 1.65) {
          this.lowFpsStreak = 0;
          this.currentDpr = Math.max(prof.minDpr, +(this.currentDpr - 0.12).toFixed(2));
          this.renderer.setPixelRatio(this.currentDpr);
        }
      } else if (this.emaFrameMs < prof.targetMs * 0.72 && this.currentDpr < maxAllowed) {
        this.lowFpsStreak = 0;
        this.highFpsStreak++;
        if (this.highFpsStreak >= 2) {
          this.highFpsStreak = 0;
          this.currentDpr = Math.min(maxAllowed, +(this.currentDpr + 0.08).toFixed(2));
          this.renderer.setPixelRatio(this.currentDpr);
        }
      } else {
        this.lowFpsStreak = 0;
        this.highFpsStreak = 0;
      }
    }
  }

  _updateScene(dt) {
    const t = this.elapsed;
    const w = this.warmthObj.value;

    if (this.skyMat) {
      this.skyMat.uniforms.uTime.value = t;
      this.skyMat.uniforms.uWarmth.value = w;
    }
    if (this.oceanMat) {
      this.oceanMat.uniforms.uTime.value = t;
      this.oceanMat.uniforms.uWarmth.value = w;
    }
    if (this.shieldMat) {
      this.shieldMat.uniforms.uTime.value = t;
      this.shieldMat.uniforms.uWarmth.value = w;
    }

    // Rotate lighthouse beam smoothly
    if (this.beaconBeamGroup) {
      this.beaconBeamGroup.rotation.y += dt * 0.34;
    }

    // Bob & rotate 4 defense tower crowns
    this.towerCrowns.forEach((crown, idx) => {
      crown.rotation.y += dt * 0.9;
      crown.position.y = 4.95 + Math.sin(t * 1.8 + idx * 1.5) * 0.18;
    });

    // Move patrol boats/drones gently on sea
    this.drones.forEach((d) => {
      d.angle += dt * d.speed;
      const x = Math.cos(d.angle) * d.radius;
      const z = Math.sin(d.angle) * d.radius;
      const y = 0.25 + Math.sin(t * 2.1 + d.bobPhase) * 0.14;
      d.mesh.position.set(x, y, z);
      const nextAng = d.angle + (d.speed >= 0 ? 0.08 : -0.08);
      d.mesh.lookAt(Math.cos(nextAng) * d.radius, y, Math.sin(nextAng) * d.radius);
    });

    // Drift 3D atmospheric light motes
    if (this.motes) {
      this.motes.rotation.y += dt * 0.018;
      this.motes.position.y = Math.sin(t * 0.45) * 0.45;
    }

    // Smooth damped camera drift (Interactive Vista)
    const p = CAMERA_PRESETS[this.activePreset] || CAMERA_PRESETS.vista;
    this.pointerSmooth.x += (this.pointerTarget.x - this.pointerSmooth.x) * Math.min(1, dt * 3.8);
    this.pointerSmooth.y += (this.pointerTarget.y - this.pointerSmooth.y) * Math.min(1, dt * 3.8);

    const idleSwayX = Math.sin(t * 0.24) * 0.55;
    const idleSwayY = Math.cos(t * 0.19) * 0.28;

    this.camera.position.set(
      this.baseCamPos.x + this.pointerSmooth.x * p.driftX + this.dragOffset.x + idleSwayX,
      Math.max(3.2, this.baseCamPos.y - this.pointerSmooth.y * p.driftY + this.dragOffset.y + idleSwayY),
      this.baseCamPos.z
    );
    this.currentLookAt.copy(this.baseCamTarget);
    this.camera.lookAt(this.currentLookAt);
  }

  _projectRallyMarkers() {
    if (!this.rallyModeActive || !this.onProjectedMarkers || !this.camera) return;
    const w = window.innerWidth;
    const h = window.innerHeight;
    const projected = [];

    // Building center marker (strictly in front of camera: -1 < z < 1)
    const bVec = new THREE.Vector3(0, 10.6, 0).project(this.camera);
    if (bVec.z > -1 && bVec.z < 1) {
      projected.push({
        type: 'building',
        id: 'building',
        label: '🏛️ المبنى',
        x: Math.max(48, Math.min(w - 48, (bVec.x * 0.5 + 0.5) * w)),
        y: Math.max(72, Math.min(h * 0.52, (-bVec.y * 0.5 + 0.5) * h))
      });
    }

    // Leader markers (strictly in front of camera: -1 < z < 1)
    this.rallyLeaderMeshes.forEach((m) => {
      const v = m.worldPos.clone().project(this.camera);
      if (v.z > -1 && v.z < 1) {
        const sx = (v.x * 0.5 + 0.5) * w;
        const sy = (-v.y * 0.5 + 0.5) * h;
        if (sx >= 24 && sx <= w - 24 && sy >= 68 && sy <= h * 0.54) {
          projected.push({
            type: 'leader',
            id: m.id,
            order: m.order,
            label: m.name,
            march: m.march,
            selected: m.selected,
            x: sx,
            y: sy
          });
        }
      }
    });

    this.onProjectedMarkers(projected);
  }
}

const engine = new AegisWorld3DEngine();
window.AegisWorld3D = engine;
window.dispatchEvent(new CustomEvent('aegis-world3d-ready', { detail: engine }));
