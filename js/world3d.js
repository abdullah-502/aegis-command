/* =====================================================================
   AEGIS COMMAND OS V10.1 — LIVING KEY-ART 3D SHADER ENGINE (js/world3d.js)
   Three.js 0.169.0 ES Module • assets/building-stage.jpg + Custom GLSL
   60/120fps Dynamic PixelRatio + Hysteresis • WebGL Recovery • Zero Audio
   ===================================================================== */
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.169.0/build/three.module.js';

const KEY_ART_URL = 'assets/building-stage.jpg';
const KEY_ART_ASPECT = 16 / 9;

// Exact UV coordinates mapped directly from assets/building-stage.jpg (u: left->right, v: bottom->top)
const UV_LANDMARKS = {
  domeCenter: { u: 0.50, v: 0.525 },
  spireTop:   { u: 0.502, v: 0.70 },
  building:   { u: 0.50, v: 0.56, label: 'المبنى' },
  tower_nw:   { u: 0.270, v: 0.735, label: 'برج الشمال الغربي' },
  tower_ne:   { u: 0.732, v: 0.735, label: 'برج الشمال الشرقي' },
  tower_sw:   { u: 0.236, v: 0.255, label: 'برج الجنوب الغربي' },
  tower_se:   { u: 0.764, v: 0.255, label: 'برج الجنوب الشرقي' }
};

const QUALITY_PROFILES = {
  smooth:   { label: 'سلس 120Hz', minDpr: 0.75, maxDpr: 1.15, targetMs: 11.5 },
  balanced: { label: 'متوازن',     minDpr: 0.85, maxDpr: 1.5,  targetMs: 16.5 },
  ultra:    { label: 'فائق',       minDpr: 1.0,  maxDpr: 1.75, targetMs: 20.0 }
};

// Camera presets in normalized UV pan offsets & zoom (strictly clamped to prevent black edges)
const CAMERA_PRESETS = {
  vista:         { u: 0.50, v: 0.52, zoom: 1.00, warmth: 0.08, dim: 0.00, tilt: 1.0 },
  rally_sync:    { u: 0.50, v: 0.56, zoom: 1.12, warmth: 0.04, dim: 0.05, tilt: 0.75 },
  troop_calc:    { u: 0.46, v: 0.50, zoom: 1.06, warmth: 0.14, dim: 0.22, tilt: 0.65 },
  hero_wheel:    { u: 0.52, v: 0.55, zoom: 1.08, warmth: 0.85, dim: 0.16, tilt: 0.75 },
  joiner_heroes: { u: 0.50, v: 0.52, zoom: 1.03, warmth: 0.16, dim: 0.28, tilt: 0.55 },
  event_card:    { u: 0.50, v: 0.52, zoom: 1.03, warmth: 0.24, dim: 0.30, tilt: 0.55 }
};

