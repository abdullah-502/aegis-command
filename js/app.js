/* =====================================================================
   AEGIS COMMAND OS V8 — LIVING MOTION ENGINE (js/app.js)
   GSAP 3 Kinetic Physics • Ambient Canvas • Living Stage • 3D Cards • RTL
   ===================================================================== */
'use strict';

const {
  ASSETS,
  VERIFIED_SEASONAL_POINTS,
  TROOP_EVENT_PRESETS,
  STAR_STEPS,
  DAILY_DIRECTIVES,
  GAMES_CONFIG,
  inferGenFromDistrict
} = window.AEGIS_DATA;

// ---------------------------------------------------------------------
// 1. FULL AUTO-SAVE STATE ENGINE (localStorage: aegis_v8_state, fallback v7)
// ---------------------------------------------------------------------
const STORAGE_STATE = 'aegis_v8_state';
const STORAGE_STATE_LEGACY = 'aegis_v7_state';
const STORAGE_VOTES = 'aegis_v4_votes';

function createDefaultState() {
  return {
    game: 'beacon',
    uid: '84920144',
    allianceTag: 'KSA',
    stateNum: '402',
    manualGen: null, // null => auto-inferred from stateNum
    blurIndex: 1,
    focusOpen: false,
    drawerExpanded: false,
    activeIndex: 0,

    // Tool 1: Building Tactical Stage & Rally Sync
    rallyTargetType: 'المبنى', // 'المبنى' | 'برج الدفاع' | 'الحصن'
    rallyLeaders: [
      { id: 1, name: 'صقر الخليج', march: 48, offset: 0 },
      { id: 2, name: 'ذئب الصحراء', march: 39, offset: 0 },
      { id: 3, name: 'نمر الشمال', march: 31, offset: 1 }
    ],
    rallyNextId: 4,
    selectedRallyLeaderId: 1,

    // Tool 2: Troop Training & Promotion + Event Presets
    troopMode: 'new',
    troopClass: 'shielder',
    troopTier: 'T10',
    promoteFromTier: 'T9',
    promoteToTier: 'T10',
    troopEventPreset: 'seasonal',
    eventPointsMap: {
      seasonal: { ...VERIFIED_SEASONAL_POINTS },
      kots: {},
      vs: {},
      custom: {}
    },
    batchSize: 800,
    batchHours: 7,
    batchMins: 30,
    speedDays: 14,
    speedHours: 8,
    speedMins: 0,
    buffsOpen: false,
    buffs: {
      state: { enabled: false, pct: 20, label: 'بوف منصب / الولاية' },
      alliance: { enabled: false, pct: 15, label: 'بوف التحالف' },
      eventVip: { enabled: false, pct: 10, label: 'بوف الفعالية / VIP' }
    },

    // Tool 3: Hero Wheel & G1-G4
    wheelGoalMode: 'gems_to_spins',
    heroGenFilter: 'ALL',
    wheelCurrentGems: 135000,
    wheelSpinCost: 1500,
    wheelTargetSpins: 120,
    compareServerGen: 'G2',
    compareRole: 'shielder',
    starFrom: 0,
    starTo: 4,
    starOwnedShards: 85,

    // Tool 4: Event Card Generator
    eventCard: {
      style: 'visual',
      allianceName: '[KSA] صقور المنارة',
      serverNum: '402',
      dateRange: '22 – 28 ديسمبر 2026',
      rows: GAMES_CONFIG.beacon.defaultEvents.map(e => ({ ...e }))
    }
  };
}

function loadPersistedState() {
  const defaults = createDefaultState();
  try {
    const raw = localStorage.getItem(STORAGE_STATE) || localStorage.getItem(STORAGE_STATE_LEGACY);
    if (!raw) return defaults;
    const p = JSON.parse(raw);
    return {
      ...defaults,
      ...p,
      buffs: {
        state: { ...defaults.buffs.state, ...(p.buffs?.state || {}) },
        alliance: { ...defaults.buffs.alliance, ...(p.buffs?.alliance || {}) },
        eventVip: { ...defaults.buffs.eventVip, ...(p.buffs?.eventVip || {}) }
      },
      eventPointsMap: {
        seasonal: { ...VERIFIED_SEASONAL_POINTS, ...(p.eventPointsMap?.seasonal || {}) },
        kots: { ...(p.eventPointsMap?.kots || {}) },
        vs: { ...(p.eventPointsMap?.vs || {}) },
        custom: { ...(p.eventPointsMap?.custom || {}) }
      },
      eventCard: {
        ...defaults.eventCard,
        ...(p.eventCard || {}),
        rows: Array.isArray(p.eventCard?.rows) && p.eventCard.rows.length === 7
          ? p.eventCard.rows
          : defaults.eventCard.rows
      },
      rallyLeaders: Array.isArray(p.rallyLeaders) && p.rallyLeaders.length > 0
        ? p.rallyLeaders
        : defaults.rallyLeaders
    };
  } catch {
    return defaults;
  }
}

const runtime = {
  blurModes: ['light', 'cinematic', 'deep'],
  blurLabels: { light: 'بلور: خفيف', cinematic: 'بلور: سينمائي', deep: 'بلور: عمق عالٍ' },
  soundOn: false,
  reducedMotion: window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  rallyTimerRunning: false,
  rallyElapsed: -3,
  rallyTimerRef: null,
  rallySimTween: null,
  rallySimTime: null,
  rallySimShock: 0,
  emberRafId: null,
  buildingRafId: null,
  stageRipples: [],
  wheelRotation: 0,
  wheelSpinTween: null,
  lastWheelMilestones: 0,
  numCache: {},
  indPrev: {},
  mouseTargetX: 0,
  mouseTargetY: 0,
  mouseX: 0,
  mouseY: 0,
  gearImages: [],
  votes: (() => { try { return JSON.parse(localStorage.getItem(STORAGE_VOTES) || '{}'); } catch { return {}; } })()
};

let state = loadPersistedState();

function autoSave() {
  try {
    localStorage.setItem(STORAGE_STATE, JSON.stringify(state));
    const dot = document.getElementById('autosave-dot');
    if (dot && window.gsap) {
      gsap.fromTo(dot, { scale: 1.7 }, { scale: 1, duration: 0.45, ease: 'power2.out' });
    }
  } catch {}
}

function resetAllSavedSession() {
  stopRallyLoops();
  try { localStorage.removeItem(STORAGE_STATE); } catch {}
  state = createDefaultState();
  autoSave();
  closeFocusStage();
  applyBlurMode();
  syncQuickProfileInputs();
  setGame('beacon');
  playSfx('tick');
  showToast('تمت إعادة ضبط جميع القيم والإعدادات للافتراضي.', 'info');
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

// ---------------------------------------------------------------------
// 2. WEB AUDIO TACTICAL MICRO-SFX (MUTED BY DEFAULT, ZERO EXTERNAL FILES)
// ---------------------------------------------------------------------
let audioCtx = null;
function playSfx(type = 'tick') {
  if (!runtime.soundOn) return;
  try {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    if (!audioCtx) return;
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const t = audioCtx.currentTime;

    if (type === 'tick') {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain); gain.connect(audioCtx.destination);
      osc.type = 'sine';
      osc.frequency.setValueAtTime(560, t);
      osc.frequency.exponentialRampToValueAtTime(240, t + 0.04);
      gain.gain.setValueAtTime(0.036, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.045);
      osc.start(t); osc.stop(t + 0.05);
    } else if (type === 'wheel_tick') {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain); gain.connect(audioCtx.destination);
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(920, t);
      osc.frequency.exponentialRampToValueAtTime(380, t + 0.022);
      gain.gain.setValueAtTime(0.024, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.026);
      osc.start(t); osc.stop(t + 0.03);
    } else if (type === 'chime') {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain); gain.connect(audioCtx.destination);
      osc.type = 'sine';
      osc.frequency.setValueAtTime(587, t);
      osc.frequency.setValueAtTime(880, t + 0.09);
      gain.gain.setValueAtTime(0.045, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
      osc.start(t); osc.stop(t + 0.3);
    } else if (type === 'impact') {
      // Soft tactical radar ping + gentle sub-pulse on rally impact
      const ping = audioCtx.createOscillator();
      const pingGain = audioCtx.createGain();
      ping.connect(pingGain); pingGain.connect(audioCtx.destination);
      ping.type = 'sine';
      ping.frequency.setValueAtTime(660, t);
      ping.frequency.exponentialRampToValueAtTime(440, t + 0.32);
      pingGain.gain.setValueAtTime(0.042, t);
      pingGain.gain.exponentialRampToValueAtTime(0.001, t + 0.36);
      ping.start(t); ping.stop(t + 0.38);

      const sub = audioCtx.createOscillator();
      const subGain = audioCtx.createGain();
      sub.connect(subGain); subGain.connect(audioCtx.destination);
      sub.type = 'triangle';
      sub.frequency.setValueAtTime(118, t);
      sub.frequency.exponentialRampToValueAtTime(52, t + 0.26);
      subGain.gain.setValueAtTime(0.05, t);
      subGain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
      sub.start(t); sub.stop(t + 0.3);
    }
  } catch {}
}

function toggleSound() {
  runtime.soundOn = !runtime.soundOn;
  document.getElementById('sound-svg-off').classList.toggle('hidden', runtime.soundOn);
  document.getElementById('sound-svg-on').classList.toggle('hidden', !runtime.soundOn);
  const btn = document.getElementById('sound-btn');
  if (btn) btn.setAttribute('aria-pressed', runtime.soundOn ? 'true' : 'false');
  if (runtime.soundOn) playSfx('chime');
  showToast(runtime.soundOn ? 'تم تفعيل المؤثرات الصوتية' : 'تم كتم المؤثرات الصوتية', 'info');
}

// ---------------------------------------------------------------------
// 3. LIVING AMBIENT CANVAS (DEPTH MIST + ENERGY PARTICLES + PARALLAX)
// ---------------------------------------------------------------------
const emberCanvas = document.getElementById('ember-canvas');
const emberCtx = emberCanvas.getContext('2d');
const studioWallEl = document.querySelector('.studio-wall');
let embers = [];
let mistClouds = [];

function resizeEmberCanvas() {
  emberCanvas.width = window.innerWidth;
  emberCanvas.height = window.innerHeight;
  const targetCount = window.innerWidth < 768 ? 16 : 36;
  if (embers.length > targetCount) {
    embers.length = targetCount;
  } else {
    while (embers.length < targetCount) {
      const z = 0.35 + Math.random() * 0.65;
      embers.push({
        x: Math.random() * emberCanvas.width,
        y: Math.random() * emberCanvas.height,
        z,
        r: (Math.random() * 1.6 + 0.55) * z,
        vy: -(Math.random() * 0.24 + 0.06) * z,
        vx: (Math.random() - 0.5) * 0.14 * z,
        alpha: Math.random() * 0.38 + 0.1,
        phase: Math.random() * Math.PI * 2,
        pulseSpeed: 0.0008 + Math.random() * 0.0014
      });
    }
  }
  if (mistClouds.length === 0) {
    mistClouds = [
      { bx: 0.22, by: 0.28, rad: 0.38, sx: 0.00018, sy: 0.00013, ph: 0.4, tone: 'accent', a: 0.075 },
      { bx: 0.78, by: 0.72, rad: 0.42, sx: 0.00014, sy: 0.00019, ph: 2.1, tone: 'sky', a: 0.06 },
      { bx: 0.52, by: 0.88, rad: 0.35, sx: 0.00011, sy: 0.00015, ph: 4.3, tone: 'accent', a: 0.05 }
    ];
  }
}

function startEmberLoop() {
  if (runtime.emberRafId || document.hidden) return;
  runtime.emberRafId = requestAnimationFrame(animateEmbers);
}

function stopEmberLoop() {
  if (runtime.emberRafId) {
    cancelAnimationFrame(runtime.emberRafId);
    runtime.emberRafId = null;
  }
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    stopEmberLoop();
    stopBuildingStageLoop();
  } else {
    startEmberLoop();
    if (state.focusOpen && getActiveModules()[state.activeIndex]?.id === 'rally_sync') {
      startBuildingStageLoop();
    }
  }
});

window.addEventListener('pointermove', e => {
  if (e.pointerType !== 'mouse' || runtime.reducedMotion) return;
  runtime.mouseTargetX = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
  runtime.mouseTargetY = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
}, { passive: true });

function animateEmbers(now = 0) {
  if (document.hidden) { runtime.emberRafId = null; return; }
  const W = emberCanvas.width, H = emberCanvas.height;
  emberCtx.clearRect(0, 0, W, H);

  // Smooth Parallax Lerp
  runtime.mouseX += (runtime.mouseTargetX - runtime.mouseX) * 0.045;
  runtime.mouseY += (runtime.mouseTargetY - runtime.mouseY) * 0.045;

  if (studioWallEl && !runtime.reducedMotion) {
    studioWallEl.style.transform = `translate3d(${(-runtime.mouseX * 14).toFixed(2)}px, ${(-runtime.mouseY * 10).toFixed(2)}px, 0)`;
  }

  const [r, g, b] = GAMES_CONFIG[state.game].rgb;

  // Depth Mist Clouds (slow atmospheric drift)
  const minDim = Math.max(W, H);
  for (const c of mistClouds) {
    const cx = W * c.bx + Math.sin(now * c.sx + c.ph) * (W * 0.06) - runtime.mouseX * 18;
    const cy = H * c.by + Math.cos(now * c.sy + c.ph) * (H * 0.05) - runtime.mouseY * 14;
    const radius = minDim * c.rad;
    const grad = emberCtx.createRadialGradient(cx, cy, 0, cx, cy, radius);
    const col = c.tone === 'sky' ? `56,189,248` : `${r},${g},${b}`;
    grad.addColorStop(0, `rgba(${col},${c.a})`);
    grad.addColorStop(1, `rgba(${col},0)`);
    emberCtx.fillStyle = grad;
    emberCtx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
  }

  // Subtle Energy Particles with Depth Parallax
  for (const p of embers) {
    if (!runtime.reducedMotion) {
      p.y += p.vy;
      p.x += p.vx + Math.sin(now * 0.0005 + p.phase) * 0.07;
    }
    if (p.y < -12) { p.y = H + 12; p.x = Math.random() * W; }
    if (p.x < -12) p.x = W + 12;
    if (p.x > W + 12) p.x = -12;

    const px = p.x - runtime.mouseX * 26 * p.z;
    const py = p.y - runtime.mouseY * 18 * p.z;
    const twinkle = 0.65 + 0.35 * Math.sin(now * p.pulseSpeed + p.phase);
    const a = p.alpha * twinkle;

    emberCtx.beginPath();
    emberCtx.arc(px, py, p.r, 0, Math.PI * 2);
    emberCtx.fillStyle = `rgba(${r},${g},${b},${a.toFixed(3)})`;
    emberCtx.fill();

    if (p.z > 0.78) {
      emberCtx.beginPath();
      emberCtx.arc(px, py, p.r * 2.8, 0, Math.PI * 2);
      emberCtx.fillStyle = `rgba(${r},${g},${b},${(a * 0.22).toFixed(3)})`;
      emberCtx.fill();
    }
  }
  if (!runtime.reducedMotion && !document.hidden) {
    runtime.emberRafId = requestAnimationFrame(animateEmbers);
  } else {
    runtime.emberRafId = null;
  }
}