// ---------------------------------------------------------------------
// CUSTOM GLSL SHADER OVER assets/building-stage.jpg (60/120fps)
// ---------------------------------------------------------------------
const KEYART_VERTEX = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const KEYART_FRAGMENT = `
  uniform sampler2D uMap;
  uniform float uTime;
  uniform float uShock;
  uniform float uWarmth;
  uniform float uDim;
  varying vec2 vUv;

  float ellipseMask(vec2 uv, vec2 center, vec2 radius, float feather) {
    vec2 d = (uv - center) / radius;
    return 1.0 - smoothstep(1.0 - feather, 1.0 + feather, length(d));
  }

  void main() {
    vec2 uv = vUv;
    float t = uTime;

    // 1. Exact masks for Central Shield Dome & 4 Defense Towers
    vec2 domeCenter = vec2(0.50, 0.525);
    float domeMask = ellipseMask(uv, domeCenter, vec2(0.232, 0.315), 0.10);
    float tNW = ellipseMask(uv, vec2(0.270, 0.735), vec2(0.048, 0.105), 0.25);
    float tNE = ellipseMask(uv, vec2(0.732, 0.735), vec2(0.048, 0.105), 0.25);
    float tSW = ellipseMask(uv, vec2(0.236, 0.255), vec2(0.056, 0.125), 0.25);
    float tSE = ellipseMask(uv, vec2(0.764, 0.255), vec2(0.056, 0.125), 0.25);

    float structureMask = clamp(domeMask + tNW + tNE + tSW + tSE, 0.0, 1.0);
    float seaMask = 1.0 - structureMask;

    // 2. Smooth Multi-Wave UV Ripple ONLY on the sea (never distorts building/towers)
    float w1 = sin(uv.x * 34.0 + uv.y * 16.0 + t * 1.45) * 0.0024;
    float w2 = cos(uv.x * 22.0 - uv.y * 28.0 - t * 1.15) * 0.0018;
    float w3 = sin((uv.x + uv.y) * 48.0 + t * 2.05) * 0.0010;
    vec2 waveOffset = vec2(w1 + w3, w2 - w3 * 0.7) * seaMask;

    // Clamp displaced UVs cleanly inside [0.002, 0.998]
    vec2 sampleUv = clamp(uv + waveOffset, vec2(0.002), vec2(0.998));
    vec3 col = texture2D(uMap, sampleUv).rgb;

    // 3. Living Sea Specular Moonlight Shimmer & Soft Edge Sea Mist
    float shimmerWave = sin(uv.x * 62.0 + t * 1.9) * cos(uv.y * 44.0 - t * 1.4);
    float moonGlint = smoothstep(0.68, 0.98, shimmerWave) * seaMask;
    float moonBand = exp(-pow((uv.x - 0.50) * 3.1, 2.0)) * smoothstep(0.05, 0.92, uv.y);
    vec3 glintCol = mix(vec3(0.42, 0.78, 0.98), vec3(1.0, 0.80, 0.45), uWarmth * 0.85);
    col += glintCol * moonGlint * (0.045 + 0.075 * moonBand);

    // Subtle drifting sea mist on outer corners
    float edgeDist = length((uv - vec2(0.5, 0.5)) * vec2(1.45, 1.15));
    float mistWave = 0.5 + 0.5 * sin(uv.x * 7.0 - t * 0.35 + cos(uv.y * 5.0 + t * 0.25));
    float mist = smoothstep(0.55, 1.12, edgeDist) * seaMask * mistWave * 0.14;
    col = mix(col, mix(vec3(0.09, 0.22, 0.34), vec3(0.32, 0.22, 0.12), uWarmth * 0.75), mist);

    // 4. Shield Dome Animated Cyan Energy Shimmer
    vec2 domeLocal = (uv - domeCenter) / vec2(0.232, 0.315);
    float domeR = length(domeLocal);
    float domeRim = smoothstep(0.68, 0.96, domeR) * (1.0 - smoothstep(0.96, 1.06, domeR));
    float scanPulse = smoothstep(0.76, 1.0, sin(domeLocal.y * 9.0 - t * 2.1)) * domeMask;
    float breathe = 0.5 + 0.5 * sin(t * 2.0);
    col += vec3(0.18, 0.72, 0.98) * (domeRim * (0.14 + breathe * 0.12) + scanPulse * 0.10);

    // 5. Central Spire Warm Pulsing Beacon Glow + Slow Rotating Searchlight Beam
    vec2 spirePos = vec2(0.502, 0.70);
    vec2 toSpire = (uv - spirePos) * vec2(1.7778, 1.0);
    float spireDist = length(toSpire);
    float beaconGlow = exp(-spireDist * 19.0) * (0.36 + 0.18 * sin(t * 2.8));
    col += vec3(1.0, 0.84, 0.48) * beaconGlow;

    // Soft rotating searchlight beam originating from central spire
    float beamAngle = t * 0.42;
    vec2 beamDir = vec2(cos(beamAngle), sin(beamAngle));
    vec2 normSpire = normalize(toSpire + vec2(1e-5));
    float align1 = max(dot(normSpire, beamDir), 0.0);
    float align2 = max(dot(normSpire, -beamDir), 0.0);
    float beamShape = (pow(align1, 24.0) + pow(align2, 24.0)) * smoothstep(0.02, 0.09, spireDist) * exp(-spireDist * 2.4);
    vec3 beamCol = mix(vec3(0.55, 0.88, 1.0), vec3(1.0, 0.82, 0.46), uWarmth * 0.7);
    col += beamCol * beamShape * 0.24;

    // 6. Real-Time Rally Impact Shockwave Ring (uShock) on Dome & Sea
    if (uShock > 0.001) {
      vec2 shockD = (uv - domeCenter) * vec2(1.7778, 1.0);
      float sDist = length(shockD);
      float ringR = 0.06 + uShock * 0.88;
      float ring = exp(-pow((sDist - ringR) * 18.0, 2.0)) * (1.0 - uShock);
      float domeFlash = domeMask * (1.0 - uShock) * 0.42;
      col += vec3(1.0, 0.78, 0.28) * ring * 0.85;
      col += vec3(0.35, 0.86, 1.0) * domeFlash;
    }

    // 7. Atmospheric Mood Shift (Warm Golden Horizon for Hero Wheel + Calm Dim for Panels)
    if (uWarmth > 0.01) {
      vec3 warmTint = vec3(1.0, 0.76, 0.42);
      float topGrad = smoothstep(0.15, 0.95, uv.y);
      col = mix(col, col * vec3(1.12, 0.96, 0.78) + warmTint * (0.10 * topGrad), uWarmth * 0.65);
    }
    if (uDim > 0.001) {
      col *= (1.0 - uDim);
    }

    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
  }
`;