// ---------------------------------------------------------------------
// 3B. KINETIC UI ENGINE (GSAP SLIDING TABS + ROLLING NUMBERS + 3D TILT)
// ---------------------------------------------------------------------
function updateSlidingIndicator(barId, indId, activeSelector, instant = false) {
  const bar = document.getElementById(barId);
  const ind = document.getElementById(indId);
  if (!bar || !ind) return;
  const activeEl = bar.querySelector(activeSelector);
  if (!activeEl) { ind.style.opacity = '0'; return; }
  const left = activeEl.offsetLeft;
  const width = activeEl.offsetWidth;
  if (!width) return;

  if (instant && (!runtime.indPrev[indId] || !window.gsap || runtime.reducedMotion)) {
    ind.style.opacity = '1';
    ind.style.transform = `translate3d(${left}px, 0, 0)`;
    ind.style.width = `${width}px`;
  } else if (!window.gsap || runtime.reducedMotion) {
    ind.style.opacity = '1';
    ind.style.transform = `translate3d(${left}px, 0, 0)`;
    ind.style.width = `${width}px`;
  } else {
    const prev = runtime.indPrev[indId];
    if (prev && (prev.left !== left || prev.width !== width)) {
      gsap.fromTo(ind,
        { x: prev.left, width: prev.width, opacity: 1 },
        { x: left, width, opacity: 1, duration: 0.42, ease: 'power3.out', overwrite: 'auto' }
      );
    } else {
      gsap.to(ind, { x: left, width, opacity: 1, duration: 0.42, ease: 'power3.out', overwrite: 'auto' });
    }
  }
  runtime.indPrev[indId] = { left, width };
}

function animateNumberRoll(el, targetVal, opts = {}) {
  if (!el) return;
  const { cacheKey, prefix = '', suffix = '', format = true } = opts;
  const target = Number(targetVal);
  if (!Number.isFinite(target)) {
    el.textContent = `${prefix}${targetVal}${suffix}`;
    return;
  }
  const prev = cacheKey && runtime.numCache[cacheKey] !== undefined ? runtime.numCache[cacheKey] : target;
  if (cacheKey) runtime.numCache[cacheKey] = target;

  const renderVal = v => {
    const rounded = Math.round(v);
    const txt = format ? rounded.toLocaleString('en-US') : String(rounded);
    el.textContent = `${prefix}${txt}${suffix}`;
  };

  if (!window.gsap || runtime.reducedMotion || prev === target) {
    renderVal(target);
    return;
  }
  const obj = { v: prev };
  gsap.killTweensOf(el);
  gsap.to(obj, {
    v: target,
    duration: 0.55,
    ease: 'power2.out',
    onUpdate: () => renderVal(obj.v)
  });
  gsap.fromTo(el, { scale: 1.07 }, { scale: 1, duration: 0.38, ease: 'back.out(2)' });
}

function bindUnitCard3DTilt() {
  if (runtime.reducedMotion) return;
  document.querySelectorAll('.unit-card').forEach(card => {
    if (card.dataset.tiltBound === '1') return;
    card.dataset.tiltBound = '1';
    card.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse') return;
      const rect = card.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width;
      const y = (e.clientY - rect.top) / rect.height;
      card.style.setProperty('--mx', `${(x * 100).toFixed(1)}%`);
      card.style.setProperty('--my', `${(y * 100).toFixed(1)}%`);
      card.classList.add('is-tilting');
      const rotY = (x - 0.5) * 14;
      const rotX = (0.5 - y) * 12;
      if (window.gsap) {
        gsap.to(card, { rotateX: rotX, rotateY: rotY, y: -3, transformPerspective: 720, duration: 0.25, ease: 'power2.out', overwrite: 'auto' });
      }
    });
    card.addEventListener('pointerleave', () => {
      card.classList.remove('is-tilting');
      if (window.gsap) {
        gsap.to(card, { rotateX: 0, rotateY: 0, y: 0, duration: 0.55, ease: 'elastic.out(1, 0.55)', overwrite: 'auto' });
      }
    });
  });
}

window.addEventListener('resize', () => {
  resizeEmberCanvas();
  updateSlidingIndicator('game-switcher-bar', 'game-switcher-indicator', `[data-game-pill="${state.game}"]`, true);
  if (state.focusOpen) updateRailPositions();
});

// ---------------------------------------------------------------------
// 4. QUICK PROFILE (UID + DISTRICT -> AUTO GEN) & DAILY DIRECTIVE CARD
// ---------------------------------------------------------------------
function getEffectiveGen() {
  return state.manualGen || inferGenFromDistrict(state.stateNum);
}

function syncQuickProfileInputs() {
  const uidEl = document.getElementById('quick-uid');
  const distEl = document.getElementById('quick-district');
  const allEl = document.getElementById('quick-alliance');
  if (uidEl) uidEl.value = state.uid;
  if (distEl) distEl.value = state.stateNum;
  if (allEl) allEl.value = state.allianceTag;
  renderDailyDirective();
}

function onQuickProfileChange(field, val) {
  state[field] = val.trim();
  if (field === 'stateNum') {
    state.eventCard.serverNum = state.stateNum || '402';
    state.manualGen = null; // re-infer automatically when district changes
    state.compareServerGen = getEffectiveGen();
  }
  autoSave();
  renderDailyDirective();
}

function setManualGen(gen) {
  state.manualGen = gen;
  state.compareServerGen = gen;
  autoSave();
  playSfx('tick');
  renderDailyDirective();
}

function renderDailyDirective() {
  const gen = getEffectiveGen();
  const dir = DAILY_DIRECTIVES[gen] || DAILY_DIRECTIVES.G2;
  const pillsBox = document.getElementById('gen-override-pills');
  const gridBox = document.getElementById('daily-directive-grid');

  if (pillsBox) {
    pillsBox.innerHTML = ['G1', 'G2', 'G3', 'G4'].map(g => `
      <button onclick="setManualGen('${g}')" class="px-2 py-1 rounded-lg mono-num text-[11px] font-bold transition-all ${gen === g ? 'bg-accent text-[#050608]' : 'bg-white/[0.04] text-slate-400 hover:text-white'}">${g}</button>
    `).join('');
  }

  if (gridBox) {
    gridBox.innerHTML = `
      <div class="p-3 rounded-2xl bg-rose-500/[0.07] border border-rose-500/25">
        <span class="text-[11px] font-bold text-rose-300 block">احفظ ⛔</span>
        <p class="text-[11px] text-slate-200 mt-1 leading-relaxed">${dir.save}</p>
      </div>
      <div class="p-3 rounded-2xl bg-emerald-500/[0.07] border border-emerald-500/25">
        <span class="text-[11px] font-bold text-emerald-300 block">افعل اليوم ✅</span>
        <p class="text-[11px] text-slate-200 mt-1 leading-relaxed">${dir.doToday}</p>
      </div>
      <div class="p-3 rounded-2xl bg-accent-soft border border-accent/30">
        <span class="text-[11px] font-bold text-accent block">درّب 🔥</span>
        <p class="text-[11px] text-slate-200 mt-1 leading-relaxed">${dir.train}</p>
      </div>
    `;
  }
}

// ---------------------------------------------------------------------
// 5. IMAGE GEAR & HEROES SCANNER (1-3 IMAGES + GSAP RADAR SWEEP)
// ---------------------------------------------------------------------
function handleGearDragOver(e) {
  e.preventDefault();
  document.getElementById('gear-dropzone')?.classList.add('border-accent');
}
function handleGearDragLeave() {
  document.getElementById('gear-dropzone')?.classList.remove('border-accent');
}
function handleGearDrop(e) {
  e.preventDefault();
  handleGearDragLeave();
  if (e.dataTransfer?.files?.length) handleGearFiles(e.dataTransfer.files);
}

function handleGearFiles(fileList) {
  const files = Array.from(fileList || []).filter(f => f.type.startsWith('image/')).slice(0, 3);
  if (!files.length) return;
  runtime.gearImages = [];
  let loaded = 0;
  files.forEach(file => {
    const reader = new FileReader();
    reader.onload = ev => {
      runtime.gearImages.push({ name: file.name, url: ev.target.result });
      loaded++;
      if (loaded === files.length) renderGearThumbs(true);
    };
    reader.readAsDataURL(file);
  });
}

function renderGearThumbs(autoPulse = false) {
  const box = document.getElementById('gear-thumbs');
  const badge = document.getElementById('gear-scan-badge');
  if (!box) return;
  if (!runtime.gearImages.length) {
    box.classList.add('hidden');
    box.classList.remove('grid');
    if (badge) badge.textContent = '1–3 صور';
    return;
  }
  box.classList.remove('hidden');
  box.classList.add('grid');
  box.innerHTML = runtime.gearImages.map(img => `
    <div class="gear-thumb-frame">
      <img src="${img.url}" alt="${escapeHtml(img.name)}" class="w-full h-full object-cover" />
      <div class="gear-thumb-sweep"></div>
    </div>
  `).join('');
  if (badge) badge.textContent = `${runtime.gearImages.length} / 3 جاهزة`;

  if (window.gsap) {
    gsap.fromTo('#gear-thumbs .gear-thumb-frame',
      { opacity: 0, scale: 0.86, y: 8 },
      { opacity: 1, scale: 1, y: 0, duration: 0.42, stagger: 0.08, ease: 'back.out(1.6)' }
    );
  }
  if (autoPulse) {
    playSfx('tick');
    triggerGearScanWaves(true);
  }
}

function triggerGearScanWaves(quick = false) {
  const waves = document.querySelectorAll('#gear-scan-waves .scanner-wave');
  const thumbSweeps = document.querySelectorAll('#gear-thumbs .gear-thumb-sweep');
  if (window.gsap && !runtime.reducedMotion) {
    waves.forEach((w, i) => {
      gsap.killTweensOf(w);
      gsap.fromTo(w,
        { scale: 0.35, opacity: 0.85 },
        { scale: quick ? 4.5 : 6.2, opacity: 0, duration: quick ? 0.85 : 1.15, delay: i * 0.22, repeat: quick ? 0 : 1, ease: 'power2.out' }
      );
    });
    if (thumbSweeps.length) {
      gsap.fromTo(thumbSweeps,
        { top: '0%', opacity: 0.95 },
        { top: '100%', opacity: 0, duration: 0.55, stagger: 0.1, repeat: quick ? 0 : 2, yoyo: true, ease: 'sine.inOut' }
      );
    }
  }
}

function clearGearUploads() {
  runtime.gearImages = [];
  const inp = document.getElementById('gear-file-input');
  if (inp) inp.value = '';
  renderGearThumbs(false);
  const res = document.getElementById('gear-scan-result');
  if (res) res.classList.add('hidden');
  const tel = document.getElementById('gear-scan-telemetry');
  if (tel) tel.classList.add('hidden');
  playSfx('tick');
}

function runGearRadarScan() {
  const gen = getEffectiveGen();
  const scanLine = document.getElementById('gear-scan-line');
  const resBox = document.getElementById('gear-scan-result');
  const tel = document.getElementById('gear-scan-telemetry');
  const btn = document.getElementById('gear-scan-btn');
  if (btn) btn.textContent = 'جاري المسح الليزري الذكي...';
  if (tel) {
    tel.classList.remove('hidden');
    tel.textContent = 'SCANNING_OPTICS :: تحليل العتاد ومطابقة جيل المقاطعة...';
  }
  playSfx('tick');
  triggerGearScanWaves(false);

  const finishScan = () => {
    if (btn) btn.textContent = 'تشغيل المسح التقني الذكي';
    if (tel) tel.textContent = `LOCKED :: ${runtime.gearImages.length || 0} صور • GEN_${gen} • READY`;
    if (resBox) {
      resBox.classList.remove('hidden');
      const countTxt = runtime.gearImages.length
        ? `تم فحص ${runtime.gearImages.length} صورة مرجعية لجيل مقاطعتك (${gen}):`
        : `توصيات مرجعية سريعة لجيل مقاطعتك (${gen}) — ارفع صور العتاد لتخصيص أدق:`;
      resBox.innerHTML = `
        <p class="font-bold text-sky-300">${countTxt}</p>
        <p>• أولوية العتاد: ارفع قطع بطل المدرّعين (Shielder) ثم الرماة (Ranger) أولاً ولا تشتّت الجوهر على الصف الثاني.</p>
        <p>• توصية الأبطال (${gen}): ركّز شظاياك الذهبية على أبطال ${gen} الأساسيين وأغلق عتبات العجلة المضمونة فقط.</p>
        <p class="text-[10px] text-slate-400">ملاحظة: التحليل العميق المباشر للصور جاهز للربط بالخادم الخلفي في المرحلة القادمة.</p>
      `;
      if (window.gsap) gsap.fromTo(resBox, { opacity: 0, y: 10, scale: 0.98 }, { opacity: 1, y: 0, scale: 1, duration: 0.45, ease: 'back.out(1.4)' });
    }
    playSfx('chime');
  };

  if (scanLine && window.gsap) {
    gsap.killTweensOf(scanLine);
    gsap.fromTo(scanLine,
      { top: '0%', opacity: 1 },
      { top: '100%', opacity: 0.95, duration: 0.55, repeat: 2, yoyo: true, ease: 'sine.inOut', onComplete: () => { gsap.set(scanLine, { opacity: 0 }); finishScan(); } }
    );
  } else {
    setTimeout(finishScan, 650);
  }
}

// ---------------------------------------------------------------------
// 6. VOTING SYSTEM
// ---------------------------------------------------------------------
function hasVoted(type, id) { return !!runtime.votes[`${type}:${id}`]; }
function getVoteCount(type, id, base) { return base + (hasVoted(type, id) ? 1 : 0); }

function toggleVote(type, id, label) {
  const key = `${type}:${id}`;
  if (runtime.votes[key]) {
    delete runtime.votes[key];
    playSfx('tick');
    showToast(`تم إلغاء صوتك لـ "${label}".`, 'info');
  } else {
    runtime.votes[key] = { type, id, label };
    playSfx('chime');
    showToast(`تم تسجيل صوتك لـ "${label}" ★`, 'success');
  }
  try { localStorage.setItem(STORAGE_VOTES, JSON.stringify(runtime.votes)); } catch {}
  updateVotesBadge();
  renderCurrentGameStage();
  if (state.focusOpen) renderInspector();
}

function updateVotesBadge() {
  const el = document.getElementById('votes-pill-text');
  if (el) el.textContent = String(Object.keys(runtime.votes).length);
}

function copyVotesSummary() {
  const entries = Object.values(runtime.votes);
  if (!entries.length) return showToast('لم تصوّت لأي منظومة أو لعبة بعد.', 'info');
  const lines = [
    '🗳️ ملخص تصويتي في AEGIS COMMAND OS V8:',
    `المعرّف: #${state.uid} | المقاطعة: #${state.stateNum} | التحالف: [${state.allianceTag}]`,
    ...entries.map(v => `• ${v.label}`),
    '— صُمم عبر AEGIS COMMAND'
  ];
  copyTextSafe(lines.join('\n'), 'تم نسخ ملخص التصويت لإرساله للمطور!');
}

// ---------------------------------------------------------------------
// 7. GALLERY, CARTRIDGE SWITCHING & SPATIAL RAIL
// ---------------------------------------------------------------------
function getActiveModules() { return GAMES_CONFIG[state.game].modules || []; }

function renderCurrentGameStage() {
  const game = GAMES_CONFIG[state.game];
  const liveView = document.getElementById('live-cartridge-view');
  const soonView = document.getElementById('cartridge-coming-soon-view');

  if (game.status === 'live') {
    liveView.classList.remove('hidden');
    soonView.classList.add('hidden');
    document.getElementById('active-game-title').textContent = `${game.name} (${game.enName})`;
    renderGalleryAndRail();
  } else {
    liveView.classList.add('hidden');
    soonView.classList.remove('hidden');
    renderComingSoonCartridge(game);
  }
}

function renderGalleryAndRail() {
  const modules = getActiveModules();
  const liveGrid = document.getElementById('gallery-grid-live');
  const soonGrid = document.getElementById('gallery-grid-soon');
  const track = document.getElementById('rail-track');

  liveGrid.innerHTML = modules.map((art, i) => {
    if (art.status !== 'live') return '';
    return `
      <article onclick="openFocusStage(${i})" class="ledge-card p-4 flex flex-col justify-between gap-3 group">
        <div class="flex items-center justify-between text-[10px]">
          <span class="mono-num text-slate-400">${art.num}</span>
          <span class="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-bold">مفعّلة 100%</span>
        </div>
        <div class="overflow-hidden rounded-xl">
          <img src="${art.thumb}" alt="${escapeHtml(art.title)}" class="ledge-thumb" />
        </div>
        <div>
          <h3 class="font-display text-base font-bold text-white group-hover:text-accent transition-colors">${art.title}</h3>
          <p class="text-[11px] text-slate-400 mt-1 leading-relaxed line-clamp-2">${art.subtitle}</p>
        </div>
      </article>
    `;
  }).join('');

  soonGrid.innerHTML = modules.map((art, i) => {
    if (art.status === 'live') return '';
    const voted = hasVoted('module', art.id);
    const count = getVoteCount('module', art.id, art.baseVotes);
    return `
      <article onclick="openFocusStage(${i})" class="ledge-card p-4 flex flex-col justify-between gap-3">
        <div class="flex items-center justify-between text-[10px]">
          <span class="mono-num text-slate-500">${art.num}</span>
          <span class="px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30 font-bold">قريباً — صوّت أولاً</span>
        </div>
        <div>
          <h3 class="font-display text-sm font-bold text-white">${art.title}</h3>
          <p class="text-[11px] text-slate-400 mt-1 leading-relaxed">${art.subtitle}</p>
        </div>
        <div class="pt-2.5 border-t border-white/[0.07] flex items-center justify-between">
          <span class="mono-num text-[11px] text-slate-400">الأصوات: <strong class="text-white">${count}</strong></span>
          <button onclick="event.stopPropagation(); toggleVote('module', '${art.id}', '${art.title}')" class="px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all ${voted ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40' : 'bg-accent-soft text-accent border border-accent/40 hover:bg-accent hover:text-[#050608]'}">
            ${voted ? 'تم التصويت ✓' : 'صوّت ★'}
          </button>
        </div>
      </article>
    `;
  }).join('');

  track.innerHTML = modules.map((art, i) => `
    <div id="rail-item-${i}" onclick="goToArtifact(${i})" class="rail-item">
      ${art.thumb
        ? `<img src="${art.thumb}" alt="${escapeHtml(art.title)}" class="w-56 h-56 object-cover rounded-3xl border border-accent/40 shadow-[0_24px_60px_-15px_rgba(var(--accent-rgb),0.45)] mb-5" />`
        : `<div class="w-48 h-48 rounded-3xl bg-white/[0.03] border border-white/10 flex items-center justify-center mono-num text-3xl text-accent mb-5">${art.num.split('/')[0]}</div>`
      }
      <div class="text-center">
        <span class="mono-num text-[11px] text-accent">${art.num}</span>
        <h3 class="font-display text-lg font-bold text-white mt-0.5">${art.title}</h3>
      </div>
    </div>
  `).join('');

  if (window.gsap) {
    gsap.fromTo('#gallery-grid-live .ledge-card', { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 0.55, stagger: 0.07, ease: 'power3.out' });
  }
}

function renderComingSoonCartridge(game) {
  const voted = hasVoted('game', game.id);
  const count = getVoteCount('game', game.id, game.baseVotes);
  document.getElementById('cartridge-coming-soon-view').innerHTML = `
    <div class="max-w-2xl mx-auto glass-panel rounded-3xl p-7 sm:p-10 text-center space-y-5">
      <span class="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-accent-soft border border-accent/40 text-accent text-xs font-bold">
        خرطوشة اللعبة قيد الإعداد — صوّت لفتحها أولاً
      </span>
      <h2 class="font-display text-3xl font-extrabold text-white">${game.name}</h2>
      <p class="mono-num text-xs text-slate-400">${game.enName}</p>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-right text-xs text-slate-300">
        ${game.plannedTools.map(t => `<div class="p-3 rounded-xl bg-black/35 border border-white/[0.07]">◆ ${t}</div>`).join('')}
      </div>
      <div class="p-4 rounded-2xl bg-black/45 border border-accent/35 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div class="text-right">
          <span class="text-xs text-slate-400 block">أصوات القادة لفتح الخرطوشة</span>
          <strong class="mono-num text-2xl text-accent">${count} صوت</strong>
        </div>
        <button onclick="toggleVote('game', '${game.id}', '${game.name}')" class="px-5 py-3 rounded-xl text-xs font-bold ${voted ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40' : 'btn-molten'}">
          ${voted ? 'تم تسجيل صوتك ✓' : `صوّت لفتح ${game.name} ★`}
        </button>
      </div>
      <button onclick="setGame('beacon')" class="px-6 py-3 rounded-2xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-xs font-bold text-white transition-all">
        → العودة السريعة إلى منارة النجاة (مفعّلة 100%)
      </button>
    </div>
  `;
}

// ---------------------------------------------------------------------
// 8. FOCUS STAGE & INSPECTOR DRAWER
// ---------------------------------------------------------------------
function openFocusStage(index, silent = false) {
  const modules = getActiveModules();
  if (!modules.length) return;
  stopRallyLoops();
  state.activeIndex = Math.max(0, Math.min(index, modules.length - 1));
  state.focusOpen = true;
  autoSave();
  document.body.classList.add('focus-mode');
  document.body.classList.toggle('drawer-expanded', !!state.drawerExpanded);
  document.getElementById('focus-stage').setAttribute('aria-hidden', 'false');
  if (!silent) playSfx('tick');
  updateRailPositions();
  renderInspector();
}

function closeFocusStage() {
  if (!state.focusOpen) return;
  stopRallyLoops();
  state.focusOpen = false;
  state.drawerExpanded = false;
  autoSave();
  document.body.classList.remove('focus-mode', 'drawer-expanded');
  document.getElementById('focus-stage').setAttribute('aria-hidden', 'true');
  playSfx('tick');
}

function toggleDrawerExpand() {
  state.drawerExpanded = !state.drawerExpanded;
  autoSave();
  document.body.classList.toggle('drawer-expanded', state.drawerExpanded);
  const btn = document.getElementById('drawer-expand-btn');
  if (btn) btn.textContent = state.drawerExpanded ? 'تصغير ⤡' : 'توسيع ⤢';
  playSfx('tick');
}

function goToArtifact(index) {
  if (index === state.activeIndex) return;
  stopRallyLoops();
  state.activeIndex = index;
  autoSave();
  playSfx('tick');
  updateRailPositions();
  renderInspector();
}

function stepArtifact(delta) {
  const len = getActiveModules().length;
  if (!len) return;
  goToArtifact((state.activeIndex + delta + len) % len);
}

function updateRailPositions() {
  const modules = getActiveModules();
  const isDesktop = window.innerWidth >= 1024;
  const spacing = isDesktop ? 340 : 240;
  modules.forEach((_, i) => {
    const el = document.getElementById(`rail-item-${i}`);
    if (!el) return;
    const diff = i - state.activeIndex;
    el.classList.remove('is-active', 'is-adjacent', 'is-hidden');
    if (diff === 0) {
      el.classList.add('is-active');
      el.style.transform = `translate3d(0px, 0px, 0) scale(${isDesktop ? 1.06 : 0.85})`;
    } else if (Math.abs(diff) === 1) {
      el.classList.add('is-adjacent');
      el.style.transform = `translate3d(${diff * -spacing}px, 14px, 0) scale(0.75)`;
    } else {
      el.classList.add('is-hidden');
      el.style.transform = `translate3d(${diff * -spacing * 1.3}px, 24px, 0) scale(0.6)`;
    }
  });
}