// ---------------------------------------------------------------------
// ENGINE CLASS
// ---------------------------------------------------------------------
class AegisWorld3DEngine {
  constructor() {
    this.container = null;
    this.renderer = null;
    this.scene = null;
    this.camera = null;
    this.webglReady = false;
    this.contextLost = false;
    this.rafId = null;
    this.lastTime = 0;
    this.elapsed = 0;

    // Plane geometry metrics (updated on resize so key-art always covers viewport with zero black borders)
    this.planeW = 32;
    this.planeH = 18;
    this.baseCamZ = 19;
    this.keyArtMesh = null;
    this.keyArtMat = null;

    // Performance & Dynamic Resolution Scaling (1.8s Cooldown + Hysteresis)
    this.quality = 'balanced';
    this.currentDpr = 1.25;
    this.emaFrameMs = 10;
    this.perfCheckTimer = 0;
    this.lowFpsStreak = 0;
    this.highFpsStreak = 0;

    // 2.5D Camera Parallax, Pan & Zoom
    this.activePreset = 'vista';
    this.camState = { u: 0.50, v: 0.52, zoom: 1.0, warmth: 0.08, dim: 0.0, tilt: 1.0 };
    this.camTween = null;
    this.pointerTarget = { x: 0, y: 0 };
    this.pointerSmooth = { x: 0, y: 0 };
    this.isDragging = false;
    this.dragOffset = { x: 0, y: 0 };
    this.dragStart = { x: 0, y: 0 };
    this.shockObj = { value: 0 };

    // 3D Overlay Entities (Motes, Sea Drones, Rally Beacons & Arcs)
    this.motes = null;
    this.drones = [];
    this.rallyModeActive = false;
    this.rallyGroup = new THREE.Group();
    this.rallyLeaderMeshes = [];
    this.rallyLeadersData = [];
    this.rallyArcGroup = new THREE.Group();
    this.activeArcs = [];
    this.arcTween = null;
    this.arcCleanupTimer = null;
    this.raycaster = new THREE.Raycaster();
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
      this.renderer.toneMapping = THREE.NoToneMapping;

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
      this.scene.background = new THREE.Color(0x040b16);

      this.camera = new THREE.PerspectiveCamera(42, window.innerWidth / Math.max(1, window.innerHeight), 0.1, 160);
      this._updateViewportMetrics();

      this._buildLivingKeyArt();
      this._buildSeaDrones();
      this._buildAtmosphereMotes();

      this.rallyGroup.visible = false;
      this.scene.add(this.rallyGroup);
      this.scene.add(this.rallyArcGroup);

      this._bindEvents();
      this.webglReady = true;
      this.start();
      return true;
    } catch {
      this.webglReady = false;
      this.container.classList.add('webgl-fallback-active');
      return false;
    }
  }

  _updateViewportMetrics() {
    if (!this.camera) return;
    const w = window.innerWidth;
    const h = Math.max(1, window.innerHeight);
    const viewAspect = w / h;
    this.camera.aspect = viewAspect;
    this.camera.updateProjectionMatrix();

    // Compute camera distance so the 16:9 key-art plane ALWAYS covers the viewport with a 15% overscan margin
    // (guarantees ZERO black edges during 2.5D parallax tilt, pan, or mobile portrait aspect)
    const vFovRad = THREE.MathUtils.degToRad(this.camera.fov);
    const tanHalf = Math.tan(vFovRad * 0.5);
    const overscan = 1.15;

    const zForHeight = (this.planeH / overscan) / (2 * tanHalf);
    const zForWidth = (this.planeW / overscan) / (2 * tanHalf * viewAspect);
    this.baseCamZ = Math.min(zForHeight, zForWidth);
  }

  // Convert key-art UV (u: 0..1, v: 0..1) into exact 3D world point on the key-art plane
  uvToWorld(u, v, zOffset = 0) {
    return new THREE.Vector3(
      (u - 0.5) * this.planeW,
      (v - 0.5) * this.planeH,
      zOffset
    );
  }

  _buildLivingKeyArt() {
    const loader = new THREE.TextureLoader();
    const tex = loader.load(KEY_ART_URL);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.generateMipmaps = false;

    const geo = new THREE.PlaneGeometry(this.planeW, this.planeH, 1, 1);
    this.keyArtMat = new THREE.ShaderMaterial({
      vertexShader: KEYART_VERTEX,
      fragmentShader: KEYART_FRAGMENT,
      uniforms: {
        uMap: { value: tex },
        uTime: { value: 0 },
        uShock: { value: 0 },
        uWarmth: { value: this.camState.warmth },
        uDim: { value: this.camState.dim }
      },
      depthWrite: true
    });

    this.keyArtMesh = new THREE.Mesh(geo, this.keyArtMat);
    this.keyArtMesh.position.set(0, 0, 0);
    this.scene.add(this.keyArtMesh);
  }

  _buildSeaDrones() {
    const cyanMat = new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.9 });
    const amberMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.9 });
    const haloMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.28,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });

    for (let i = 0; i < 6; i++) {
      const g = new THREE.Group();
      const core = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), i % 2 === 0 ? cyanMat : amberMat);
      const halo = new THREE.Mesh(new THREE.RingGeometry(0.15, 0.34, 16), haloMat);
      g.add(core, halo);
      this.scene.add(g);

      this.drones.push({
        mesh: g,
        rx: 0.30 + (i % 3) * 0.055,
        ry: 0.37 + (i % 2) * 0.05,
        speed: (0.10 + (i % 4) * 0.028) * (i % 2 === 0 ? 1 : -1),
        angle: (i / 6) * Math.PI * 2,
        phase: i * 1.4
      });
    }
  }

  _buildAtmosphereMotes() {
    const count = 110;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3]     = (Math.random() - 0.5) * (this.planeW * 0.92);
      positions[i * 3 + 1] = (Math.random() - 0.5) * (this.planeH * 0.92);
      positions[i * 3 + 2] = 0.6 + Math.random() * 4.8;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const mat = new THREE.PointsMaterial({
      color: 0xbfe9ff,
      size: 0.16,
      transparent: true,
      opacity: 0.52,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    this.motes = new THREE.Points(geo, mat);
    this.scene.add(this.motes);
  }

  // -------------------------------------------------------------------
  // MEMORY-SAFE DISPOSAL & 3D RALLY MARKERS / ARCS
  // -------------------------------------------------------------------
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

  setRallyMode(active) {
    this.rallyModeActive = !!active;
    this.rallyGroup.visible = this.rallyModeActive;
    if (!this.rallyModeActive) {
      this.clearRallyArcs();
      if (this.onProjectedMarkers) this.onProjectedMarkers([]);
    }
  }

  syncRallyLeaders(rows, selectedId) {
    this.rallyLeadersData = rows || [];
    this._disposeObjectTree(this.rallyGroup);
    this.rallyLeaderMeshes = [];

    const count = Math.max(1, this.rallyLeadersData.length);
    const cx = UV_LANDMARKS.domeCenter.u;
    const cy = UV_LANDMARKS.domeCenter.v;

    this.rallyLeadersData.forEach((r, idx) => {
      // Position leaders in the open sea around the dome (between towers)
      const ang = -Math.PI * 0.5 + (idx * Math.PI * 2) / count;
      const u = Math.max(0.14, Math.min(0.86, cx + Math.cos(ang) * 0.30));
      const v = Math.max(0.20, Math.min(0.84, cy + Math.sin(ang) * 0.33));
      const pos = this.uvToWorld(u, v, 0.25);
      const isSel = r.id === selectedId;

      const g = new THREE.Group();
      g.position.copy(pos);

      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.32, 0.48, 24),
        new THREE.MeshBasicMaterial({
          color: isSel ? 0x38bdf8 : 0xf59e0b,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.92
        })
      );
      const dot = new THREE.Mesh(
        new THREE.SphereGeometry(0.18, 12, 12),
        new THREE.MeshBasicMaterial({ color: isSel ? 0xe0f2fe : 0xfef08a })
      );
      dot.position.z = 0.12;

      g.add(ring, dot);
      this.rallyGroup.add(g);

      this.rallyLeaderMeshes.push({
        id: r.id,
        order: idx + 1,
        name: r.name,
        march: r.march,
        launchAt: r.launchAt,
        impactAt: r.impactAt,
        selected: isSel,
        u,
        v,
        worldPos: pos.clone(),
        labelPos: pos.clone().add(new THREE.Vector3(0, 0.65, 0.2))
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

  fireRallyArcs(durationSec = 3.8, onImpact) {
    this.clearRallyArcs();
    if (!this.webglReady || this.contextLost) {
      if (onImpact) this.arcCleanupTimer = setTimeout(onImpact, durationSec * 1000);
      return;
    }

    const targetPos = this.uvToWorld(UV_LANDMARKS.domeCenter.u, UV_LANDMARKS.domeCenter.v, 0.55);
    const maxImpact = Math.max(1, ...this.rallyLeaderMeshes.map(m => m.impactAt || 1));

    this.rallyLeaderMeshes.forEach((m) => {
      const startPos = m.worldPos.clone();
      const mid = new THREE.Vector3().addVectors(startPos, targetPos).multiplyScalar(0.5);
      mid.z += 4.2 + Math.random() * 1.4; // True 3D arc rising out of the sea toward the camera

      const curve = new THREE.QuadraticBezierCurve3(startPos, mid, targetPos.clone());
      const tubeGeo = new THREE.TubeGeometry(curve, 36, m.selected ? 0.085 : 0.055, 8, false);
      const tubeMat = new THREE.MeshBasicMaterial({
        color: m.selected ? 0x38bdf8 : 0xfbbf24,
        transparent: true,
        opacity: 0.52,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      const tube = new THREE.Mesh(tubeGeo, tubeMat);
      this.rallyArcGroup.add(tube);

      const orbGeo = new THREE.SphereGeometry(m.selected ? 0.28 : 0.21, 12, 12);
      const orbMat = new THREE.MeshBasicMaterial({ color: m.selected ? 0xe0f2fe : 0xfef08a });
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
              a.tubeMat.opacity = 0.78;
            } else {
              a.orb.visible = false;
              a.tubeMat.opacity = local > 1 ? 0.18 : 0.42;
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
            if (this.keyArtMat) this.keyArtMat.uniforms.uShock.value = this.shockObj.value;
          },
          onComplete: () => {
            if (this.keyArtMat) this.keyArtMat.uniforms.uShock.value = 0;
          }
        }
      );
    }
  }

  // -------------------------------------------------------------------
  // GSAP 2.5D PAN & ZOOM CAMERA FLIGHTS (STRICTLY EDGE-CLAMPED)
  // -------------------------------------------------------------------
  flyToPreset(presetName, instant = false) {
    const p = CAMERA_PRESETS[presetName] || CAMERA_PRESETS.vista;
    this.activePreset = presetName;
    this.dragOffset.x = 0;
    this.dragOffset.y = 0;
    this._animateCamState(p, instant);
  }

  _animateCamState(target, instant = false) {
    if (!this.webglReady) return;
    if (this.camTween) this.camTween.kill();

    if (instant || !window.gsap) {
      Object.assign(this.camState, target);
      return;
    }

    this.camTween = gsap.to(this.camState, {
      ...target,
      duration: 0.95,
      ease: 'power3.inOut'
    });
  }

  focusBuildingOrTower(targetKey) {
    const lm = UV_LANDMARKS[targetKey] || UV_LANDMARKS.building;
    const isBuilding = targetKey === 'building' || targetKey === 'المبنى';
    this._animateCamState({
      u: lm.u,
      v: lm.v,
      zoom: isBuilding ? 1.24 : 1.32,
      warmth: 0.04,
      dim: 0.04,
      tilt: 0.65
    });
  }

  focusLeaderById(leaderId) {
    const m = this.rallyLeaderMeshes.find(x => x.id === leaderId);
    if (!m) return;
    this._animateCamState({
      u: m.u,
      v: m.v,
      zoom: 1.26,
      warmth: 0.04,
      dim: 0.04,
      tilt: 0.65
    });
  }

  setQuality(mode) {
    if (!QUALITY_PROFILES[mode]) return;
    this.quality = mode;
    const prof = QUALITY_PROFILES[mode];
    this.currentDpr = Math.min(window.devicePixelRatio || 1, prof.maxDpr);
    if (this.renderer) this.renderer.setPixelRatio(this.currentDpr);
  }

  // -------------------------------------------------------------------
  // EVENTS: PARALLAX, TOUCH GUARD, RAYCASTING, WEBGL CONTEXT RECOVERY
  // -------------------------------------------------------------------
  _bindEvents() {
    window.addEventListener('resize', () => {
      if (!this.renderer || !this.camera) return;
      this.renderer.setSize(window.innerWidth, window.innerHeight);
      this._updateViewportMetrics();
    });

    window.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'mouse') {
        this.pointerTarget.x = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
        this.pointerTarget.y = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
      }
      if (this.isDragging) {
        const dx = (e.clientX - this.dragStart.x) / Math.max(1, window.innerWidth);
        const dy = (e.clientY - this.dragStart.y) / Math.max(1, window.innerHeight);
        this.dragOffset.x = Math.max(-1, Math.min(1, this.dragOffset.x - dx * 2.2));
        this.dragOffset.y = Math.max(-1, Math.min(1, this.dragOffset.y + dy * 2.2));
        this.dragStart.x = e.clientX;
        this.dragStart.y = e.clientY;
      }
    }, { passive: true });

    const canvas = this.renderer.domElement;
    let downX = 0, downY = 0;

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
      this._updateViewportMetrics();
      this.start();
    }, false);

    // Drag only starts on empty 3D canvas (never blocks drawer/modal vertical scrolling)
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
    if (!this.camera || !this.keyArtMesh) return;
    const ndc = new THREE.Vector2(
      (clientX / Math.max(1, window.innerWidth)) * 2 - 1,
      -(clientY / Math.max(1, window.innerHeight)) * 2 + 1
    );
    this.raycaster.setFromCamera(ndc, this.camera);
    const hits = this.raycaster.intersectObject(this.keyArtMesh, false);
    if (!hits.length || !hits[0].uv) return;

    const { x: u, y: v } = hits[0].uv;

    // Check 4 defense towers first
    for (const key of ['tower_nw', 'tower_ne', 'tower_sw', 'tower_se']) {
      const t = UV_LANDMARKS[key];
      if (Math.hypot((u - t.u) * 1.4, v - t.v) < 0.095) {
        this.focusBuildingOrTower(key);
        if (this.onObjectClick) this.onObjectClick({ clickType: 'tower', id: key, label: t.label });
        return;
      }
    }

    // Check rally leaders
    for (const m of this.rallyLeaderMeshes) {
      if (Math.hypot((u - m.u) * 1.4, v - m.v) < 0.075) {
        this.focusLeaderById(m.id);
        if (this.onObjectClick) this.onObjectClick({ clickType: 'leader', leaderId: m.id, label: m.name });
        return;
      }
    }

    // Check central building dome
    const d = UV_LANDMARKS.domeCenter;
    if (Math.hypot((u - d.u) / 0.24, (v - d.v) / 0.32) < 1.0) {
      this.focusBuildingOrTower('building');
      if (this.onObjectClick) this.onObjectClick({ clickType: 'building', label: 'المبنى' });
    }
  }

  // -------------------------------------------------------------------
  // 60/120FPS LOOP + DYNAMIC RESOLUTION SCALING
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

    if (this.keyArtMat) {
      this.keyArtMat.uniforms.uTime.value = t;
      this.keyArtMat.uniforms.uWarmth.value = this.camState.warmth;
      this.keyArtMat.uniforms.uDim.value = this.camState.dim;
    }

    // Move patrol drones smoothly around the sea perimeter
    this.drones.forEach((d) => {
      d.angle += dt * d.speed;
      const u = UV_LANDMARKS.domeCenter.u + Math.cos(d.angle) * d.rx;
      const v = UV_LANDMARKS.domeCenter.v + Math.sin(d.angle) * d.ry;
      const p = this.uvToWorld(u, v, 0.22 + Math.sin(t * 2.0 + d.phase) * 0.05);
      d.mesh.position.copy(p);
    });

    // Drift 3D atmospheric light motes
    if (this.motes) {
      this.motes.position.x = Math.sin(t * 0.22) * 0.65;
      this.motes.position.y = Math.cos(t * 0.18) * 0.42;
    }

    // Smooth Damped 2.5D Camera Parallax & Strict Edge Clamping (ZERO black borders!)
    this.pointerSmooth.x += (this.pointerTarget.x - this.pointerSmooth.x) * Math.min(1, dt * 4.2);
    this.pointerSmooth.y += (this.pointerTarget.y - this.pointerSmooth.y) * Math.min(1, dt * 4.2);

    const camZ = Math.max(4.5, this.baseCamZ / Math.max(1.0, this.camState.zoom));
    const vFovRad = THREE.MathUtils.degToRad(this.camera.fov);
    const halfVisH = Math.tan(vFovRad * 0.5) * camZ;
    const halfVisW = halfVisH * this.camera.aspect;

    // Max safe pan so the frustum NEVER leaves the key-art plane
    const margin = 0.35;
    const maxPanX = Math.max(0, (this.planeW * 0.5) - halfVisW - margin);
    const maxPanY = Math.max(0, (this.planeH * 0.5) - halfVisH - margin);

    const desiredTargetX = (this.camState.u - 0.5) * this.planeW;
    const desiredTargetY = (this.camState.v - 0.5) * this.planeH;

    const driftX = (this.pointerSmooth.x * 0.55 + this.dragOffset.x * 0.9) * this.camState.tilt;
    const driftY = (-this.pointerSmooth.y * 0.45 + this.dragOffset.y * 0.7) * this.camState.tilt;

    const clampedX = Math.max(-maxPanX, Math.min(maxPanX, desiredTargetX + driftX));
    const clampedY = Math.max(-maxPanY, Math.min(maxPanY, desiredTargetY + driftY));

    // Subtle 2.5D perspective camera offset (parallax depth for 3D motes & arcs)
    const tiltOffX = Math.max(-maxPanX * 0.45, Math.min(maxPanX * 0.45, this.pointerSmooth.x * 0.85 * this.camState.tilt));
    const tiltOffY = Math.max(-maxPanY * 0.45, Math.min(maxPanY * 0.45, -this.pointerSmooth.y * 0.55 * this.camState.tilt));

    this.camera.position.set(
      Math.max(-maxPanX, Math.min(maxPanX, clampedX + tiltOffX)),
      Math.max(-maxPanY, Math.min(maxPanY, clampedY + tiltOffY)),
      camZ
    );
    this.camera.lookAt(clampedX, clampedY, 0);
  }

  _projectRallyMarkers() {
    if (!this.rallyModeActive || !this.onProjectedMarkers || !this.camera) return;
    const w = window.innerWidth;
    const h = window.innerHeight;
    const projected = [];

    // Building marker locked to central spire/dome top
    const bVec = this.uvToWorld(UV_LANDMARKS.spireTop.u, UV_LANDMARKS.spireTop.v + 0.04, 0.35).project(this.camera);
    if (bVec.z > -1 && bVec.z < 1) {
      projected.push({
        type: 'building',
        id: 'building',
        label: '🏛️ المبنى',
        x: Math.max(48, Math.min(w - 48, (bVec.x * 0.5 + 0.5) * w)),
        y: Math.max(72, Math.min(h * 0.52, (-bVec.y * 0.5 + 0.5) * h))
      });
    }

    // Leader markers locked to their exact 3D sea positions
    this.rallyLeaderMeshes.forEach((m) => {
      const v = m.labelPos.clone().project(this.camera);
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