window.addEventListener('keydown', e => {
  if (['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
  if (e.key === 'Escape') { closeFocusStage(); closeModal('pricing-modal'); }
  if (state.focusOpen && e.key === 'ArrowLeft') stepArtifact(1);
  if (state.focusOpen && e.key === 'ArrowRight') stepArtifact(-1);
});

function renderInspector() {
  const art = getActiveModules()[state.activeIndex];
  if (!art) return;
  stopRallyLoops();

  document.getElementById('inspector-counter').textContent = art.num;
  document.getElementById('inspector-en-tag').textContent = art.en;

  const body = document.getElementById('inspector-body');
  if (body) body.scrollTop = 0;
  const head = `
    <div>
      <div class="flex items-center justify-between gap-2">
        <h2 class="font-display text-xl font-extrabold text-white">${art.title}</h2>
        <span class="text-[10px] font-bold px-2.5 py-1 rounded-full shrink-0 ${art.status === 'live' ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30' : 'bg-amber-500/15 text-amber-300 border border-amber-500/30'}">
          ${art.status === 'live' ? 'مفعّلة 100%' : 'قريباً — صوّت أولاً'}
        </span>
      </div>
      <p class="text-xs text-slate-400 mt-1">${art.subtitle}</p>
    </div>
  `;

  if (art.id === 'rally_sync') {
    body.innerHTML = head + renderRallySyncTool();
    updateRallyResultsDOM();
    updateSlidingIndicator('rally-target-bar', 'rally-target-indicator', '[data-rally-active="1"]', true);
    startBuildingStageLoop();
  } else if (art.id === 'troop_calc') {
    body.innerHTML = head + renderTroopCalcTool();
    updateSlidingIndicator('troop-mode-bar', 'troop-mode-indicator', '[data-troop-mode-active="1"]', true);
    bindUnitCard3DTilt();
    updateTroopCalcDOM();
  } else if (art.id === 'hero_wheel') {
    body.innerHTML = head + renderHeroWheelTool();
    updateHeroWheelViewDOM(false);
  } else if (art.id === 'event_card') {
    body.innerHTML = head + renderEventCardTool();
    updateSlidingIndicator('event-style-bar', 'event-style-indicator', '[data-event-style-active="1"]', true);
    drawEventCardCanvas();
  } else {
    body.innerHTML = head + renderComingSoonModule(art);
  }

  if (window.gsap) {
    gsap.fromTo(body.children, { opacity: 0, y: 12, scale: 0.985 }, { opacity: 1, y: 0, scale: 1, duration: 0.42, stagger: 0.045, ease: 'back.out(1.25)' });
  }
}

// =====================================================================
// TOOL 1: BUILDING TACTICAL STAGE (building-stage.png) + GSAP SIMULATION
// =====================================================================
function computeRallySchedule() {
  const valid = state.rallyLeaders.map(l => ({
    ...l,
    march: Math.max(1, Number(l.march) || 1),
    offset: Math.max(0, Number(l.offset) || 0)
  }));
  const impactBase = Math.max(...valid.map(l => l.march - l.offset));
  const rows = valid.map(l => {
    const launchAt = impactBase + l.offset - l.march;
    const impactAt = launchAt + l.march;
    return { ...l, launchAt, impactAt };
  });
  rows.sort((a, b) => a.launchAt - b.launchAt || a.offset - b.offset);
  return { impactBase, maxImpact: Math.max(...rows.map(r => r.impactAt)), rows };
}

function renderRallySyncTool() {
  const targets = ['المبنى', 'برج الدفاع', 'الحصن'];
  return `
    <div class="space-y-4">
      <!-- Target Type Quick Selector (GSAP Sliding Indicator) -->
      <div id="rally-target-bar" class="sliding-tab-bar grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-white/[0.04] border border-white/[0.08]">
        <div id="rally-target-indicator" class="sliding-tab-indicator rounded-xl"></div>
        ${targets.map(t => `
          <button onclick="setRallyTargetType('${t}')" data-rally-active="${state.rallyTargetType === t ? '1' : '0'}" class="relative z-10 py-2 rounded-xl text-xs font-bold transition-colors ${state.rallyTargetType === t ? 'text-[#050608]' : 'text-slate-300 hover:text-white'}">${t}</button>
        `).join('')}
      </div>

      <!-- Real Studio Image Stage (Blurred Perimeter + Clear Center + Living Sea Mist + Radar/Dome) -->
      <div class="building-stage-wrap shadow-[0_18px_50px_-14px_rgba(56,189,248,0.35)]">
        <div class="relative w-full aspect-[16/10] overflow-hidden">
          <img src="${ASSETS.building}" alt="مسرح المبنى التكتيكي" class="building-bg-blurred" />
          <img src="${ASSETS.building}" alt="المبنى" class="building-bg-clear" />
          <div class="building-sea-mist" aria-hidden="true"></div>
          <canvas id="building-overlay-canvas" width="680" height="425" class="relative z-10 w-full h-full block cursor-pointer" onclick="handleBuildingStageClick(event)"></canvas>
        </div>
        <div class="px-3.5 py-2.5 bg-[#050912]/90 border-t border-white/[0.08] flex flex-wrap items-center justify-between gap-2">
          <button onclick="toggleRallySimulation()" id="rally-sim-btn" class="btn-molten px-4 py-2 rounded-xl text-xs flex items-center gap-1.5">
            <span>⚡</span><span>محاكاة الإطلاق والاصطدام</span>
          </button>
          <div class="flex items-center gap-1.5">
            <button onclick="toggleRallyTimer()" id="rally-timer-btn" class="px-3 py-2 rounded-xl bg-white/[0.07] hover:bg-white/[0.14] border border-white/15 text-xs font-bold text-white">
              ${runtime.rallyTimerRunning ? 'إيقاف العدّ ⏹' : 'العدّ الحي ▶'}
            </button>
            <button onclick="resetRallyTimer()" class="px-2.5 py-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.1] border border-white/10 text-xs text-slate-300">إعادة</button>
          </div>
        </div>
      </div>

      <!-- Support Heroes Alert Strip -->
      <div class="p-3 rounded-2xl bg-sky-500/[0.08] border border-sky-400/30 text-[11px] leading-relaxed">
        <strong class="text-sky-300 block mb-0.5">🛡️ تنبيه أبطال الدعم التكتيكي</strong>
        <p class="text-slate-200">
          أعلى <strong class="text-white">4 قادة دعم فقط</strong> تُحسب مهارتهم الأولى في الحشد؛ استخدم أبطال المهارة <strong class="text-emerald-300">المضمونة 100%</strong> (مثل <strong class="text-white">إرنست</strong> و<strong class="text-white">نوح</strong>).
          <span class="text-amber-300 font-semibold">تحذير:</span> تجنّب وضع أبطال مهارات الاحتمال (<span class="mono-num">%</span>) في الخانة الأولى للدعم!
        </p>
      </div>

      <!-- Clock & Leaders Header -->
      <div class="flex items-center justify-between gap-2">
        <span id="rally-clock-display" class="mono-num text-xs font-bold text-slate-300">جاهز</span>
        <button onclick="addRallyLeader()" class="px-3 py-1.5 rounded-xl bg-accent-soft hover:bg-accent/25 border border-accent/40 text-accent text-xs font-bold">+ إضافة قائد</button>
      </div>

      <!-- Leader Cards -->
      <div class="space-y-2.5">
        ${state.rallyLeaders.map(l => {
          const isSel = state.selectedRallyLeaderId === l.id;
          return `
            <div id="rally-card-${l.id}" onclick="selectRallyLeader(${l.id})" class="p-3 rounded-2xl border transition-all cursor-pointer space-y-2 ${isSel ? 'bg-sky-500/[0.09] border-sky-400/70' : 'bg-white/[0.03] border-white/[0.08] hover:border-white/20'}">
              <div class="flex items-center justify-between">
                <span class="text-[10px] font-bold ${isSel ? 'text-sky-300' : 'text-slate-500'}">${isSel ? `● جاري التعديل — المسار نحو ${state.rallyTargetType}` : 'اضغط لإضاءة المسار'}</span>
                <button onclick="event.stopPropagation(); removeRallyLeader(${l.id})" ${state.rallyLeaders.length <= 1 ? 'disabled' : ''} class="w-6 h-6 rounded-lg bg-rose-500/10 hover:bg-rose-500/25 border border-rose-500/30 text-rose-300 text-[11px] disabled:opacity-30">✕</button>
              </div>
              <div class="grid grid-cols-12 gap-2 items-end">
                <div class="col-span-5">
                  <label class="text-[10px] text-slate-400 block mb-1">اسم القائد</label>
                  <input type="text" value="${escapeHtml(l.name)}" onfocus="selectRallyLeader(${l.id})" oninput="updateRallyField(${l.id}, 'name', this.value)" class="aegis-input w-full rounded-lg px-2.5 py-1.5 text-xs" />
                </div>
                <div class="col-span-4">
                  <label class="text-[10px] text-slate-400 block mb-1">المسير (ث)</label>
                  <div class="flex items-center gap-1">
                    <button onclick="event.stopPropagation(); stepRallyField(${l.id}, 'march', -1)" class="stepper-btn text-xs">-</button>
                    <input id="rally-march-${l.id}" type="number" min="1" value="${l.march}" onfocus="selectRallyLeader(${l.id})" oninput="updateRallyField(${l.id}, 'march', this.value)" class="aegis-input w-full rounded-lg px-1 py-1 text-xs mono-num text-center" />
                    <button onclick="event.stopPropagation(); stepRallyField(${l.id}, 'march', 1)" class="stepper-btn text-xs">+</button>
                  </div>
                </div>
                <div class="col-span-3">
                  <label class="text-[10px] text-slate-400 block mb-1">فارق (+ث)</label>
                  <div class="flex items-center gap-1">
                    <button onclick="event.stopPropagation(); stepRallyField(${l.id}, 'offset', -1)" class="stepper-btn text-xs">-</button>
                    <input id="rally-offset-${l.id}" type="number" min="0" value="${l.offset}" onfocus="selectRallyLeader(${l.id})" oninput="updateRallyField(${l.id}, 'offset', this.value)" class="aegis-input w-full rounded-lg px-1 py-1 text-xs mono-num text-center" />
                    <button onclick="event.stopPropagation(); stepRallyField(${l.id}, 'offset', 1)" class="stepper-btn text-xs">+</button>
                  </div>
                </div>
              </div>
              <div class="flex flex-wrap items-center gap-1.5">
                ${[25, 35, 45, 60].map(sec => `<button onclick="event.stopPropagation(); setRallyQuickMarch(${l.id}, ${sec})" class="quick-chip mono-num">${sec}ث</button>`).join('')}
              </div>
            </div>
          `;
        }).join('')}
      </div>

      <div id="rally-schedule-output" class="space-y-2"></div>

      <button onclick="copyRallyPlan()" class="btn-molten w-full py-3 rounded-2xl text-xs sm:text-sm">
        نسخ خطة الإطلاق للواتساب / ديسكورد
      </button>
    </div>
  `;
}

function setRallyTargetType(type) {
  state.rallyTargetType = type;
  autoSave();
  playSfx('tick');
  const bar = document.getElementById('rally-target-bar');
  if (bar) {
    bar.querySelectorAll('button').forEach(btn => {
      const isAct = btn.textContent.trim() === type;
      btn.setAttribute('data-rally-active', isAct ? '1' : '0');
      btn.className = `relative z-10 py-2 rounded-xl text-xs font-bold transition-colors ${isAct ? 'text-[#050608]' : 'text-slate-300 hover:text-white'}`;
    });
    updateSlidingIndicator('rally-target-bar', 'rally-target-indicator', '[data-rally-active="1"]', false);
    const cv = document.getElementById('building-overlay-canvas');
    if (cv) spawnStageRipple(cv.width / 2, cv.height / 2, '56, 189, 248', 135);
    selectRallyLeader(state.selectedRallyLeaderId, false);
  } else {
    renderInspector();
  }
}

function spawnStageRipple(x, y, rgb = '56, 189, 248', maxR = 96) {
  runtime.stageRipples.push({ x, y, rgb, maxR, born: performance.now(), dur: 900 });
  if (runtime.stageRipples.length > 10) runtime.stageRipples.shift();
}

function startBuildingStageLoop() {
  stopBuildingStageLoop();
  const cv = document.getElementById('building-overlay-canvas');
  if (!cv) return;
  if (runtime.reducedMotion) {
    drawBuildingOverlay(0, performance.now());
    return;
  }
  const tick = ts => {
    if (!document.getElementById('building-overlay-canvas')) {
      runtime.buildingRafId = null;
      return;
    }
    drawBuildingOverlay(runtime.rallySimShock || 0, ts);
    runtime.buildingRafId = requestAnimationFrame(tick);
  };
  runtime.buildingRafId = requestAnimationFrame(tick);
}

function stopBuildingStageLoop() {
  if (runtime.buildingRafId) {
    cancelAnimationFrame(runtime.buildingRafId);
    runtime.buildingRafId = null;
  }
}

function selectRallyLeader(id, emitRipple = true) {
  state.selectedRallyLeaderId = id;
  autoSave();
  state.rallyLeaders.forEach(l => {
    const card = document.getElementById(`rally-card-${l.id}`);
    if (!card) return;
    const active = l.id === id;
    card.className = `p-3 rounded-2xl border transition-all cursor-pointer space-y-2 ${active ? 'bg-sky-500/[0.09] border-sky-400/70' : 'bg-white/[0.03] border-white/[0.08] hover:border-white/20'}`;
    const sp = card.querySelector('span');
    if (sp) {
      sp.className = `text-[10px] font-bold ${active ? 'text-sky-300' : 'text-slate-500'}`;
      sp.textContent = active ? `● جاري التعديل — المسار نحو ${state.rallyTargetType}` : 'اضغط لإضاءة المسار';
    }
  });
  if (emitRipple) {
    const cv = document.getElementById('building-overlay-canvas');
    if (cv) {
      const { rows } = computeRallySchedule();
      const hit = getLeaderPositions(cv.width, cv.height, rows).find(n => n.id === id);
      if (hit) spawnStageRipple(hit.x, hit.y, '56, 189, 248', 72);
    }
  }
  if (!runtime.buildingRafId) drawBuildingOverlay();
}

function addRallyLeader() {
  const id = state.rallyNextId++;
  state.rallyLeaders.push({ id, name: `القائد ${state.rallyLeaders.length + 1}`, march: 35, offset: 0 });
  state.selectedRallyLeaderId = id;
  autoSave(); playSfx('tick'); renderInspector();
}
function removeRallyLeader(id) {
  if (state.rallyLeaders.length <= 1) return;
  state.rallyLeaders = state.rallyLeaders.filter(l => l.id !== id);
  if (state.selectedRallyLeaderId === id) state.selectedRallyLeaderId = state.rallyLeaders[0].id;
  autoSave(); playSfx('tick'); renderInspector();
}
function updateRallyField(id, field, val) {
  const l = state.rallyLeaders.find(x => x.id === id);
  if (!l) return;
  l[field] = field === 'name' ? val : Math.max(field === 'march' ? 1 : 0, parseInt(val, 10) || 0);
  autoSave(); updateRallyResultsDOM(); drawBuildingOverlay();
}
function stepRallyField(id, field, delta) {
  const l = state.rallyLeaders.find(x => x.id === id);
  if (!l) return;
  l[field] = Math.max(field === 'march' ? 1 : 0, (Number(l[field]) || 0) + delta);
  const inp = document.getElementById(`rally-${field}-${id}`);
  if (inp) inp.value = l[field];
  selectRallyLeader(id); updateRallyResultsDOM();
}
function setRallyQuickMarch(id, sec) {
  const l = state.rallyLeaders.find(x => x.id === id);
  if (!l) return;
  l.march = sec;
  const inp = document.getElementById(`rally-march-${id}`);
  if (inp) inp.value = sec;
  selectRallyLeader(id); updateRallyResultsDOM();
}

function getLeaderPositions(W, H, rows) {
  const cx = W / 2, cy = H / 2;
  const rx = W * 0.37, ry = H * 0.34;
  return rows.map((r, i) => {
    const angle = -Math.PI / 2 + (i * Math.PI * 2) / Math.max(1, rows.length);
    return { ...r, order: i + 1, x: cx + Math.cos(angle) * rx, y: cy + Math.sin(angle) * ry };
  });
}

function handleBuildingStageClick(e) {
  const cv = document.getElementById('building-overlay-canvas');
  if (!cv) return;
  const rect = cv.getBoundingClientRect();
  const mx = (e.clientX - rect.left) * (cv.width / rect.width);
  const my = (e.clientY - rect.top) * (cv.height / rect.height);
  const { rows } = computeRallySchedule();
  for (const n of getLeaderPositions(cv.width, cv.height, rows)) {
    if (Math.hypot(mx - n.x, my - n.y) < 34) {
      selectRallyLeader(n.id, true); playSfx('tick'); return;
    }
  }
  // Clicking the center tower/dome triggers a sonar ping ripple
  if (Math.hypot(mx - cv.width / 2, my - cv.height / 2) < 84) {
    spawnStageRipple(cv.width / 2, cv.height / 2, '56, 189, 248', 150);
    playSfx('tick');
  }
}

function drawBuildingOverlay(shockProgress = 0, now = performance.now()) {
  const cv = document.getElementById('building-overlay-canvas');
  if (!cv) return;
  const ctx = cv.getContext('2d');
  const W = cv.width, H = cv.height, cx = W / 2, cy = H / 2;
  const { rows } = computeRallySchedule();
  const nodes = getLeaderPositions(W, H, rows);

  ctx.clearRect(0, 0, W, H);
  ctx.save();
  ctx.direction = 'rtl';

  // 1. Living Shield Dome Pulse (concentric cyan glow around center)
  const pulse = 0.5 + 0.5 * Math.sin(now * 0.0022);
  const domeR = 54 + pulse * 10;
  const domeGrad = ctx.createRadialGradient(cx, cy, 12, cx, cy, domeR + 28);
  domeGrad.addColorStop(0, `rgba(56, 189, 248, ${(0.18 + pulse * 0.1).toFixed(3)})`);
  domeGrad.addColorStop(0.65, `rgba(56, 189, 248, ${(0.09 + pulse * 0.06).toFixed(3)})`);
  domeGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
  ctx.fillStyle = domeGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, domeR + 28, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.arc(cx, cy, domeR, 0, Math.PI * 2);
  ctx.strokeStyle = `rgba(125, 211, 252, ${(0.24 + pulse * 0.22).toFixed(3)})`;
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // 2. Rotating Transparent Radar Sweep + Subtle Tactical Rings
  ctx.save();
  [92, 146].forEach(r => {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.08)';
    ctx.lineWidth = 1;
    ctx.stroke();
  });

  const sweepAngle = (now * 0.00065) % (Math.PI * 2);
  const sweepSpan = 0.72;
  ctx.translate(cx, cy);
  ctx.rotate(sweepAngle);
  const wedgeGrad = ctx.createRadialGradient(0, 0, 8, 0, 0, 170);
  wedgeGrad.addColorStop(0, 'rgba(56, 189, 248, 0.22)');
  wedgeGrad.addColorStop(0.65, 'rgba(56, 189, 248, 0.07)');
  wedgeGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.arc(0, 0, 170, -sweepSpan, 0);
  ctx.closePath();
  ctx.fillStyle = wedgeGrad;
  ctx.fill();
  // Leading Radar Beam Glint
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(166, 0);
  ctx.strokeStyle = 'rgba(186, 230, 253, 0.38)';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.restore();

  // 3. Interactive & Impact Ripples
  runtime.stageRipples = runtime.stageRipples.filter(rp => (now - rp.born) < rp.dur);
  for (const rp of runtime.stageRipples) {
    const p = Math.min(1, (now - rp.born) / rp.dur);
    const ease = 1 - Math.pow(1 - p, 3);
    const rr = 14 + ease * rp.maxR;
    ctx.beginPath();
    ctx.arc(rp.x, rp.y, rr, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(${rp.rgb}, ${((1 - p) * 0.72).toFixed(3)})`;
    ctx.lineWidth = 2.6 * (1 - p) + 0.5;
    ctx.stroke();
  }

  // Target Label Pill on Center Building
  drawRoundedRect(ctx, cx - 54, cy + 52, 108, 24, 12);
  ctx.fillStyle = 'rgba(5, 10, 20, 0.85)'; ctx.fill();
  ctx.strokeStyle = 'rgba(125, 211, 252, 0.65)'; ctx.lineWidth = 1.2; ctx.stroke();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = '800 12px "Cairo", sans-serif'; ctx.fillStyle = '#E0F2FE';
  ctx.fillText(state.rallyTargetType, cx, cy + 64);

  const playTime = runtime.rallySimTime !== null
    ? runtime.rallySimTime
    : (runtime.rallyTimerRunning && runtime.rallyElapsed >= 0 ? runtime.rallyElapsed : null);

  // Leader Vectors & Nodes
  nodes.forEach(n => {
    const isSel = n.id === state.selectedRallyLeaderId;
    ctx.beginPath(); ctx.moveTo(n.x, n.y); ctx.lineTo(cx, cy);
    ctx.strokeStyle = isSel ? 'rgba(56, 189, 248, 0.95)' : 'rgba(255, 107, 26, 0.55)';
    ctx.lineWidth = isSel ? 3.2 : 1.8;
    ctx.setLineDash(isSel ? [] : [6, 5]); ctx.stroke(); ctx.setLineDash([]);

    // March Time Pill
    const mx = (n.x + cx) / 2, my = (n.y + cy) / 2;
    drawRoundedRect(ctx, mx - 23, my - 10, 46, 20, 8);
    ctx.fillStyle = isSel ? 'rgba(56, 189, 248, 0.3)' : 'rgba(5, 10, 20, 0.86)'; ctx.fill();
    ctx.strokeStyle = isSel ? '#38BDF8' : 'rgba(255, 176, 103, 0.55)'; ctx.lineWidth = 1; ctx.stroke();
    ctx.font = '700 11px "JetBrains Mono", sans-serif'; ctx.fillStyle = isSel ? '#E0F2FE' : '#FFB067';
    ctx.fillText(`${n.march}s`, mx, my + 0.5);

    // Moving Army Marker
    if (playTime !== null && playTime >= n.launchAt && playTime <= n.impactAt) {
      const f = Math.min(1, Math.max(0, (playTime - n.launchAt) / Math.max(1, n.march)));
      const ax = n.x + (cx - n.x) * f, ay = n.y + (cy - n.y) * f;
      const ang = Math.atan2(cy - n.y, cx - n.x);
      ctx.save(); ctx.translate(ax, ay); ctx.rotate(ang);
      ctx.shadowBlur = 14; ctx.shadowColor = isSel ? '#38BDF8' : '#FFB067';
      ctx.fillStyle = isSel ? '#38BDF8' : '#FFB067';
      ctx.beginPath(); ctx.moveTo(12, 0); ctx.lineTo(-7, -7); ctx.lineTo(-3, 0); ctx.lineTo(-7, 7); ctx.closePath(); ctx.fill();
      ctx.restore();
    }

    // Node Circle
    ctx.beginPath(); ctx.arc(n.x, n.y, 17, 0, Math.PI * 2);
    ctx.fillStyle = isSel ? '#0B2438' : 'rgba(8, 12, 20, 0.92)'; ctx.fill();
    ctx.strokeStyle = isSel ? '#38BDF8' : '#FF6B1A'; ctx.lineWidth = isSel ? 2.8 : 1.8; ctx.stroke();
    ctx.font = '700 12px "JetBrains Mono", sans-serif'; ctx.fillStyle = '#FFFFFF';
    ctx.fillText(`#${n.order}`, n.x, n.y + 0.5);

    const ly = n.y < cy ? n.y - 26 : n.y + 27;
    ctx.font = '700 13px "Cairo", sans-serif'; ctx.fillStyle = isSel ? '#7DD3FC' : '#FFFFFF';
    ctx.fillText(truncateCanvasText(ctx, n.name || `القائد ${n.order}`, 120), n.x, ly);

    if (isSel) {
      const by = Math.max(14, Math.min(H - 14, n.y < cy ? ly - 18 : ly + 18));
      drawRoundedRect(ctx, n.x - 42, by - 9, 84, 18, 9);
      ctx.fillStyle = '#38BDF8'; ctx.fill();
      ctx.font = '700 10px "Cairo", sans-serif'; ctx.fillStyle = '#050608';
      ctx.fillText('جاري التعديل', n.x, by + 0.5);
    }
  });

  // Impact Shockwave Ring
  if (shockProgress > 0 && shockProgress < 1) {
    ctx.beginPath();
    ctx.arc(cx, cy, 30 + shockProgress * 120, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(255, 176, 103, ${(1 - shockProgress).toFixed(2)})`;
    ctx.lineWidth = 4 * (1 - shockProgress);
    ctx.stroke();
  }
  ctx.restore();
}

function toggleRallySimulation() {
  if (runtime.rallySimTween) { stopRallyLoops(true); return; }
  stopRallyTimer();
  const { maxImpact } = computeRallySchedule();
  const simObj = { t: 0, shock: 0 };
  const btn = document.getElementById('rally-sim-btn');
  if (btn) btn.innerHTML = '<span>⏹</span><span>إيقاف المحاكاة</span>';
  playSfx('tick');

  if (window.gsap) {
    runtime.rallySimTween = gsap.timeline({
      onComplete: () => {
        runtime.rallySimTween = null;
        runtime.rallySimTime = null;
        runtime.rallySimShock = 0;
        if (btn) btn.innerHTML = '<span>⚡</span><span>محاكاة الإطلاق والاصطدام</span>';
        showToast(`اكتمل الاصطدام المتزامن بـ «${state.rallyTargetType}»!`, 'success');
      }
    });
    runtime.rallySimTween.to(simObj, {
      t: maxImpact, duration: 4.5, ease: 'none',
      onUpdate: () => {
        runtime.rallySimTime = simObj.t;
        const clk = document.getElementById('rally-clock-display');
        if (clk) clk.textContent = `محاكاة: T+${simObj.t.toFixed(1)}s / ${maxImpact}s`;
      }
    }).to(simObj, {
      shock: 1, duration: 0.75, ease: 'power2.out',
      onStart: () => {
        playSfx('impact');
        const cv = document.getElementById('building-overlay-canvas');
        if (cv) {
          spawnStageRipple(cv.width / 2, cv.height / 2, '255, 176, 103', 165);
          setTimeout(() => spawnStageRipple(cv.width / 2, cv.height / 2, '56, 189, 248', 130), 140);
        }
      },
      onUpdate: () => { runtime.rallySimShock = simObj.shock; }
    });
  }
}

function stopRallyTimer() {
  runtime.rallyTimerRunning = false;
  if (runtime.rallyTimerRef) { clearInterval(runtime.rallyTimerRef); runtime.rallyTimerRef = null; }
}
function stopRallyLoops(keepStageAlive = false) {
  stopRallyTimer();
  if (!keepStageAlive) stopBuildingStageLoop();
  if (runtime.rallySimTween) { runtime.rallySimTween.kill(); runtime.rallySimTween = null; }
  runtime.rallySimTime = null;
  runtime.rallySimShock = 0;
  const btn = document.getElementById('rally-sim-btn');
  if (btn) btn.innerHTML = '<span>⚡</span><span>محاكاة الإطلاق والاصطدام</span>';
}

function toggleRallyTimer() {
  if (runtime.rallyTimerRunning) { stopRallyTimer(); updateRallyResultsDOM(); return; }
  stopRallyLoops(true);
  const { maxImpact, rows } = computeRallySchedule();
  runtime.rallyTimerRunning = true;
  if (runtime.rallyElapsed > maxImpact) runtime.rallyElapsed = -3;
  playSfx('tick'); updateRallyResultsDOM();
  runtime.rallyTimerRef = setInterval(() => {
    runtime.rallyElapsed++;
    rows.forEach(r => { if (runtime.rallyElapsed === r.launchAt) playSfx('chime'); });
    updateRallyResultsDOM();
    if (runtime.rallyElapsed === maxImpact) {
      const cv = document.getElementById('building-overlay-canvas');
      if (cv) spawnStageRipple(cv.width / 2, cv.height / 2, '255, 176, 103', 165);
    }
    if (runtime.rallyElapsed > maxImpact) { stopRallyTimer(); playSfx('impact'); updateRallyResultsDOM(); }
  }, 1000);
}

function resetRallyTimer() {
  stopRallyLoops(true);
  runtime.rallyElapsed = -3;
  playSfx('tick');
  updateRallyResultsDOM();
}

function updateRallyResultsDOM() {
  const out = document.getElementById('rally-schedule-output');
  const clk = document.getElementById('rally-clock-display');
  const btn = document.getElementById('rally-timer-btn');
  if (!out) return;
  const { impactBase, maxImpact, rows } = computeRallySchedule();
  const t = runtime.rallyElapsed;

  if (clk && runtime.rallySimTime === null) {
    clk.textContent = (!runtime.rallyTimerRunning && t === -3)
      ? `الاصطدام عند T+${impactBase}ث`
      : t < 0 ? `استعد: ${Math.abs(t)}...` : t <= maxImpact ? `T+${t}s / ${maxImpact}s` : 'تم الاصطدام ✓';
  }
  if (btn) btn.textContent = runtime.rallyTimerRunning ? 'إيقاف العدّ ⏹' : 'العدّ الحي ▶';

  out.innerHTML = rows.map((r, idx) => `
    <div onclick="selectRallyLeader(${r.id})" class="p-2.5 rounded-xl bg-white/[0.03] border border-white/[0.08] flex items-center justify-between gap-2 cursor-pointer hover:border-white/25">
      <div>
        <strong class="text-xs text-white">#${idx + 1} ${escapeHtml(r.name)}</strong>
        <p class="text-[10px] text-slate-400 mono-num">المسير: ${r.march}ث • فارق: +${r.offset}ث</p>
      </div>
      <span class="mono-num text-xs font-bold ${r.launchAt === 0 ? 'text-emerald-400' : 'text-accent'}">
        ${r.launchAt === 0 ? 'انطلق فوراً (0ث)' : `انطلق عند +${r.launchAt}ث`}
      </span>
    </div>
  `).join('');
}

function copyRallyPlan() {
  const { impactBase, rows } = computeRallySchedule();
  const lines = [
    `⚔️ خطة تزامن حشود «${state.rallyTargetType}» — منارة النجاة [${state.allianceTag}]`,
    `⏱️ الاصطدام الأساسي: بعد ${impactBase} ثانية`,
    '🛡️ تذكير الدعم: أعلى 4 قادة دعم بمهارة مضمونة 100% (إرنست / نوح) فقط!',
    '────────────────────',
    ...rows.map((r, i) => `${i + 1}. ${r.name} | مسير ${r.march}ث | ${r.launchAt === 0 ? 'انطلق فوراً (0ث)' : `بعد +${r.launchAt}ث`} (فارق +${r.offset}ث)`),
    '────────────────────',
    'صُمم عبر AEGIS COMMAND'
  ];
  copyTextSafe(lines.join('\n'), 'تم نسخ خطة الإطلاق للواتساب وديسكورد!');
}

// =====================================================================
// TOOL 2: TROOP TRAINING & PROMOTION (REAL UNIT PORTRAITS + PRESETS)
// =====================================================================
function getActiveBuffTotalPct() {
  let total = 0;
  Object.values(state.buffs).forEach(b => { if (b.enabled) total += Math.max(0, Number(b.pct) || 0); });
  return total;
}

function getSavedPointForTier(presetId, tierId) {
  const val = state.eventPointsMap[presetId]?.[tierId];
  if (val === undefined || val === null || val === '') return null;
  const num = Number(val);
  return Number.isFinite(num) ? num : null;
}

function setSavedPointForTier(presetId, tierId, rawVal) {
  if (!state.eventPointsMap[presetId]) state.eventPointsMap[presetId] = {};
  if (rawVal === '' || rawVal === null) delete state.eventPointsMap[presetId][tierId];
  else state.eventPointsMap[presetId][tierId] = Math.max(0, Number(rawVal) || 0);
  autoSave();
  updateTroopCalcDOM();
}

function renderTroopCalcTool() {
  const game = GAMES_CONFIG[state.game];
  const isPromote = state.troopMode === 'promote';
  const activeBuff = getActiveBuffTotalPct();
  const preset = TROOP_EVENT_PRESETS.find(p => p.id === state.troopEventPreset) || TROOP_EVENT_PRESETS[0];
  const curPt = getSavedPointForTier(preset.id, state.troopTier);
  const fromPt = getSavedPointForTier(preset.id, state.promoteFromTier);
  const toPt = getSavedPointForTier(preset.id, state.promoteToTier);

  return `
    <div class="space-y-4">
      <!-- Mode Switcher (GSAP Sliding Indicator) -->
      <div id="troop-mode-bar" class="sliding-tab-bar grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-white/[0.04] border border-white/[0.08]">
        <div id="troop-mode-indicator" class="sliding-tab-indicator rounded-xl"></div>
        <button onclick="setTroopMode('new')" data-troop-mode-active="${!isPromote ? '1' : '0'}" class="relative z-10 py-2 rounded-xl text-xs font-bold transition-colors ${!isPromote ? 'text-[#050608]' : 'text-slate-300 hover:text-white'}">تدريب جنود جدد</button>
        <button onclick="setTroopMode('promote')" data-troop-mode-active="${isPromote ? '1' : '0'}" class="relative z-10 py-2 rounded-xl text-xs font-bold transition-colors ${isPromote ? 'text-[#050608]' : 'text-slate-300 hover:text-white'}">ترقية (Promotion)</button>
      </div>

      <!-- Real Studio Unit Portrait Cards -->
      <div class="grid grid-cols-3 gap-2.5">
        ${game.troopClasses.map(c => `
          <button onclick="setTroopClass('${c.id}')" class="unit-card text-center ${state.troopClass === c.id ? 'is-selected' : ''}">
            <img src="${c.img}" alt="${c.label}" />
            <div class="p-2">
              <strong class="text-[11px] text-white block">${c.label}</strong>
              <span class="mono-num text-[9px] text-accent">${c.en}</span>
            </div>
          </button>
        `).join('')}
      </div>

      <!-- Event Preset Selector -->
      <div class="space-y-2">
        <label class="text-[11px] text-slate-400 block">الفعالية الحالية</label>
        <div class="grid grid-cols-2 gap-1.5">
          ${TROOP_EVENT_PRESETS.map(p => `
            <button onclick="setTroopEventPreset('${p.id}')" class="p-2.5 rounded-xl border text-right transition-all ${state.troopEventPreset === p.id ? 'bg-accent-soft border-accent text-white' : 'bg-white/[0.03] border-white/10 text-slate-300'}">
              <div class="flex items-center justify-between gap-1">
                <strong class="text-xs">${p.title}</strong>
                <span class="text-[9px] px-1.5 py-0.5 rounded-full ${p.verified ? 'bg-emerald-500/20 text-emerald-300' : 'bg-white/10 text-slate-300'}">${p.badge}</span>
              </div>
            </button>
          `).join('')}
        </div>
        ${!preset.verified
          ? `<div class="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/35 text-[11px] text-amber-200">⚠️ نقاط هذه الفعالية تختلف حسب الحدث — أدخل نقاط الفئة من لعبتك مرة واحدة وسيحفظها الموقع تلقائياً.</div>`
          : `<div class="p-2 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-[10px] text-emerald-200 mono-num">✓ الموثّق: T1=5 • T2=7 • T3=10 • T4=16 • T5=23 • T6=36 • T7=50 • T8=68 • T9=90 • T10=118</div>`
        }
      </div>

      <!-- Tiers (New vs Promotion) -->
      ${!isPromote ? `
        <div class="space-y-2">
          <div class="grid grid-cols-5 gap-1.5">
            ${game.tiers.filter(t => t.group === 'classic').map(t => `
              <button onclick="setTroopTier('${t.id}')" class="py-1.5 rounded-lg border mono-num text-[11px] font-bold ${state.troopTier === t.id ? 'bg-accent text-[#050608] border-accent' : 'bg-white/[0.03] border-white/10 text-slate-300'}">${t.label}</button>
            `).join('')}
          </div>
          <div class="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
            ${game.tiers.filter(t => t.group !== 'classic').map(t => `
              <button onclick="setTroopTier('${t.id}')" class="py-1.5 rounded-lg border mono-num text-[10px] font-bold ${state.troopTier === t.id ? 'bg-sky-500/25 border-sky-400 text-sky-200 lumen-halo' : 'bg-sky-500/[0.04] border-sky-500/25 text-sky-300/80'}">${t.label}</button>
            `).join('')}
          </div>
          <div class="p-3 rounded-xl bg-black/35 border border-white/[0.08] flex items-center justify-between gap-2">
            <span class="text-xs text-slate-200">نقاط الجندي (${state.troopTier}):</span>
            <input type="number" min="0" value="${curPt !== null ? curPt : ''}" placeholder="أدخل من لعبتك" oninput="setSavedPointForTier('${preset.id}', '${state.troopTier}', this.value)" class="aegis-input w-32 rounded-lg px-2.5 py-1.5 text-xs mono-num text-center" />
          </div>
        </div>
      ` : `
        <div class="p-3.5 rounded-2xl bg-sky-500/[0.07] border border-sky-500/35 space-y-2.5">
          <div class="grid grid-cols-2 gap-2">
            <div>
              <label class="text-[10px] text-slate-400 block mb-1">من فئة حالية</label>
              <select onchange="setPromoteTiers(this.value, state.promoteToTier)" class="aegis-input w-full rounded-lg px-2 py-2 text-xs mono-num bg-[#090C14]">
                ${game.tiers.map(t => `<option value="${t.id}" ${state.promoteFromTier === t.id ? 'selected' : ''}>${t.label}</option>`).join('')}
              </select>
            </div>
            <div>
              <label class="text-[10px] text-slate-400 block mb-1">إلى فئة مستهدفة</label>
              <select onchange="setPromoteTiers(state.promoteFromTier, this.value)" class="aegis-input w-full rounded-lg px-2 py-2 text-xs mono-num bg-[#090C14]">
                ${game.tiers.map(t => `<option value="${t.id}" ${state.promoteToTier === t.id ? 'selected' : ''}>${t.label}</option>`).join('')}
              </select>
            </div>
          </div>
          <div class="grid grid-cols-2 gap-2">
            <input type="number" min="0" value="${fromPt !== null ? fromPt : ''}" placeholder="نقاط ${state.promoteFromTier}" oninput="setSavedPointForTier('${preset.id}', '${state.promoteFromTier}', this.value)" class="aegis-input rounded-lg px-2 py-1.5 text-xs mono-num text-center" />
            <input type="number" min="0" value="${toPt !== null ? toPt : ''}" placeholder="نقاط ${state.promoteToTier}" oninput="setSavedPointForTier('${preset.id}', '${state.promoteToTier}', this.value)" class="aegis-input rounded-lg px-2 py-1.5 text-xs mono-num text-center" />
          </div>
          <div id="promote-diff-strip" class="p-2 rounded-lg bg-black/40 border border-white/10 text-[11px] text-center"></div>
        </div>
      `}

      <!-- Visual Sliders, Quick Chips & Steppers -->
      <div class="p-3.5 rounded-2xl bg-white/[0.03] border border-white/[0.08] space-y-3">
        <div>
          <div class="flex items-center justify-between mb-1">
            <label class="text-[10px] text-slate-400">جنود الدفعة</label>
            <div class="flex gap-1">${[500, 800, 1200, 2000].map(n => `<button onclick="setTroopVal('batchSize',${n})" class="quick-chip mono-num">${n}</button>`).join('')}</div>
          </div>
          <div class="flex items-center gap-2">
            <button onclick="stepTroopVal('batchSize', -50, 1)" class="stepper-btn">-</button>
            <input id="inp-batchSize" type="number" min="1" value="${state.batchSize}" oninput="state.batchSize=Math.max(1,parseInt(this.value,10)||0); autoSave(); updateTroopCalcDOM()" class="aegis-input flex-1 rounded-lg px-2 py-1 text-xs mono-num text-center" />
            <button onclick="stepTroopVal('batchSize', 50, 1)" class="stepper-btn">+</button>
          </div>
        </div>

        <div class="grid grid-cols-2 gap-2 pt-2 border-t border-white/[0.06]">
          <div>
            <label class="text-[10px] text-slate-400 block mb-1">وقت الدفعة (ساعات)</label>
            <div class="flex items-center gap-1">
              <button onclick="stepTroopVal('batchHours', -1, 0)" class="stepper-btn">-</button>
              <input id="inp-batchHours" type="number" min="0" value="${state.batchHours}" oninput="state.batchHours=Math.max(0,parseInt(this.value,10)||0); autoSave(); updateTroopCalcDOM()" class="aegis-input w-full rounded-lg px-2 py-1 text-xs mono-num text-center" />
              <button onclick="stepTroopVal('batchHours', 1, 0)" class="stepper-btn">+</button>
            </div>
          </div>
          <div>
            <label class="text-[10px] text-slate-400 block mb-1">وقت الدفعة (دقائق)</label>
            <div class="flex items-center gap-1">
              <button onclick="stepTroopVal('batchMins', -5, 0)" class="stepper-btn">-</button>
              <input id="inp-batchMins" type="number" min="0" max="59" value="${state.batchMins}" oninput="state.batchMins=Math.max(0,parseInt(this.value,10)||0); autoSave(); updateTroopCalcDOM()" class="aegis-input w-full rounded-lg px-2 py-1 text-xs mono-num text-center" />
              <button onclick="stepTroopVal('batchMins', 5, 0)" class="stepper-btn">+</button>
            </div>
          </div>
        </div>

        <div class="pt-2 border-t border-white/[0.06] space-y-2">
          <div class="flex items-center justify-between">
            <label class="text-[10px] text-slate-400">التسريعات المتاحة</label>
            <div class="flex gap-1">${[1, 7, 15, 30].map(d => `<button onclick="stepTroopVal('speedDays',${d},0)" class="quick-chip">+${d}ي</button>`).join('')}</div>
          </div>
          <div class="grid grid-cols-3 gap-2">
            <div><span class="text-[10px] text-slate-500 block">أيام</span><input id="inp-speedDays" type="number" min="0" value="${state.speedDays}" oninput="state.speedDays=Math.max(0,parseInt(this.value,10)||0); autoSave(); updateTroopCalcDOM()" class="aegis-input w-full rounded-lg px-2 py-1.5 text-xs mono-num text-center" /></div>
            <div><span class="text-[10px] text-slate-500 block">ساعات</span><input id="inp-speedHours" type="number" min="0" value="${state.speedHours}" oninput="state.speedHours=Math.max(0,parseInt(this.value,10)||0); autoSave(); updateTroopCalcDOM()" class="aegis-input w-full rounded-lg px-2 py-1.5 text-xs mono-num text-center" /></div>
            <div><span class="text-[10px] text-slate-500 block">دقائق</span><input id="inp-speedMins" type="number" min="0" value="${state.speedMins}" oninput="state.speedMins=Math.max(0,parseInt(this.value,10)||0); autoSave(); updateTroopCalcDOM()" class="aegis-input w-full rounded-lg px-2 py-1.5 text-xs mono-num text-center" /></div>
          </div>
        </div>
      </div>

      <!-- Optional Speed Buffs (Off by Default) -->
      <div class="rounded-2xl bg-white/[0.025] border border-white/[0.08] overflow-hidden">
        <button onclick="toggleBuffsSection()" class="w-full px-3.5 py-2.5 flex items-center justify-between text-xs font-bold text-slate-200">
          <span>⚡ تعزيزات سرعة التدريب (اختياري)</span>
          <span class="mono-num text-[11px] ${activeBuff > 0 ? 'text-emerald-400' : 'text-slate-400'}">${activeBuff > 0 ? `+${activeBuff}%` : 'مغلق'} ${state.buffsOpen ? '▲' : '▼'}</span>
        </button>
        <div class="${state.buffsOpen ? 'block' : 'hidden'} px-3.5 pb-3 pt-1 space-y-2 border-t border-white/[0.06]">
          ${Object.entries(state.buffs).map(([k, b]) => `
            <div class="flex items-center justify-between gap-2 p-2 rounded-xl bg-black/35">
              <label class="flex items-center gap-2 text-xs text-slate-200 cursor-pointer flex-1">
                <input type="checkbox" ${b.enabled ? 'checked' : ''} onchange="toggleBuff('${k}', this.checked)" class="w-4 h-4 accent-[var(--accent)]" />
                <span>${b.label}</span>
              </label>
              <input type="number" min="0" max="500" value="${b.pct}" oninput="updateBuffPct('${k}', this.value)" class="aegis-input w-16 rounded-lg px-2 py-1 text-xs mono-num text-center" />
            </div>
          `).join('')}
        </div>
      </div>

      <div id="troop-calc-output" class="grid grid-cols-2 gap-2.5"></div>

      <button onclick="copyTroopCalcResult()" class="btn-molten w-full py-3 rounded-2xl text-xs">نسخ نتيجة التدريب والتسريعات</button>
    </div>
  `;
}

function setTroopMode(m) { state.troopMode = m; autoSave(); playSfx('tick'); renderInspector(); }
function setTroopClass(c) { state.troopClass = c; autoSave(); playSfx('tick'); renderInspector(); }
function setTroopTier(t) { state.troopTier = t; autoSave(); playSfx('tick'); renderInspector(); }
function setTroopEventPreset(p) { state.troopEventPreset = p; autoSave(); playSfx('tick'); renderInspector(); }
function setPromoteTiers(f, t) { state.promoteFromTier = f; state.promoteToTier = t; autoSave(); playSfx('tick'); renderInspector(); }
function toggleBuffsSection() { state.buffsOpen = !state.buffsOpen; autoSave(); playSfx('tick'); renderInspector(); }
function toggleBuff(k, ch) { state.buffs[k].enabled = ch; autoSave(); playSfx('tick'); renderInspector(); }
function updateBuffPct(k, v) { state.buffs[k].pct = Math.max(0, parseFloat(v) || 0); autoSave(); updateTroopCalcDOM(); }
function setTroopVal(f, v) { state[f] = v; const el = document.getElementById(`inp-${f}`); if (el) el.value = v; autoSave(); playSfx('tick'); updateTroopCalcDOM(); }
function stepTroopVal(f, d, min) { state[f] = Math.max(min, (Number(state[f]) || 0) + d); const el = document.getElementById(`inp-${f}`); if (el) el.value = state[f]; autoSave(); playSfx('tick'); updateTroopCalcDOM(); }

function computeTroopTraining() {
  const baseMins = (Number(state.batchHours) || 0) * 60 + (Number(state.batchMins) || 0);
  const speedMins = (Number(state.speedDays) || 0) * 1440 + (Number(state.speedHours) || 0) * 60 + (Number(state.speedMins) || 0);
  const buffPct = getActiveBuffTotalPct();
  if (baseMins <= 0) return { valid: false };
  const effMins = baseMins / (1 + buffPct / 100);
  const batches = Math.floor(speedMins / effMins);
  const totalTroops = batches * (Number(state.batchSize) || 0);
  const leftoverMins = Math.round(speedMins - batches * effMins);

  let ptsPerUnit = null, promoteBreakdown = null;
  if (state.troopMode === 'promote') {
    const f = getSavedPointForTier(state.troopEventPreset, state.promoteFromTier);
    const t = getSavedPointForTier(state.troopEventPreset, state.promoteToTier);
    if (f !== null && t !== null) {
      ptsPerUnit = Math.max(0, t - f);
      promoteBreakdown = { f, t, diff: t - f };
    }
  } else {
    ptsPerUnit = getSavedPointForTier(state.troopEventPreset, state.troopTier);
  }
  return { valid: true, batches, totalTroops, leftoverMins, totalPoints: ptsPerUnit !== null ? totalTroops * ptsPerUnit : null, promoteBreakdown, effMins, buffPct };
}

function formatMinutesAr(m) {
  const tot = Math.max(0, Math.round(m));
  const d = Math.floor(tot / 1440), h = Math.floor((tot % 1440) / 60), min = tot % 60;
  return [d ? `${d} يوم` : '', h ? `${h} س` : '', (min || (!d && !h)) ? `${min} د` : ''].filter(Boolean).join(' و ');
}

function updateTroopCalcDOM() {
  const out = document.getElementById('troop-calc-output');
  const diffStrip = document.getElementById('promote-diff-strip');
  if (!out) return;
  const res = computeTroopTraining();
  const isPromote = state.troopMode === 'promote';

  if (diffStrip && isPromote) {
    diffStrip.innerHTML = res.promoteBreakdown
      ? `المعادلة الرسمية: <strong class="mono-num text-emerald-300">${res.promoteBreakdown.t} − ${res.promoteBreakdown.f} = +${res.promoteBreakdown.diff} نقطة/جندي</strong>`
      : `<span class="text-amber-300">أدخل نقاط الفئتين من لعبتك ليُحسب الفارق تلقائياً</span>`;
  }
  if (!res.valid) {
    out.innerHTML = `<div class="col-span-2 p-3 rounded-xl bg-rose-500/10 text-rose-300 text-xs text-center">أدخل وقت الدفعة أكبر من 0</div>`;
    return;
  }
  out.innerHTML = `
    <div class="p-3 rounded-2xl bg-white/[0.03] border border-white/[0.08]"><span class="text-[10px] text-slate-400 block">عدد الدفعات</span><strong id="troop-kpi-batches" class="mono-num text-xl text-white inline-block">0</strong></div>
    <div class="p-3 rounded-2xl bg-accent-soft border border-accent/40"><span class="text-[10px] text-slate-200 block">${isPromote ? 'الجنود المرقّون' : 'إجمالي الجنود'}</span><strong id="troop-kpi-total" class="mono-num text-xl text-accent inline-block">0</strong></div>
    <div class="p-3 rounded-2xl bg-white/[0.03] border border-white/[0.08]"><span class="text-[10px] text-slate-400 block">الوقت الفائض</span><strong class="text-xs text-sky-300">${formatMinutesAr(res.leftoverMins)}</strong></div>
    <div class="p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/35"><span class="text-[10px] text-emerald-300 block">${isPromote ? 'فارق النقاط' : 'نقاط الفعالية'}</span><strong id="troop-kpi-points" class="mono-num text-lg text-emerald-400 inline-block">${res.totalPoints !== null ? '0' : 'أدخل النقاط'}</strong></div>
  `;
  animateNumberRoll(document.getElementById('troop-kpi-batches'), res.batches, { cacheKey: 'troop_batches' });
  animateNumberRoll(document.getElementById('troop-kpi-total'), res.totalTroops, { cacheKey: 'troop_total' });
  if (res.totalPoints !== null) {
    animateNumberRoll(document.getElementById('troop-kpi-points'), res.totalPoints, { cacheKey: 'troop_points' });
  }
}

function copyTroopCalcResult() {
  const res = computeTroopTraining();
  if (!res.valid) return;
  copyTextSafe(`🛡️ تدريب/ترقية منارة النجاة:\n• الدفعات: ${res.batches}\n• الجنود: ${res.totalTroops.toLocaleString('en-US')}\n• النقاط: ${res.totalPoints !== null ? res.totalPoints.toLocaleString('en-US') : 'غير محدد'}\nصُمم عبر AEGIS COMMAND`, 'تم نسخ نتيجة التدريب!');
}

// =====================================================================
// TOOL 3: INTERACTIVE HERO WHEEL (wheel-disc.png + GSAP INERTIAL SPIN)
// =====================================================================
function renderHeroWheelTool() {
  const goals = [
    { id: 'gems_to_spins', title: 'كم لفة بجواهري وأفضل خيار؟', icon: '💎' },
    { id: 'target_to_gems', title: 'كم جوهرة لهدف محدد؟', icon: '🎯' },
    { id: 'gen_compare', title: 'الجيل الحالي ضد القادم؟', icon: '⚖️' },
    { id: 'star_shards', title: 'كم شظية لنجوم بطلي؟', icon: '⭐' }
  ];
  const heroes = GAMES_CONFIG[state.game].heroes;
  const filtered = state.heroGenFilter === 'ALL' ? heroes : heroes.filter(h => h.gen === state.heroGenFilter);

  return `
    <div class="space-y-4">
      <!-- Real Wheel Disc Asset + Living Shimmer + Inertial Physics + Pointer Bounce -->
      <div class="p-4 rounded-2xl bg-black/45 border border-accent/35 flex flex-col sm:flex-row items-center gap-4">
        <div class="relative shrink-0 w-40 h-40 flex items-center justify-center">
          <div class="wheel-stage-shell relative w-40 h-40 flex items-center justify-center">
            <div class="wheel-shimmer-ring" aria-hidden="true"></div>
            <img id="wheel-disc-img" src="${ASSETS.wheel}" alt="عجلة الأبطال" class="w-40 h-40 object-contain rounded-full shadow-[0_0_32px_-8px_rgba(var(--accent-rgb),0.55)] cursor-pointer" onclick="spinWheelWithGSAP(true)" title="اضغط لتجربة دوران العجلة" />
          </div>
          <div id="wheel-pointer" class="wheel-pointer-wrap absolute -top-2 left-1/2 -translate-x-1/2 z-20 w-0 h-0 border-l-[8px] border-l-transparent border-r-[8px] border-r-transparent border-t-[15px] border-t-[#FFB067]"></div>
        </div>
        <div class="flex-1 w-full space-y-2.5">
          <div class="flex items-center justify-between gap-2 text-xs">
            <span class="font-bold text-white">صناديق الإنجاز (Milestones)</span>
            <div class="flex items-center gap-1.5">
              <span id="wheel-spins-badge" class="mono-num text-accent font-bold">0 لفة</span>
              <button onclick="spinWheelWithGSAP(true)" class="px-2.5 py-0.5 rounded-lg bg-accent-soft hover:bg-white/[0.14] border border-accent/45 text-[10px] font-bold text-accent hover:text-white transition-all">تجربة ⚡</button>
            </div>
          </div>
          <div id="wheel-milestones-grid" class="grid grid-cols-4 gap-1.5"></div>
        </div>
      </div>

      <!-- "إيش اللي تبي تعرفه؟" -->
      <div class="space-y-2">
        <p class="text-xs font-extrabold text-accent">إيش اللي تبي تعرفه؟</p>
        <div class="grid grid-cols-2 gap-2">
          ${goals.map(g => `
            <button onclick="setWheelGoalMode('${g.id}')" class="p-2.5 rounded-xl border text-right text-xs transition-all flex items-center gap-2 ${state.wheelGoalMode === g.id ? 'bg-accent-soft border-accent text-white font-bold' : 'bg-white/[0.03] border-white/10 text-slate-300'}">
              <span>${g.icon}</span><span class="leading-snug">${g.title}</span>
            </button>
          `).join('')}
        </div>
      </div>

      <div id="hero-wheel-goal-panel" class="p-4 rounded-2xl bg-white/[0.03] border border-white/[0.08] space-y-3"></div>

      <!-- G1-G4 Heroes -->
      <div class="space-y-2 pt-2 border-t border-white/[0.08]">
        <div class="flex items-center justify-between">
          <span class="text-xs font-bold text-slate-200">أبطال منارة النجاة (G1–G4)</span>
          <div class="flex gap-1">
            ${['ALL', 'G1', 'G2', 'G3', 'G4'].map(g => `<button onclick="setHeroGenFilter('${g}')" class="px-2 py-0.5 rounded-lg text-[11px] font-bold ${state.heroGenFilter === g ? 'bg-accent text-[#050608]' : 'bg-white/[0.04] text-slate-400'}">${g === 'ALL' ? 'الكل' : g}</button>`).join('')}
          </div>
        </div>
        <div class="space-y-2">
          ${filtered.map(h => `
            <div class="p-2.5 rounded-xl bg-white/[0.03] border border-white/[0.08] flex items-start justify-between gap-2">
              <div>
                <strong class="text-xs text-white">${h.name}</strong>
                <span class="mono-num text-[10px] text-accent mr-1.5">${h.gen}</span>
                <p class="text-[11px] text-slate-400 mt-0.5">${h.role} — ${h.note}</p>
              </div>
              <span class="mono-num text-xs font-bold text-emerald-300">${h.tier}</span>
            </div>
          `).join('')}
        </div>
      </div>
    </div>
  `;
}

function setWheelGoalMode(m) { state.wheelGoalMode = m; autoSave(); playSfx('tick'); renderInspector(); }
function setHeroGenFilter(g) { state.heroGenFilter = g; autoSave(); playSfx('tick'); renderInspector(); }

function getChestBonus(sp) { return sp >= 120 ? 115 : sp >= 70 ? 60 : sp >= 35 ? 25 : sp >= 10 ? 5 : 0; }

function spinWheelWithGSAP(manualTrigger = false) {
  const img = document.getElementById('wheel-disc-img');
  const pointer = document.getElementById('wheel-pointer');
  if (!img) return;
  const extraTurns = manualTrigger ? (720 + Math.floor(Math.random() * 360)) : (360 + Math.floor(Math.random() * 220));
  const startRot = runtime.wheelRotation;
  runtime.wheelRotation += extraTurns;
  if (manualTrigger) playSfx('tick');

  if (window.gsap && !runtime.reducedMotion) {
    if (runtime.wheelSpinTween) runtime.wheelSpinTween.kill();
    const spinObj = { rot: startRot };
    let lastTickBucket = Math.floor(startRot / 36);

    runtime.wheelSpinTween = gsap.to(spinObj, {
      rot: runtime.wheelRotation,
      duration: manualTrigger ? 2.3 : 1.65,
      ease: 'power4.out',
      onUpdate: () => {
        gsap.set(img, { rotation: spinObj.rot });
        const bucket = Math.floor(spinObj.rot / 36);
        if (bucket !== lastTickBucket) {
          lastTickBucket = bucket;
          playSfx('wheel_tick');
          if (pointer) {
            gsap.fromTo(pointer,
              { rotation: -18 },
              { rotation: 0, duration: 0.16, ease: 'elastic.out(1.2, 0.45)', overwrite: 'auto' }
            );
          }
        }
      },
      onComplete: () => {
        if (pointer) {
          gsap.fromTo(pointer, { rotation: -10 }, { rotation: 0, duration: 0.45, ease: 'elastic.out(1.3, 0.35)' });
        }
        if (manualTrigger) {
          playSfx('chime');
          pulseLitMilestones();
        }
      }
    });
  } else {
    img.style.transform = `rotate(${runtime.wheelRotation}deg)`;
  }
}

function pulseLitMilestones() {
  const litBoxes = document.querySelectorAll('#wheel-milestones-grid .milestone-box.is-lit');
  if (litBoxes.length && window.gsap && !runtime.reducedMotion) {
    gsap.fromTo(litBoxes,
      { scale: 0.9, boxShadow: '0 0 0px rgba(16,185,129,0)' },
      { scale: 1, boxShadow: '0 0 22px -2px rgba(16,185,129,0.7)', duration: 0.42, stagger: 0.09, ease: 'back.out(2)' }
    );
  }
}

function updateHeroWheelViewDOM(shouldSpin = true) {
  const panel = document.getElementById('hero-wheel-goal-panel');
  const msGrid = document.getElementById('wheel-milestones-grid');
  const spBadge = document.getElementById('wheel-spins-badge');
  if (!panel) return;
  if (shouldSpin) spinWheelWithGSAP(false);

  const cost = Math.max(100, Number(state.wheelSpinCost) || 1500);
  const possibleSpins = Math.floor((Number(state.wheelCurrentGems) || 0) / cost);
  const activeSpins = state.wheelGoalMode === 'target_to_gems' ? state.wheelTargetSpins : possibleSpins;

  animateNumberRoll(spBadge, activeSpins, { cacheKey: 'wheel_badge_spins', suffix: ' لفة', format: false });

  if (msGrid) {
    const litCount = [10, 35, 70, 120].filter(m => activeSpins >= m).length;
    msGrid.innerHTML = [10, 35, 70, 120].map(m => {
      const lit = activeSpins >= m;
      return `
        <div class="milestone-box p-2 rounded-xl border text-center transition-all ${lit ? 'is-lit bg-emerald-500/20 border-emerald-400 text-emerald-200' : 'bg-black/40 border-white/10 text-slate-500'}">
          <span class="block text-xs">${lit ? '🎁' : '🔒'}</span>
          <strong class="mono-num text-[11px] block">${m}</strong>
        </div>
      `;
    }).join('');
    if (shouldSpin || litCount !== runtime.lastWheelMilestones) {
      runtime.lastWheelMilestones = litCount;
      pulseLitMilestones();
    }
  }

  const mode = state.wheelGoalMode;
  if (mode === 'gems_to_spins') {
    const reached = [10, 35, 70, 120].filter(m => possibleSpins >= m);
    const best = reached.length ? reached[reached.length - 1] : 0;
    const estShards = Math.round(best * 0.72) + getChestBonus(best);
    panel.innerHTML = `
      <div class="flex items-center justify-between">
        <label class="text-[11px] text-slate-300 font-bold">جواهرك الحالية</label>
        <div class="flex gap-1">${[52500, 105000, 180000].map(g => `<button onclick="state.wheelCurrentGems=${g}; autoSave(); playSfx('tick'); updateHeroWheelViewDOM(true)" class="quick-chip mono-num">${Math.round(g/1000)}K</button>`).join('')}</div>
      </div>
      <input type="range" min="0" max="250000" step="1500" value="${Math.min(250000, state.wheelCurrentGems)}" oninput="state.wheelCurrentGems=parseInt(this.value,10); autoSave(); updateHeroWheelViewDOM(true)" class="w-full" />
      <div class="grid grid-cols-2 gap-2">
        <input type="number" min="0" step="1000" value="${state.wheelCurrentGems}" oninput="state.wheelCurrentGems=Math.max(0,parseInt(this.value,10)||0); autoSave(); updateHeroWheelViewDOM(true)" class="aegis-input rounded-lg px-2.5 py-1.5 text-xs mono-num" />
        <input type="number" min="100" step="50" value="${state.wheelSpinCost}" oninput="state.wheelSpinCost=Math.max(100,parseInt(this.value,10)||1500); autoSave(); updateHeroWheelViewDOM(true)" class="aegis-input rounded-lg px-2.5 py-1.5 text-xs mono-num" title="تكلفة اللفة" />
      </div>
      <div class="grid grid-cols-3 gap-2 text-center">
        <div class="p-2 rounded-xl bg-black/40"><span class="text-[10px] text-slate-400 block">اللفات</span><strong id="wheel-kpi-spins" class="mono-num text-base text-white inline-block">0</strong></div>
        <div class="p-2 rounded-xl bg-black/40"><span class="text-[10px] text-slate-400 block">أقرب صندوق</span><strong id="wheel-kpi-best" class="mono-num text-base text-accent inline-block">0</strong></div>
        <div class="p-2 rounded-xl bg-black/40"><span class="text-[10px] text-slate-400 block">الشظايا</span><strong id="wheel-kpi-shards" class="mono-num text-base text-emerald-400 inline-block">~0</strong></div>
      </div>
    `;
    animateNumberRoll(document.getElementById('wheel-kpi-spins'), possibleSpins, { cacheKey: 'wk_spins', format: false });
    animateNumberRoll(document.getElementById('wheel-kpi-best'), best, { cacheKey: 'wk_best', format: false });
    animateNumberRoll(document.getElementById('wheel-kpi-shards'), estShards, { cacheKey: 'wk_shards', prefix: '~', format: false });
  } else if (mode === 'target_to_gems') {
    const req = state.wheelTargetSpins * cost;
    const diff = state.wheelCurrentGems - req;
    panel.innerHTML = `
      <div class="grid grid-cols-5 gap-1.5">
        ${[10, 35, 70, 120].map(sp => `<button onclick="state.wheelTargetSpins=${sp}; autoSave(); playSfx('tick'); updateHeroWheelViewDOM(true)" class="py-1.5 rounded-lg border mono-num text-xs font-bold ${state.wheelTargetSpins === sp ? 'bg-accent text-[#050608] border-accent' : 'bg-white/[0.03] border-white/10 text-slate-300'}">${sp}</button>`).join('')}
        <input type="number" min="1" value="${state.wheelTargetSpins}" oninput="state.wheelTargetSpins=Math.max(1,parseInt(this.value,10)||1); autoSave(); updateHeroWheelViewDOM(true)" class="aegis-input rounded-lg px-1.5 py-1 text-xs mono-num text-center" />
      </div>
      <div class="grid grid-cols-2 gap-2">
        <div class="p-2.5 rounded-xl bg-black/40"><span class="text-[10px] text-slate-400 block">المطلوب</span><strong id="wheel-kpi-req" class="mono-num text-sm text-white inline-block">0</strong></div>
        <div class="p-2.5 rounded-xl bg-black/40"><span class="text-[10px] text-slate-400 block">${diff >= 0 ? 'فائض' : 'عجز'}</span><strong id="wheel-kpi-diff" class="mono-num text-sm inline-block ${diff >= 0 ? 'text-emerald-400' : 'text-rose-400'}">0</strong></div>
      </div>
    `;
    animateNumberRoll(document.getElementById('wheel-kpi-req'), req, { cacheKey: 'wk_req' });
    animateNumberRoll(document.getElementById('wheel-kpi-diff'), Math.abs(diff), { cacheKey: 'wk_diff', prefix: diff >= 0 ? '+' : '-' });
  } else if (mode === 'gen_compare') {
    const gens = ['G1', 'G2', 'G3', 'G4'];
    const cur = GAMES_CONFIG.beacon.heroes.find(h => h.gen === state.compareServerGen && h.roleId === state.compareRole);
    const nextGen = gens[gens.indexOf(state.compareServerGen) + 1] || null;
    const nxt = nextGen ? GAMES_CONFIG.beacon.heroes.find(h => h.gen === nextGen && h.roleId === state.compareRole) : null;
    panel.innerHTML = `
      <div class="grid grid-cols-2 gap-2">
        <select onchange="state.compareServerGen=this.value; autoSave(); updateHeroWheelViewDOM(false)" class="aegis-input rounded-lg px-2 py-1.5 text-xs mono-num bg-[#090C14]">${gens.map(g => `<option value="${g}" ${state.compareServerGen === g ? 'selected' : ''}>جيل ${g}</option>`).join('')}</select>
        <select onchange="state.compareRole=this.value; autoSave(); updateHeroWheelViewDOM(false)" class="aegis-input rounded-lg px-2 py-1.5 text-xs bg-[#090C14]"><option value="shielder" ${state.compareRole === 'shielder' ? 'selected' : ''}>مدرّعون / مشاة</option><option value="ranger" ${state.compareRole === 'ranger' ? 'selected' : ''}>رماة</option><option value="rider" ${state.compareRole === 'rider' ? 'selected' : ''}>فرسان</option></select>
      </div>
      <div class="grid grid-cols-2 gap-2 text-xs">
        <div class="p-3 rounded-xl bg-black/40 border border-white/10"><span class="text-accent mono-num text-[10px]">${state.compareServerGen}</span><strong class="block text-white mt-0.5">${cur?.name || '—'}</strong></div>
        <div class="p-3 rounded-xl bg-black/40 border border-sky-500/30"><span class="text-sky-300 mono-num text-[10px]">${nextGen || 'الأحدث'}</span><strong class="block text-white mt-0.5">${nxt?.name || 'قمة الأجيال'}</strong></div>
      </div>
    `;
  } else {
    const fObj = STAR_STEPS.find(s => s.star === Number(state.starFrom)) || STAR_STEPS[0];
    const tObj = STAR_STEPS.find(s => s.star === Number(state.starTo)) || STAR_STEPS[4];
    const req = Math.max(0, tObj.cumShards - fObj.cumShards);
    const rem = Math.max(0, req - (Number(state.starOwnedShards) || 0));
    panel.innerHTML = `
      <div class="grid grid-cols-3 gap-2">
        <select onchange="state.starFrom=parseInt(this.value,10); if(state.starTo<=state.starFrom)state.starTo=Math.min(5,state.starFrom+1); autoSave(); updateHeroWheelViewDOM(false)" class="aegis-input rounded-lg px-2 py-1.5 text-xs bg-[#090C14]">${STAR_STEPS.slice(0,5).map(s => `<option value="${s.star}" ${state.starFrom === s.star ? 'selected' : ''}>${s.label}</option>`).join('')}</select>
        <select onchange="state.starTo=parseInt(this.value,10); autoSave(); updateHeroWheelViewDOM(false)" class="aegis-input rounded-lg px-2 py-1.5 text-xs bg-[#090C14]">${STAR_STEPS.slice(1).map(s => `<option value="${s.star}" ${state.starTo === s.star ? 'selected' : ''}>${s.label}</option>`).join('')}</select>
        <input type="number" min="0" value="${state.starOwnedShards}" oninput="state.starOwnedShards=Math.max(0,parseInt(this.value,10)||0); autoSave(); updateHeroWheelViewDOM(false)" class="aegis-input rounded-lg px-2 py-1.5 text-xs mono-num" />
      </div>
      <div class="grid grid-cols-2 gap-2 text-center">
        <div class="p-2.5 rounded-xl bg-black/40"><span class="text-[10px] text-slate-400 block">المطلوب</span><strong id="wheel-kpi-star-req" class="mono-num text-base text-white inline-block">0</strong></div>
        <div class="p-2.5 rounded-xl bg-accent-soft"><span class="text-[10px] text-slate-200 block">المتبقي</span><strong id="wheel-kpi-star-rem" class="mono-num text-base text-accent inline-block">0</strong></div>
      </div>
      <p class="text-[11px] text-emerald-300 font-semibold">معادلة الترقية المثبّتة (0★ ← 5★): 10 + 40 + 115 + 300 + 600 = 1,065 شظية.</p>
    `;
    animateNumberRoll(document.getElementById('wheel-kpi-star-req'), req, { cacheKey: 'wk_star_req' });
    animateNumberRoll(document.getElementById('wheel-kpi-star-rem'), rem, { cacheKey: 'wk_star_rem' });
  }
}

// =====================================================================
// TOOL 4: EVENT CARD STUDIO (3 MODES + 6 VS STAGES + RTL PNG EXPORT)
// =====================================================================
function renderEventCardTool() {
  const ec = state.eventCard;
  const styles = [
    { id: 'visual', label: 'بصري مصوّر' },
    { id: 'direct', label: 'توجيه مباشر' },
    { id: 'detailed', label: 'تفصيلي' }
  ];
  return `
    <div class="space-y-3.5">
      <div id="event-style-bar" class="sliding-tab-bar grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-white/[0.04] border border-white/[0.08]">
        <div id="event-style-indicator" class="sliding-tab-indicator rounded-xl"></div>
        ${styles.map(s => `<button onclick="setEventCardStyle('${s.id}')" data-event-style-active="${ec.style === s.id ? '1' : '0'}" class="relative z-10 py-2 rounded-xl text-xs font-bold transition-colors ${ec.style === s.id ? 'text-[#050608]' : 'text-slate-300 hover:text-white'}">${s.label}</button>`).join('')}
      </div>
      <div class="grid grid-cols-3 gap-2">
        <input type="text" value="${escapeHtml(ec.allianceName)}" oninput="updateEventCardMeta('allianceName', this.value)" class="aegis-input rounded-lg px-2 py-1.5 text-xs" placeholder="التحالف" />
        <input type="text" value="${escapeHtml(ec.serverNum)}" oninput="updateEventCardMeta('serverNum', this.value)" class="aegis-input rounded-lg px-2 py-1.5 text-xs mono-num" placeholder="المقاطعة" />
        <input type="text" value="${escapeHtml(ec.dateRange)}" oninput="updateEventCardMeta('dateRange', this.value)" class="aegis-input rounded-lg px-2 py-1.5 text-xs" placeholder="التاريخ" />
      </div>
      <div class="rounded-2xl overflow-hidden border border-accent/40 bg-[#050608]">
        <canvas id="event-card-canvas" width="1080" height="1440" class="w-full h-auto block"></canvas>
      </div>
      <div class="grid grid-cols-2 gap-2">
        <button onclick="downloadEventCardPNG()" class="btn-molten py-3 rounded-xl text-xs">تحميل البطاقة PNG بجودة عالية ⬇</button>
        <button onclick="copyEventCardText()" class="py-3 rounded-xl bg-white/[0.06] border border-white/10 text-xs font-bold text-white">نسخ كنص</button>
      </div>
    </div>
  `;
}

function setEventCardStyle(s) { state.eventCard.style = s; autoSave(); playSfx('tick'); renderInspector(); }
function updateEventCardMeta(f, v) { state.eventCard[f] = v; autoSave(); drawEventCardCanvas(); }

function drawRoundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r); ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h); ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r); ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
}

function truncateCanvasText(ctx, text, maxW) {
  const s = String(text || '');
  if (ctx.measureText(s).width <= maxW) return s;
  let o = s;
  while (o.length > 1 && ctx.measureText(o + '…').width > maxW) o = o.slice(0, -1);
  return o + '…';
}

async function drawEventCardCanvas() {
  const cv = document.getElementById('event-card-canvas');
  if (!cv) return;
  try {
    await document.fonts.ready;
    await Promise.all([document.fonts.load('800 44px "Cairo"'), document.fonts.load('600 22px "IBM Plex Sans Arabic"')]);
  } catch {}
  const ctx = cv.getContext('2d');
  const W = cv.width, H = cv.height, ec = state.eventCard;

  ctx.save();
  ctx.clearRect(0, 0, W, H);
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#070910'); bg.addColorStop(1, '#0C111D');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

  drawRoundedRect(ctx, 34, 34, W - 68, H - 68, 36);
  ctx.strokeStyle = 'rgba(255, 107, 26, 0.45)'; ctx.lineWidth = 2.5; ctx.stroke();

  ctx.direction = 'rtl'; ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
  ctx.font = '700 22px "Cairo", sans-serif'; ctx.fillStyle = '#FFB067';
  ctx.fillText('مبارزة التحالف (VS) — منارة النجاة', W / 2, 96);
  ctx.font = '800 48px "Cairo", sans-serif'; ctx.fillStyle = '#FFFFFF';
  ctx.fillText(truncateCanvasText(ctx, ec.allianceName, W - 140), W / 2, 168);
  ctx.font = '600 23px "IBM Plex Sans Arabic", sans-serif'; ctx.fillStyle = '#CBD5E1';
  ctx.fillText(`المقاطعة #${ec.serverNum}  •  ${ec.dateRange}`, W / 2, 222);

  const startY = 290, rowH = 138, gap = 14, rowX = 76, rowW = W - 152;
  ec.rows.forEach((row, i) => {
    const y = startY + i * (rowH + gap);
    const col = row.badgeColor || '#FF6B1A';
    drawRoundedRect(ctx, rowX, y, rowW, rowH, 22);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.045)' : 'rgba(255,255,255,0.025)'; ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.09)'; ctx.lineWidth = 1.4; ctx.stroke();

    const bW = 160, bH = 54, bX = rowX + rowW - bW - 22, bY = y + (rowH - bH) / 2;
    drawRoundedRect(ctx, bX, bY, bW, bH, 16);
    ctx.fillStyle = col; ctx.fill();
    ctx.textAlign = 'center'; ctx.font = '800 24px "Cairo", sans-serif'; ctx.fillStyle = '#050608';
    ctx.fillText(row.day, bX + bW / 2, bY + bH / 2 + 1);

    const tx = bX - 28, maxW = rowW - bW - 76;
    ctx.textAlign = 'right';
    if (ec.style === 'direct') {
      ctx.font = '800 28px "Cairo", sans-serif'; ctx.fillStyle = '#FFFFFF';
      ctx.fillText(truncateCanvasText(ctx, row.direct, maxW), tx, y + rowH / 2);
    } else if (ec.style === 'visual') {
      ctx.font = '800 28px "Cairo", sans-serif'; ctx.fillStyle = '#FFFFFF';
      ctx.fillText(truncateCanvasText(ctx, row.title, maxW), tx, y + 48);
      ctx.font = '700 23px "Cairo", sans-serif'; ctx.fillStyle = col;
      ctx.fillText(row.badge, tx, y + 96);
    } else {
      ctx.font = '800 27px "Cairo", sans-serif'; ctx.fillStyle = '#FFFFFF';
      ctx.fillText(truncateCanvasText(ctx, row.title, maxW), tx, y + 46);
      ctx.font = '500 20px "IBM Plex Sans Arabic", sans-serif'; ctx.fillStyle = '#FFB067';
      ctx.fillText(truncateCanvasText(ctx, `نصيحة: ${row.tip}`, maxW), tx, y + 94);
    }
  });

  ctx.textAlign = 'center'; ctx.font = '600 21px "IBM Plex Sans Arabic", sans-serif'; ctx.fillStyle = 'rgba(244,246,250,0.6)';
  ctx.fillText('صُمم عبر AEGIS COMMAND', W / 2, H - 60);
  ctx.restore();
}

async function downloadEventCardPNG() {
  await drawEventCardCanvas();
  const cv = document.getElementById('event-card-canvas');
  if (!cv) return;
  const a = document.createElement('a');
  a.download = `aegis-v8-events-S${state.eventCard.serverNum || '402'}-${state.eventCard.style}.png`;
  a.href = cv.toDataURL('image/png', 1.0);
  document.body.appendChild(a); a.click(); document.body.removeChild(a);
  playSfx('chime');
  showToast('تم تحميل بطاقة الفعاليات PNG بجودة عالية!', 'success');
}

function copyEventCardText() {
  const ec = state.eventCard;
  copyTextSafe([`📅 مبارزة التحالف (VS) — ${ec.allianceName}`, ...ec.rows.map(r => `• ${r.day}: ${r.direct}`), 'صُمم عبر AEGIS COMMAND'].join('\n'), 'تم نسخ الجدول!');
}

// =====================================================================
// COMING-SOON MODULE DRAWER
// =====================================================================
function renderComingSoonModule(art) {
  const voted = hasVoted('module', art.id);
  const count = getVoteCount('module', art.id, art.baseVotes);
  return `
    <div class="space-y-4">
      <div class="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/35 text-xs text-slate-200">${art.etaNote}</div>
      <div class="p-5 rounded-2xl bg-white/[0.03] border border-white/[0.08] text-center space-y-3">
        <span class="text-xs text-slate-400 block">أصوات القادة لتفعيل هذه المنظومة</span>
        <p class="mono-num text-4xl font-extrabold text-accent">${count}</p>
        <button onclick="toggleVote('module', '${art.id}', '${art.title}')" class="w-full py-3 rounded-2xl text-xs font-bold ${voted ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40' : 'btn-molten'}">
          ${voted ? 'تم حفظ صوتك ✓' : 'صوّت لتفعيلها أولاً ★'}
        </button>
      </div>
    </div>
  `;
}

// ---------------------------------------------------------------------
// 9. UTILITIES, GAME SWITCHING, MODALS & INIT
// ---------------------------------------------------------------------
function setGame(gameKey, isRestore = false) {
  if (!GAMES_CONFIG[gameKey]) return;
  if (!isRestore && state.focusOpen) closeFocusStage();
  state.game = gameKey;
  if (!isRestore) autoSave();
  const g = GAMES_CONFIG[gameKey];
  document.body.setAttribute('data-game', gameKey);
  document.getElementById('mobile-game-select').value = gameKey;
  document.getElementById('footer-game-tag').textContent = g.tag;
  document.querySelectorAll('.game-pill').forEach(btn => {
    const active = btn.getAttribute('data-game-pill') === gameKey;
    btn.className = active
      ? 'game-pill relative z-10 px-3.5 py-1.5 rounded-full text-xs font-bold text-[#050608] flex items-center gap-1.5 transition-colors'
      : 'game-pill relative z-10 px-3.5 py-1.5 rounded-full text-xs font-medium text-slate-400 hover:text-white flex items-center gap-1.5 transition-colors';
  });
  updateSlidingIndicator('game-switcher-bar', 'game-switcher-indicator', `[data-game-pill="${gameKey}"]`, isRestore);
  renderCurrentGameStage();
}

function applyBlurMode() {
  const mode = runtime.blurModes[state.blurIndex] || 'cinematic';
  document.body.setAttribute('data-blur', mode);
  document.getElementById('blur-mode-label').textContent = runtime.blurLabels[mode];
}

function cycleBlurMode() {
  state.blurIndex = (state.blurIndex + 1) % runtime.blurModes.length;
  autoSave(); applyBlurMode(); playSfx('tick');
}

function openModal(id) {
  const el = document.getElementById(id);
  if (!el) return;
  el.classList.remove('hidden');
  el.classList.add('flex');
  const box = el.querySelector('.glass-modal');
  if (box && window.gsap && !runtime.reducedMotion) {
    gsap.fromTo(box, { opacity: 0, scale: 0.94, y: 14 }, { opacity: 1, scale: 1, y: 0, duration: 0.38, ease: 'back.out(1.4)' });
  }
}
function closeModal(id) {
  const el = document.getElementById(id);
  if (!el) return;
  el.classList.add('hidden');
  el.classList.remove('flex');
}

function copyTextSafe(text, msg) {
  if (navigator.clipboard && window.isSecureContext) {
    navigator.clipboard.writeText(text).then(() => { playSfx('chime'); showToast(msg, 'success'); }).catch(() => fallbackCopy(text, msg));
  } else fallbackCopy(text, msg);
}
function fallbackCopy(text, msg) {
  const ta = document.createElement('textarea');
  ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
  document.body.appendChild(ta); ta.select(); document.execCommand('copy'); document.body.removeChild(ta);
  playSfx('chime'); showToast(msg, 'success');
}

function showToast(msg, type = 'info') {
  const stack = document.getElementById('toast-stack');
  const t = document.createElement('div');
  t.className = `pointer-events-auto glass-modal ${type === 'success' ? 'border-emerald-500/45' : 'border-accent/45'} rounded-2xl px-4 py-3 text-xs text-white shadow-2xl`;
  t.textContent = msg;
  stack.appendChild(t);
  if (window.gsap) gsap.fromTo(t, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.3 });
  setTimeout(() => t.remove(), 4000);
}

window.addEventListener('DOMContentLoaded', () => {
  resizeEmberCanvas();
  startEmberLoop();
  applyBlurMode();
  syncQuickProfileInputs();
  updateVotesBadge();
  setGame(state.game || 'beacon', true);

  if (state.focusOpen && GAMES_CONFIG[state.game]?.status === 'live') {
    openFocusStage(state.activeIndex || 0, true);
  }
});
