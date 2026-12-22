/* =====================================================================
   AEGIS COMMAND OS V9 — LAST BEACON LIVING OCEAN EDITION (js/app.js)
   Silent Strategic Tool • Living Ocean Canvas • GSAP Pan & Zoom
   Bottom Sheet Drawer • Water Dive Bubbles • 4 RTL PNG Card Templates
   ===================================================================== */
'use strict';

const {
  ASSETS,
  VERIFIED_SEASONAL_POINTS,
  TROOP_EVENT_PRESETS,
  STAR_STEPS,
  JOINER_HERO_TIERS,
  GEN_PRIORITIES,
  DEFAULT_UPGRADE_REF,
  DAILY_DIRECTIVES,
  GAMES_CONFIG,
  estimateDaysFromDistrict,
  inferGenFromAge,
  inferGenFromDistrict
} = window.AEGIS_DATA;

// ---------------------------------------------------------------------
// 1. AUTO-SAVE STATE ENGINE (localStorage: aegis_v9_state)
// ---------------------------------------------------------------------
const STORAGE_STATE = 'aegis_v9_state';
const STORAGE_VOTES = 'aegis_v9_votes';

function createDefaultState() {
  return {
    game: 'beacon',
    stateNum: '402',
    districtAgeDays: 85,
    allianceTag: 'TAG',
    manualGen: null, // null => auto-inferred from districtAgeDays (<45 G1, >=45 G2, >=135 G3, >=225 G4)

    sheetOpen: false,
    sheetExpanded: false,
    activeStationId: 'rally_sync',
    focusedTarget: { type: 'building', label: 'المبنى', x: 50, y: 48 },

    // Station 1: Rally Stage
    rallyTargetType: 'المبنى',
    rallyLeaders: [
      { id: 1, name: 'فريق ألفا', march: 48, offset: 0 },
      { id: 2, name: 'فريق برافو', march: 39, offset: 0 },
      { id: 3, name: 'فريق تشارلي', march: 31, offset: 1 }
    ],
    rallyNextId: 4,
    selectedRallyLeaderId: 1,

    // Station 2: Joiner Heroes Filter
    joinerTierFilter: 'ALL',

    // Station 3: Troop Training & Promotion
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
      state: { enabled: false, pct: 20, label: 'بوف منصب / المقاطعة' },
      alliance: { enabled: false, pct: 15, label: 'بوف التحالف' },
      eventVip: { enabled: false, pct: 10, label: 'بوف الفعالية / VIP' }
    },

    // Station 4: Hero Wheel & Shards
    wheelGoalMode: 'gems_to_spins',
    wheelCurrentGems: 135000,
    wheelSpinCost: 1500,
    wheelTargetSpins: 120,
    compareServerGen: 'G2',
    compareRole: 'shielder',
    starFrom: 0,
    starTo: 5,
    starOwnedShards: 85,
    starIncludeUnlock: true, // true => 1,075 total (1,065 + 10 unlock)

    // Station 5: Alliance Card Studio (4 Ready Templates)
    cardStudio: {
      template: 'events', // 'events' | 'joiners' | 'priorities' | 'upgrades'
      eventStyle: 'visual', // 'visual' | 'direct' | 'detailed'
      allianceName: '[TAG] قيادة المنارة',
      serverNum: '402',
      dateRange: '22 – 28 ديسمبر 2026',
      rows: GAMES_CONFIG.beacon.defaultEvents.map(e => ({ ...e })),
      upgradeRows: DEFAULT_UPGRADE_REF.map(r => ({ ...r }))
    }
  };
}

function loadPersistedState() {
  const defaults = createDefaultState();
  try {
    const raw = localStorage.getItem(STORAGE_STATE);
    if (!raw) return defaults;
    const p = JSON.parse(raw);
    return {
      ...defaults,
      ...p,
      focusedTarget: { ...defaults.focusedTarget, ...(p.focusedTarget || {}) },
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
      cardStudio: {
        ...defaults.cardStudio,
        ...(p.cardStudio || {}),
        rows: Array.isArray(p.cardStudio?.rows) && p.cardStudio.rows.length === 7
          ? p.cardStudio.rows
          : defaults.cardStudio.rows,
        upgradeRows: Array.isArray(p.cardStudio?.upgradeRows) && p.cardStudio.upgradeRows.length > 0
          ? p.cardStudio.upgradeRows
          : defaults.cardStudio.upgradeRows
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
  reducedMotion: window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  oceanRafId: null,
  heroRafId: null,
  rallyTimerRunning: false,
  rallyElapsed: -3,
  rallyTimerRef: null,
  rallySimTween: null,
  rallySimTime: null,
  rallySimShock: 0,
  stageRipples: [],
  wheelRotation: 0,
  wheelSpinTween: null,
  numCache: {},
  indPrev: {},
  mouseTargetX: 0,
  mouseTargetY: 0,
  mouseX: 0,
  mouseY: 0,
  diveLock: false,
  loopObserver: null,
  votes: (() => { try { return JSON.parse(localStorage.getItem(STORAGE_VOTES) || '{}'); } catch { return {}; } })()
};

let state = loadPersistedState();

function autoSave() {
  try {
    localStorage.setItem(STORAGE_STATE, JSON.stringify(state));
    const dot = document.getElementById('autosave-dot');
    if (dot && window.gsap && !runtime.reducedMotion) {
      gsap.fromTo(dot, { scale: 1.75 }, { scale: 1, duration: 0.4, ease: 'power2.out' });
    }
  } catch {}
}

function resetAllSavedSession() {
  stopRallyLoops(true);
  try { localStorage.removeItem(STORAGE_STATE); } catch {}
  state = createDefaultState();
  autoSave();
  closeBottomSheet(true);
  syncTopEntryInputs();
  setGame('beacon', true);
  showToast('تمت إعادة ضبط جميع الإعدادات للافتراضي.', 'info');
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

// ---------------------------------------------------------------------
// 2. FULL-VIEWPORT LIVING OCEAN CANVAS (WAVES + CAUSTICS + SILHOUETTES)
// ---------------------------------------------------------------------
const oceanCanvas = document.getElementById('ocean-canvas');
const oceanCtx = oceanCanvas ? oceanCanvas.getContext('2d') : null;
const oceanBackdropEl = document.querySelector('.ocean-backdrop');

let oceanSilhouettes = [];
let oceanMotes = [];
let oceanCaustics = [];

function initOceanEntities(W, H) {
  oceanCaustics = [
    { bx: 0.24, by: 0.26, rx: 0.32, ry: 0.16, sx: 0.00032, sy: 0.00024, ph: 0.5, tone: 'cyan', a: 0.09 },
    { bx: 0.74, by: 0.34, rx: 0.36, ry: 0.18, sx: 0.00025, sy: 0.0003, ph: 2.1, tone: 'cyan', a: 0.075 },
    { bx: 0.52, by: 0.72, rx: 0.4, ry: 0.19, sx: 0.00022, sy: 0.00018, ph: 4.0, tone: 'amber', a: 0.045 }
  ];

  oceanSilhouettes = [
    { x: W * 0.15, y: H * 0.64, speed: 0.22, size: 68, phase: 0.2, alpha: 0.085 },
    { x: W * 0.78, y: H * 0.36, speed: -0.17, size: 52, phase: 2.4, alpha: 0.07 },
    { x: W * 0.45, y: H * 0.82, speed: 0.14, size: 84, phase: 4.1, alpha: 0.06 }
  ];

  const count = W < 768 ? 18 : 34;
  oceanMotes = [];
  for (let i = 0; i < count; i++) {
    const z = 0.4 + Math.random() * 0.6;
    oceanMotes.push({
      x: Math.random() * W,
      y: Math.random() * H,
      z,
      r: (Math.random() * 1.8 + 0.7) * z,
      vy: -(Math.random() * 0.22 + 0.06) * z,
      vx: (Math.random() - 0.5) * 0.12,
      alpha: 0.14 + Math.random() * 0.28,
      phase: Math.random() * Math.PI * 2
    });
  }
}

function resizeOceanCanvas() {
  if (!oceanCanvas) return;
  const W = window.innerWidth;
  const H = window.innerHeight;
  oceanCanvas.width = W;
  oceanCanvas.height = H;
  if (!oceanSilhouettes.length) initOceanEntities(W, H);
  if (runtime.reducedMotion) drawOceanFrame(performance.now());
}

function drawAbstractSilhouette(ctx, s, now, W) {
  ctx.save();
  const sway = Math.sin(now * 0.0009 + s.phase) * 9;
  const dir = s.speed >= 0 ? 1 : -1;
  ctx.translate(s.x - runtime.mouseX * 16, s.y + sway - runtime.mouseY * 12);
  ctx.scale(dir, 1);

  // Smooth abstract manta/deep-sea shadow (purely geometric Bézier curves)
  const sz = s.size;
  const wing = Math.sin(now * 0.0018 + s.phase) * (sz * 0.12);
  ctx.beginPath();
  ctx.moveTo(sz * 0.65, 0);
  ctx.bezierCurveTo(sz * 0.25, -sz * 0.55 - wing, -sz * 0.2, -sz * 0.35 - wing, -sz * 0.55, -sz * 0.06);
  ctx.lineTo(-sz * 1.05, 0);
  ctx.lineTo(-sz * 0.55, sz * 0.06);
  ctx.bezierCurveTo(-sz * 0.2, sz * 0.35 + wing, sz * 0.25, sz * 0.55 + wing, sz * 0.65, 0);
  ctx.closePath();

  const grad = ctx.createLinearGradient(-sz, 0, sz * 0.65, 0);
  grad.addColorStop(0, 'rgba(2, 10, 24, 0)');
  grad.addColorStop(0.5, `rgba(12, 54, 88, ${s.alpha})`);
  grad.addColorStop(1, `rgba(56, 189, 248, ${(s.alpha * 0.65).toFixed(3)})`);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.restore();

  if (!runtime.reducedMotion) {
    s.x += s.speed;
    if (s.speed > 0 && s.x > W + sz * 1.4) s.x = -sz * 1.4;
    if (s.speed < 0 && s.x < -sz * 1.4) s.x = W + sz * 1.4;
  }
}

function drawOceanFrame(now = 0) {
  if (!oceanCtx || !oceanCanvas) return;
  const W = oceanCanvas.width;
  const H = oceanCanvas.height;
  oceanCtx.clearRect(0, 0, W, H);

  runtime.mouseX += (runtime.mouseTargetX - runtime.mouseX) * 0.04;
  runtime.mouseY += (runtime.mouseTargetY - runtime.mouseY) * 0.04;

  if (oceanBackdropEl && !runtime.reducedMotion) {
    oceanBackdropEl.style.transform = `translate3d(${(-runtime.mouseX * 12).toFixed(2)}px, ${(-runtime.mouseY * 9).toFixed(2)}px, 0)`;
  }

  // 1. Layered Luminous Ocean Caustics
  const baseDim = Math.max(W, H);
  for (const c of oceanCaustics) {
    const cx = W * c.bx + Math.sin(now * c.sx + c.ph) * (W * 0.065) - runtime.mouseX * 16;
    const cy = H * c.by + Math.cos(now * c.sy + c.ph) * (H * 0.045) - runtime.mouseY * 12;
    const r = baseDim * c.rx;
    const g = oceanCtx.createRadialGradient(cx, cy, 0, cx, cy, r);
    const col = c.tone === 'amber' ? '245,158,11' : '56,189,248';
    g.addColorStop(0, `rgba(${col},${c.a})`);
    g.addColorStop(0.55, `rgba(${col},${(c.a * 0.35).toFixed(3)})`);
    g.addColorStop(1, `rgba(${col},0)`);
    oceanCtx.fillStyle = g;
    oceanCtx.fillRect(cx - r, cy - r, r * 2, r * 2);
  }

  // 2. Abstract Underwater Silhouettes Gliding Slowly Below Surface
  for (const s of oceanSilhouettes) {
    drawAbstractSilhouette(oceanCtx, s, now, W);
  }

  // 3. Soft Animated Ocean Wave Ribbons
  const waveConfigs = [
    { yFrac: 0.28, amp: 14, freq: 0.0022, speed: 0.00055, alpha: 0.08 },
    { yFrac: 0.56, amp: 18, freq: 0.0017, speed: -0.00042, alpha: 0.07 },
    { yFrac: 0.80, amp: 12, freq: 0.0026, speed: 0.00048, alpha: 0.06 }
  ];
  for (const w of waveConfigs) {
    oceanCtx.beginPath();
    const baseY = H * w.yFrac - runtime.mouseY * 8;
    for (let x = 0; x <= W; x += 28) {
      const y = baseY + Math.sin(x * w.freq + now * w.speed) * w.amp + Math.cos(x * w.freq * 0.6 - now * w.speed * 0.8) * (w.amp * 0.45);
      if (x === 0) oceanCtx.moveTo(x, y);
      else oceanCtx.lineTo(x, y);
    }
    oceanCtx.strokeStyle = `rgba(125, 211, 252, ${w.alpha})`;
    oceanCtx.lineWidth = 1.4;
    oceanCtx.stroke();
  }

  // 4. Gentle Rising Micro-Bubbles / Sea Plankton
  for (const m of oceanMotes) {
    if (!runtime.reducedMotion) {
      m.y += m.vy;
      m.x += m.vx + Math.sin(now * 0.0007 + m.phase) * 0.08;
    }
    if (m.y < -10) { m.y = H + 10; m.x = Math.random() * W; }
    if (m.x < -10) m.x = W + 10;
    if (m.x > W + 10) m.x = -10;

    const px = m.x - runtime.mouseX * 20 * m.z;
    const py = m.y - runtime.mouseY * 14 * m.z;
    const twinkle = 0.65 + 0.35 * Math.sin(now * 0.0014 + m.phase);

    oceanCtx.beginPath();
    oceanCtx.arc(px, py, m.r, 0, Math.PI * 2);
    oceanCtx.fillStyle = `rgba(186, 230, 253, ${(m.alpha * twinkle).toFixed(3)})`;
    oceanCtx.fill();
  }
}

function animateOcean(now = 0) {
  if (document.hidden || runtime.reducedMotion) {
    runtime.oceanRafId = null;
    return;
  }
  drawOceanFrame(now);
  runtime.oceanRafId = requestAnimationFrame(animateOcean);
}

function startOceanLoop() {
  if (runtime.oceanRafId || document.hidden) return;
  if (runtime.reducedMotion) {
    drawOceanFrame(performance.now());
    return;
  }
  runtime.oceanRafId = requestAnimationFrame(animateOcean);
}

function stopOceanLoop() {
  if (runtime.oceanRafId) {
    cancelAnimationFrame(runtime.oceanRafId);
    runtime.oceanRafId = null;
  }
}

// Visibilitychange pauses all loops cleanly
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    stopOceanLoop();
    stopHeroBuildingLoop();
    pauseAllLoopVideos();
  } else {
    startOceanLoop();
    if (GAMES_CONFIG[state.game]?.status === 'live') startHeroBuildingLoop();
  }
});

window.addEventListener('pointermove', e => {
  if (e.pointerType !== 'mouse' || runtime.reducedMotion) return;
  runtime.mouseTargetX = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
  runtime.mouseTargetY = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
}, { passive: true });

window.addEventListener('resize', () => {
  resizeOceanCanvas();
  updateSlidingIndicator('game-switcher-bar', 'game-switcher-indicator', `[data-game-pill="${state.game}"]`, true);
});

// ---------------------------------------------------------------------
// 3. WATER DIVE & RISING BUBBLES TRANSITION (~550ms, TRANSFORM/OPACITY)
// ---------------------------------------------------------------------
function triggerWaterDiveTransition(onMidpoint) {
  const game = GAMES_CONFIG[state.game];
  const overlay = document.getElementById('ocean-dive-transition');
  if (!overlay || runtime.reducedMotion || game?.transitionType !== 'water-bubbles') {
    if (typeof onMidpoint === 'function') onMidpoint();
    return;
  }
  if (runtime.diveLock) {
    if (typeof onMidpoint === 'function') onMidpoint();
    return;
  }
  runtime.diveLock = true;
  overlay.classList.remove('is-diving');
  void overlay.offsetWidth; // trigger reflow for clean restart
  overlay.classList.add('is-diving');

  setTimeout(() => {
    if (typeof onMidpoint === 'function') onMidpoint();
  }, 190);

  setTimeout(() => {
    overlay.classList.remove('is-diving');
    runtime.diveLock = false;
  }, 560);
}

// ---------------------------------------------------------------------
// 4. GSAP PAN & ZOOM CAMERA + BOTTOM SHEET DRAWER
// ---------------------------------------------------------------------
function applyCameraPanZoom(spotX = 50, spotY = 48, isOpen = true, instant = false) {
  const rig = document.getElementById('ocean-camera-rig');
  document.documentElement.style.setProperty('--spot-x', `${spotX}%`);
  document.documentElement.style.setProperty('--spot-y', `${Math.max(22, Math.min(48, spotY - 12))}%`);
  if (!rig) return;

  const isMobile = window.innerWidth < 640;
  const zoomScale = isOpen ? (isMobile ? 1.15 : 1.24) : 1;
  // Pan horizontally toward target and lift target into upper ~58% above bottom sheet
  const panX = isOpen ? (50 - spotX) * (isMobile ? 2.4 : 4.2) : 0;
  const panY = isOpen ? (isMobile ? -78 : -96) + (50 - spotY) * 1.4 : 0;

  if (!window.gsap || runtime.reducedMotion || instant) {
    rig.style.transform = isOpen
      ? `translate3d(${panX}px, ${panY}px, 0) scale(${zoomScale})`
      : 'translate3d(0px, 0px, 0) scale(1)';
    return;
  }

  gsap.to(rig, {
    x: panX,
    y: panY,
    scale: zoomScale,
    duration: 0.62,
    ease: 'power3.out',
    overwrite: 'auto'
  });
}

function focusCameraOnTarget(type, label, spotX = 50, spotY = 48, leaderId = null) {
  if (type === 'building' || type === 'tower' || type === 'fortress') {
    state.rallyTargetType = label;
  }
  if (leaderId !== null) {
    state.selectedRallyLeaderId = leaderId;
  }
  state.focusedTarget = { type, label, x: spotX, y: spotY };
  const wasOpen = state.sheetOpen;
  const prevStation = state.activeStationId;
  state.activeStationId = 'rally_sync';
  state.sheetOpen = true;
  autoSave();

  const cv = document.getElementById('hero-building-canvas');
  if (cv) spawnStageRipple(cv.width * (spotX / 100), cv.height * (spotY / 100), '56, 189, 248', 135);

  const runOpen = () => {
    document.body.classList.add('sheet-open');
    document.body.classList.toggle('sheet-expanded', !!state.sheetExpanded);
    document.getElementById('bottom-sheet-drawer')?.setAttribute('aria-hidden', 'false');
    applyCameraPanZoom(spotX, spotY, true);
    renderBottomSheet();
    updateFloatingStationHighlights();
  };

  if (wasOpen && prevStation !== 'rally_sync') {
    triggerWaterDiveTransition(runOpen);
  } else {
    runOpen();
  }
}

function openStation(stationId, instant = false) {
  const stations = GAMES_CONFIG[state.game]?.stations || [];
  const st = stations.find(s => s.id === stationId) || stations[0];
  if (!st) return;

  const shouldDive = !instant && (state.sheetOpen && state.activeStationId !== st.id || !state.sheetOpen);
  const spot = st.focusSpot || { x: 50, y: 48 };

  const applyOpen = () => {
    state.activeStationId = st.id;
    state.sheetOpen = true;
    state.focusedTarget = { type: 'station', label: st.shortTitle, x: spot.x, y: spot.y };
    autoSave();
    document.body.classList.add('sheet-open');
    document.body.classList.toggle('sheet-expanded', !!state.sheetExpanded);
    document.getElementById('bottom-sheet-drawer')?.setAttribute('aria-hidden', 'false');
    applyCameraPanZoom(spot.x, spot.y, true, instant);
    renderBottomSheet();
    updateFloatingStationHighlights();
  };

  if (shouldDive) triggerWaterDiveTransition(applyOpen);
  else applyOpen();
}

function closeBottomSheet(instant = false) {
  if (!state.sheetOpen && !document.body.classList.contains('sheet-open')) return;
  state.sheetOpen = false;
  state.sheetExpanded = false;
  autoSave();
  document.body.classList.remove('sheet-open', 'sheet-expanded');
  document.getElementById('bottom-sheet-drawer')?.setAttribute('aria-hidden', 'true');
  const expBtn = document.getElementById('sheet-expand-btn');
  if (expBtn) expBtn.textContent = 'توسيع ⤢';
  applyCameraPanZoom(50, 48, false, instant);
  updateFloatingStationHighlights();
}

function toggleSheetExpand() {
  state.sheetExpanded = !state.sheetExpanded;
  autoSave();
  document.body.classList.toggle('sheet-expanded', state.sheetExpanded);
  const btn = document.getElementById('sheet-expand-btn');
  if (btn) btn.textContent = state.sheetExpanded ? 'عرض مدمج ⤡' : 'توسيع ⤢';
}

function handleOceanBackdropClick(e) {
  if (!state.sheetOpen) return;
  // Clicking empty ocean area outside the building stage closes the drawer smoothly
  if (e.target.id === 'ocean-camera-viewport' || e.target.id === 'ocean-camera-rig') {
    closeBottomSheet();
  }
}

window.addEventListener('keydown', e => {
  if (['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
  if (e.key === 'Escape') closeBottomSheet();
});

// ---------------------------------------------------------------------
// 5. SINGLE TOP ENTRY BAR (DISTRICT -> AUTO GEN BY AGE + LOCALSTORAGE)
// ---------------------------------------------------------------------
function getEffectiveGen() {
  return state.manualGen || inferGenFromDistrict(state.stateNum, state.districtAgeDays);
}

function getGenAgeLabel(gen) {
  if (gen === 'G1') return 'G1 • أقل من 45 يوماً';
  if (gen === 'G2') return 'G2 • 45–134 يوماً';
  if (gen === 'G3') return 'G3 • 135–224 يوماً';
  return 'G4 • 225+ يوماً';
}

function syncTopEntryInputs() {
  const distEl = document.getElementById('quick-district');
  const ageEl = document.getElementById('quick-age-days');
  const allEl = document.getElementById('quick-alliance');
  if (distEl) distEl.value = state.stateNum;
  if (ageEl) ageEl.value = state.districtAgeDays;
  if (allEl) allEl.value = state.allianceTag;
  renderTopGenBar();
}

function onDistrictInput(val) {
  state.stateNum = val.trim();
  state.cardStudio.serverNum = state.stateNum || '402';
  state.districtAgeDays = estimateDaysFromDistrict(state.stateNum);
  state.manualGen = null;
  state.compareServerGen = getEffectiveGen();
  const ageEl = document.getElementById('quick-age-days');
  if (ageEl) ageEl.value = state.districtAgeDays;
  autoSave();
  renderTopGenBar();
}

function onDistrictAgeInput(val) {
  const days = Math.max(1, parseInt(val, 10) || 1);
  state.districtAgeDays = days;
  state.manualGen = null;
  state.compareServerGen = inferGenFromAge(days);
  autoSave();
  renderTopGenBar();
}

function onQuickFieldChange(field, val) {
  state[field] = val.trim();
  if (field === 'allianceTag') {
    state.cardStudio.allianceName = `[${state.allianceTag || 'TAG'}] قيادة المنارة`;
  }
  autoSave();
}

function setManualGen(gen) {
  state.manualGen = gen;
  state.compareServerGen = gen;
  autoSave();
  renderTopGenBar();
}

function renderTopGenBar() {
  const gen = getEffectiveGen();
  const pillsBox = document.getElementById('gen-override-pills');
  const hintEl = document.getElementById('gen-age-hint');
  const dirPill = document.getElementById('stage-directive-pill');

  if (hintEl) hintEl.textContent = getGenAgeLabel(gen);
  if (pillsBox) {
    pillsBox.innerHTML = ['G1', 'G2', 'G3', 'G4'].map(g => `
      <button type="button" onclick="setManualGen('${g}')" class="px-2 py-1 rounded-lg mono-num text-[11px] font-bold transition-all ${gen === g ? 'bg-sky-400 text-[#030A16] shadow-[0_0_12px_rgba(56,189,248,0.5)]' : 'bg-white/[0.04] text-slate-400 hover:text-white border border-white/[0.08]'}">${g}</button>
    `).join('');
  }
  if (dirPill) {
    const d = DAILY_DIRECTIVES[gen] || DAILY_DIRECTIVES.G2;
    dirPill.textContent = `توجيه ${gen}: ${d.doToday}`;
  }
}

// ---------------------------------------------------------------------
// 6. FLOATING 5 STATIONS + SILENT VIDEO LOOP READINESS (0 404 ERRORS)
// ---------------------------------------------------------------------
function renderFloatingStations() {
  const grid = document.getElementById('floating-stations-grid');
  const stations = GAMES_CONFIG[state.game]?.stations || [];
  if (!grid) return;

  grid.innerHTML = stations.map(st => {
    const active = state.sheetOpen && state.activeStationId === st.id;
    return `
      <article onclick="openStation('${st.id}')" data-station-card="${st.id}" class="station-card p-3 flex flex-col justify-between gap-2.5 group ${active ? 'is-active' : ''}">
        <div class="flex items-center justify-between text-[10px]">
          <span class="mono-num text-sky-300 font-bold">${st.num}</span>
          <span class="px-2 py-0.5 rounded-full bg-sky-500/15 text-sky-200 border border-sky-400/25 font-semibold">${st.shortTitle}</span>
        </div>
        <div class="media-loop-shell rounded-xl" data-loop-key="${st.id}">
          <img src="${st.thumb}" alt="${escapeHtml(st.title)}" class="station-thumb" />
        </div>
        <div>
          <h2 class="font-display text-xs sm:text-sm font-bold text-white group-hover:text-sky-300 transition-colors leading-snug">${st.shortTitle}</h2>
          <p class="text-[10px] text-slate-400 mt-0.5 leading-relaxed line-clamp-2">${st.subtitle}</p>
        </div>
      </article>
    `;
  }).join('');

  initVideoLoopControllers();
}

function updateFloatingStationHighlights() {
  document.querySelectorAll('[data-station-card]').forEach(el => {
    const isAct = state.sheetOpen && el.getAttribute('data-station-card') === state.activeStationId;
    el.classList.toggle('is-active', isAct);
  });
}

// Mounts silent autoplay/muted/loop/playsinline videos ONLY when ASSETS.loopsAvailable is enabled
// Keeps static images as instant fallback with zero 404 network errors
function initVideoLoopControllers() {
  if (!ASSETS.loopsAvailable || runtime.reducedMotion) return;
  const shells = document.querySelectorAll('.media-loop-shell[data-loop-key]');
  const isTouch = window.matchMedia('(hover: none)').matches;

  const ensureVideo = shell => {
    let vid = shell.querySelector('video.loop-video-el');
    if (vid) return vid;
    const key = shell.getAttribute('data-loop-key');
    const cfg = ASSETS.loops[key];
    if (!cfg) return null;
    vid = document.createElement('video');
    vid.className = 'loop-video-el';
    vid.muted = true;
    vid.loop = true;
    vid.playsInline = true;
    vid.autoplay = true;
    vid.preload = 'none';
    const srcMp4 = document.createElement('source');
    srcMp4.src = cfg.mp4;
    srcMp4.type = 'video/mp4';
    const srcWebm = document.createElement('source');
    srcWebm.src = cfg.webm;
    srcWebm.type = 'video/webm';
    vid.appendChild(srcWebm);
    vid.appendChild(srcMp4);
    vid.addEventListener('playing', () => vid.classList.add('is-playing'));
    vid.addEventListener('error', () => vid.remove());
    shell.appendChild(vid);
    return vid;
  };

  if (runtime.loopObserver) runtime.loopObserver.disconnect();
  if (isTouch && 'IntersectionObserver' in window) {
    runtime.loopObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        const vid = ensureVideo(entry.target);
        if (!vid) return;
        if (entry.isIntersecting && !document.hidden) vid.play().catch(() => {});
        else { vid.pause(); vid.classList.remove('is-playing'); }
      });
    }, { threshold: 0.55 });
    shells.forEach(s => runtime.loopObserver.observe(s));
  } else {
    shells.forEach(shell => {
      const card = shell.closest('.station-card') || shell;
      card.addEventListener('pointerenter', () => {
        const vid = ensureVideo(shell);
        if (vid && !document.hidden) vid.play().catch(() => {});
      });
      card.addEventListener('pointerleave', () => {
        const vid = shell.querySelector('video.loop-video-el');
        if (vid) { vid.pause(); vid.classList.remove('is-playing'); }
      });
    });
  }
}

function pauseAllLoopVideos() {
  document.querySelectorAll('video.loop-video-el').forEach(v => {
    v.pause();
    v.classList.remove('is-playing');
  });
}

// ---------------------------------------------------------------------
// 7. HERO BUILDING RADAR & RALLY TRAJECTORY CANVAS
// ---------------------------------------------------------------------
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

function getLeaderPositions(W, H, rows) {
  const cx = W / 2, cy = H * 0.52;
  const rx = W * 0.34, ry = H * 0.27;
  return rows.map((r, i) => {
    const angle = -Math.PI / 2 + (i * Math.PI * 2) / Math.max(1, rows.length);
    return { ...r, order: i + 1, x: cx + Math.cos(angle) * rx, y: cy + Math.sin(angle) * ry };
  });
}

function spawnStageRipple(x, y, rgb = '56, 189, 248', maxR = 110) {
  runtime.stageRipples.push({ x, y, rgb, maxR, born: performance.now(), dur: 900 });
  if (runtime.stageRipples.length > 10) runtime.stageRipples.shift();
}

function handleHeroBuildingClick(e) {
  const cv = document.getElementById('hero-building-canvas');
  if (!cv) return;
  const rect = cv.getBoundingClientRect();
  const mx = (e.clientX - rect.left) * (cv.width / rect.width);
  const my = (e.clientY - rect.top) * (cv.height / rect.height);
  const { rows } = computeRallySchedule();

  for (const n of getLeaderPositions(cv.width, cv.height, rows)) {
    if (Math.hypot(mx - n.x, my - n.y) < 34) {
      focusCameraOnTarget('leader', n.name, (n.x / cv.width) * 100, (n.y / cv.height) * 100, n.id);
      return;
    }
  }
  // Clicking the center Building area zooms onto the Building
  focusCameraOnTarget('building', state.rallyTargetType || 'المبنى', 50, 48);
}

function drawHeroBuildingOverlay(shockProgress = 0, now = performance.now()) {
  const cv = document.getElementById('hero-building-canvas');
  if (!cv) return;
  const ctx = cv.getContext('2d');
  const W = cv.width, H = cv.height, cx = W / 2, cy = H * 0.52;
  const { rows } = computeRallySchedule();
  const nodes = getLeaderPositions(W, H, rows);

  ctx.clearRect(0, 0, W, H);
  ctx.save();
  ctx.direction = 'rtl';

  // 1. Pulsing Maritime Shield Dome
  const pulse = 0.5 + 0.5 * Math.sin(now * 0.0022);
  const domeR = 58 + pulse * 10;
  const domeGrad = ctx.createRadialGradient(cx, cy, 10, cx, cy, domeR + 30);
  domeGrad.addColorStop(0, `rgba(56, 189, 248, ${(0.20 + pulse * 0.1).toFixed(3)})`);
  domeGrad.addColorStop(0.65, `rgba(56, 189, 248, ${(0.08 + pulse * 0.05).toFixed(3)})`);
  domeGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
  ctx.fillStyle = domeGrad;
  ctx.beginPath(); ctx.arc(cx, cy, domeR + 30, 0, Math.PI * 2); ctx.fill();

  ctx.beginPath(); ctx.arc(cx, cy, domeR, 0, Math.PI * 2);
  ctx.strokeStyle = `rgba(125, 211, 252, ${(0.24 + pulse * 0.22).toFixed(3)})`;
  ctx.lineWidth = 1.6; ctx.stroke();

  // 2. Rotating Radar Sweep
  ctx.save();
  [102, 158].forEach(r => {
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.09)'; ctx.lineWidth = 1; ctx.stroke();
  });
  const sweepAngle = (now * 0.0006) % (Math.PI * 2);
  ctx.translate(cx, cy);
  ctx.rotate(sweepAngle);
  const wedgeGrad = ctx.createRadialGradient(0, 0, 8, 0, 0, 175);
  wedgeGrad.addColorStop(0, 'rgba(56, 189, 248, 0.22)');
  wedgeGrad.addColorStop(0.65, 'rgba(56, 189, 248, 0.06)');
  wedgeGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 175, -0.72, 0); ctx.closePath();
  ctx.fillStyle = wedgeGrad; ctx.fill();
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(170, 0);
  ctx.strokeStyle = 'rgba(186, 230, 253, 0.42)'; ctx.lineWidth = 1.4; ctx.stroke();
  ctx.restore();

  // 3. Sonar Ripples
  runtime.stageRipples = runtime.stageRipples.filter(rp => (now - rp.born) < rp.dur);
  for (const rp of runtime.stageRipples) {
    const p = Math.min(1, (now - rp.born) / rp.dur);
    const rr = 14 + (1 - Math.pow(1 - p, 3)) * rp.maxR;
    ctx.beginPath(); ctx.arc(rp.x, rp.y, rr, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(${rp.rgb}, ${((1 - p) * 0.72).toFixed(3)})`;
    ctx.lineWidth = 2.4 * (1 - p) + 0.5; ctx.stroke();
  }

  // 4. Rally Leader Nodes & Live Army Vectors
  const playTime = runtime.rallySimTime !== null
    ? runtime.rallySimTime
    : (runtime.rallyTimerRunning && runtime.rallyElapsed >= 0 ? runtime.rallyElapsed : null);

  nodes.forEach(n => {
    const isSel = n.id === state.selectedRallyLeaderId;
    ctx.beginPath(); ctx.moveTo(n.x, n.y); ctx.lineTo(cx, cy);
    ctx.strokeStyle = isSel ? 'rgba(56, 189, 248, 0.92)' : 'rgba(245, 158, 11, 0.52)';
    ctx.lineWidth = isSel ? 3 : 1.6;
    ctx.setLineDash(isSel ? [] : [6, 5]); ctx.stroke(); ctx.setLineDash([]);

    // March pill
    const mx = (n.x + cx) / 2, my = (n.y + cy) / 2;
    drawRoundedRect(ctx, mx - 22, my - 10, 44, 20, 8);
    ctx.fillStyle = isSel ? 'rgba(56, 189, 248, 0.28)' : 'rgba(3, 10, 22, 0.85)'; ctx.fill();
    ctx.strokeStyle = isSel ? '#38BDF8' : 'rgba(245, 158, 11, 0.55)'; ctx.lineWidth = 1; ctx.stroke();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '700 11px "JetBrains Mono", sans-serif'; ctx.fillStyle = isSel ? '#E0F2FE' : '#FBBF24';
    ctx.fillText(`${n.march}s`, mx, my + 0.5);

    // Moving arrow during simulation / timer
    if (playTime !== null && playTime >= n.launchAt && playTime <= n.impactAt) {
      const f = Math.min(1, Math.max(0, (playTime - n.launchAt) / Math.max(1, n.march)));
      const ax = n.x + (cx - n.x) * f, ay = n.y + (cy - n.y) * f;
      const ang = Math.atan2(cy - n.y, cx - n.x);
      ctx.save(); ctx.translate(ax, ay); ctx.rotate(ang);
      ctx.shadowBlur = 12; ctx.shadowColor = isSel ? '#38BDF8' : '#F59E0B';
      ctx.fillStyle = isSel ? '#38BDF8' : '#FBBF24';
      ctx.beginPath(); ctx.moveTo(11, 0); ctx.lineTo(-6, -6); ctx.lineTo(-3, 0); ctx.lineTo(-6, 6); ctx.closePath(); ctx.fill();
      ctx.restore();
    }

    // Leader Node Circle
    ctx.beginPath(); ctx.arc(n.x, n.y, 16, 0, Math.PI * 2);
    ctx.fillStyle = isSel ? '#082F49' : 'rgba(4, 12, 24, 0.92)'; ctx.fill();
    ctx.strokeStyle = isSel ? '#38BDF8' : '#F59E0B'; ctx.lineWidth = isSel ? 2.6 : 1.7; ctx.stroke();
    ctx.font = '700 11px "JetBrains Mono", sans-serif'; ctx.fillStyle = '#FFFFFF';
    ctx.fillText(`#${n.order}`, n.x, n.y + 0.5);

    const ly = n.y < cy ? n.y - 24 : n.y + 25;
    ctx.font = '700 12px "Cairo", sans-serif'; ctx.fillStyle = isSel ? '#7DD3FC' : '#F8FAFC';
    ctx.fillText(truncateCanvasText(ctx, n.name || `القائد ${n.order}`, 110), n.x, ly);
  });

  // 5. Impact Shockwave
  if (shockProgress > 0 && shockProgress < 1) {
    ctx.beginPath(); ctx.arc(cx, cy, 28 + shockProgress * 135, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(251, 191, 36, ${(1 - shockProgress).toFixed(2)})`;
    ctx.lineWidth = 4 * (1 - shockProgress); ctx.stroke();
  }

  ctx.restore();
}

function startHeroBuildingLoop() {
  stopHeroBuildingLoop();
  const cv = document.getElementById('hero-building-canvas');
  if (!cv) return;
  if (runtime.reducedMotion) {
    drawHeroBuildingOverlay(0, performance.now());
    return;
  }
  const tick = ts => {
    if (document.hidden || !document.getElementById('hero-building-canvas')) {
      runtime.heroRafId = null;
      return;
    }
    drawHeroBuildingOverlay(runtime.rallySimShock || 0, ts);
    runtime.heroRafId = requestAnimationFrame(tick);
  };
  runtime.heroRafId = requestAnimationFrame(tick);
}

function stopHeroBuildingLoop() {
  if (runtime.heroRafId) {
    cancelAnimationFrame(runtime.heroRafId);
    runtime.heroRafId = null;
  }
}

// ---------------------------------------------------------------------
// 8. BOTTOM SHEET RENDERER (5 STATIONS)
// ---------------------------------------------------------------------
function renderBottomSheet() {
  const stations = GAMES_CONFIG[state.game]?.stations || [];
  const st = stations.find(s => s.id === state.activeStationId) || stations[0];
  if (!st) return;

  const numEl = document.getElementById('sheet-station-num');
  const titleEl = document.getElementById('sheet-station-title');
  const tabsEl = document.getElementById('sheet-station-tabs');
  const bodyEl = document.getElementById('sheet-body');

  if (numEl) numEl.textContent = st.num;
  if (titleEl) titleEl.textContent = st.title;

  if (tabsEl) {
    tabsEl.innerHTML = stations.map(s => `
      <button type="button" onclick="openStation('${s.id}')" class="px-3 py-1.5 rounded-full text-[11px] font-bold whitespace-nowrap transition-all shrink-0 ${s.id === st.id ? 'bg-sky-400 text-[#030A16]' : 'bg-white/[0.04] text-slate-300 hover:text-white border border-white/[0.09]'}">
        ${s.shortTitle}
      </button>
    `).join('');
  }

  if (!bodyEl) return;
  bodyEl.scrollTop = 0;

  if (st.id === 'rally_sync') {
    bodyEl.innerHTML = renderRallySheet();
    updateRallyResultsDOM();
  } else if (st.id === 'joiner_heroes') {
    bodyEl.innerHTML = renderJoinerHeroesSheet();
  } else if (st.id === 'troop_calc') {
    bodyEl.innerHTML = renderTroopCalcSheet();
    updateTroopCalcDOM();
  } else if (st.id === 'hero_wheel') {
    bodyEl.innerHTML = renderHeroWheelSheet();
    updateHeroWheelViewDOM(false);
  } else if (st.id === 'event_card') {
    bodyEl.innerHTML = renderCardStudioSheet();
    drawAllianceCardCanvas();
  }
}

// =====================================================================
// STATION 1: RALLY STAGE SHEET (HORIZONTAL QUICK CARDS + LIVE NUMBERS)
// =====================================================================
function renderRallySheet() {
  const { impactBase, maxImpact, rows } = computeRallySchedule();
  const targets = [
    { label: 'المبنى', icon: '🏛️', x: 50, y: 48 },
    { label: 'برج الدفاع', icon: '🗼', x: 24, y: 38 },
    { label: 'الحصن', icon: '⚓', x: 76, y: 38 }
  ];

  return `
    <div class="space-y-3.5">
      <!-- Horizontal Quick-Select Targets + Instant Numbers + Simulate CTA -->
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          ${targets.map(t => `
            <button type="button" onclick="focusCameraOnTarget('building', '${t.label}', ${t.x}, ${t.y})" class="px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap border transition-all ${state.rallyTargetType === t.label ? 'bg-amber-500/20 border-amber-400 text-amber-200' : 'bg-white/[0.04] border-white/[0.09] text-slate-300 hover:text-white'}">
              ${t.icon} ${t.label}
            </button>
          `).join('')}
        </div>

        <div class="flex items-center gap-1.5">
          <button type="button" onclick="toggleRallySimulation()" id="rally-sim-btn" class="btn-ocean px-3.5 py-2 rounded-xl text-xs flex items-center gap-1.5">
            <span>⚡</span><span>محاكاة الإطلاق</span>
          </button>
          <button type="button" onclick="toggleRallyTimer()" id="rally-timer-btn" class="px-3 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.09] text-xs font-bold text-white">
            ${runtime.rallyTimerRunning ? 'إيقاف ⏹' : 'عدّ حي ▶'}
          </button>
          <button type="button" onclick="resetRallyTimer()" class="px-2.5 py-2 rounded-xl bg-white/[0.04] border border-white/[0.09] text-xs text-slate-300">↺</button>
        </div>
      </div>

      <!-- Instant Numbers Strip -->
      <div class="grid grid-cols-3 gap-2 text-center">
        <div class="p-2.5 rounded-xl bg-white/[0.03] border border-white/[0.09]">
          <span class="text-[10px] text-slate-400 block">وقت الاصطدام</span>
          <strong id="rally-clock-display" class="mono-num text-sm text-sky-300">T+${impactBase}s</strong>
        </div>
        <div class="p-2.5 rounded-xl bg-white/[0.03] border border-white/[0.09]">
          <span class="text-[10px] text-slate-400 block">قادة الحشد</span>
          <strong class="mono-num text-sm text-white">${rows.length}</strong>
        </div>
        <div class="p-2.5 rounded-xl bg-amber-500/10 border border-amber-400/30">
          <span class="text-[10px] text-amber-200 block">الهدف النشط</span>
          <strong class="text-xs text-amber-300">${escapeHtml(state.rallyTargetType)}</strong>
        </div>
      </div>

      <!-- Mandatory Joiner Rule & Warning -->
      <div class="p-3 rounded-2xl bg-sky-500/[0.08] border border-sky-400/30 text-[11px] space-y-1 leading-relaxed">
        <p class="font-bold text-sky-200">🛡️ ${JOINER_HERO_TIERS.ruleText}</p>
        <p class="text-rose-300 font-semibold">⚠️ ${JOINER_HERO_TIERS.warningText}</p>
      </div>

      <!-- Leaders Editor -->
      <div class="flex items-center justify-between">
        <span class="text-xs font-bold text-slate-200">توقيت قادة الحشد</span>
        <button type="button" onclick="addRallyLeader()" class="px-3 py-1 rounded-xl bg-sky-500/15 border border-sky-400/35 text-sky-200 text-[11px] font-bold">+ إضافة قائد</button>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        ${state.rallyLeaders.map(l => {
          const isSel = state.selectedRallyLeaderId === l.id;
          return `
            <div onclick="selectRallyLeader(${l.id})" class="p-3 rounded-2xl border cursor-pointer space-y-2 transition-all ${isSel ? 'bg-sky-500/[0.1] border-sky-400/70' : 'bg-white/[0.03] border-white/[0.09] hover:border-white/20'}">
              <div class="flex items-center justify-between gap-2">
                <input type="text" value="${escapeHtml(l.name)}" onclick="event.stopPropagation()" oninput="updateRallyField(${l.id}, 'name', this.value)" class="aegis-input flex-1 rounded-lg px-2 py-1 text-xs" />
                <button type="button" onclick="event.stopPropagation(); removeRallyLeader(${l.id})" ${state.rallyLeaders.length <= 1 ? 'disabled' : ''} class="w-6 h-6 rounded-lg bg-rose-500/15 text-rose-300 text-xs disabled:opacity-30">✕</button>
              </div>
              <div class="grid grid-cols-2 gap-2">
                <div>
                  <span class="text-[10px] text-slate-400 block mb-1">المسير (ث)</span>
                  <div class="flex items-center gap-1">
                    <button type="button" onclick="event.stopPropagation(); stepRallyField(${l.id}, 'march', -1)" class="stepper-btn text-xs">-</button>
                    <input id="rally-march-${l.id}" type="number" min="1" value="${l.march}" onclick="event.stopPropagation()" oninput="updateRallyField(${l.id}, 'march', this.value)" class="aegis-input w-full rounded-lg px-1 py-1 text-xs mono-num text-center" />
                    <button type="button" onclick="event.stopPropagation(); stepRallyField(${l.id}, 'march', 1)" class="stepper-btn text-xs">+</button>
                  </div>
                </div>
                <div>
                  <span class="text-[10px] text-slate-400 block mb-1">فارق (+ث)</span>
                  <div class="flex items-center gap-1">
                    <button type="button" onclick="event.stopPropagation(); stepRallyField(${l.id}, 'offset', -1)" class="stepper-btn text-xs">-</button>
                    <input id="rally-offset-${l.id}" type="number" min="0" value="${l.offset}" onclick="event.stopPropagation()" oninput="updateRallyField(${l.id}, 'offset', this.value)" class="aegis-input w-full rounded-lg px-1 py-1 text-xs mono-num text-center" />
                    <button type="button" onclick="event.stopPropagation(); stepRallyField(${l.id}, 'offset', 1)" class="stepper-btn text-xs">+</button>
                  </div>
                </div>
              </div>
            </div>
          `;
        }).join('')}
      </div>

      <div id="rally-schedule-output" class="space-y-1.5"></div>

      <button type="button" onclick="copyRallyPlan()" class="btn-amber w-full py-2.5 rounded-xl text-xs">
        نسخ خطة الإطلاق للواتساب / ديسكورد
      </button>
    </div>
  `;
}

function selectRallyLeader(id) {
  state.selectedRallyLeaderId = id;
  autoSave();
  const cv = document.getElementById('hero-building-canvas');
  if (cv) {
    const { rows } = computeRallySchedule();
    const hit = getLeaderPositions(cv.width, cv.height, rows).find(n => n.id === id);
    if (hit) spawnStageRipple(hit.x, hit.y, '56, 189, 248', 85);
  }
  renderBottomSheet();
}

function addRallyLeader() {
  const id = state.rallyNextId++;
  state.rallyLeaders.push({ id, name: `فريق ${state.rallyLeaders.length + 1}`, march: 35, offset: 0 });
  state.selectedRallyLeaderId = id;
  autoSave();
  renderBottomSheet();
}

function removeRallyLeader(id) {
  if (state.rallyLeaders.length <= 1) return;
  state.rallyLeaders = state.rallyLeaders.filter(l => l.id !== id);
  if (state.selectedRallyLeaderId === id) state.selectedRallyLeaderId = state.rallyLeaders[0].id;
  autoSave();
  renderBottomSheet();
}

function updateRallyField(id, field, val) {
  const l = state.rallyLeaders.find(x => x.id === id);
  if (!l) return;
  l[field] = field === 'name' ? val : Math.max(field === 'march' ? 1 : 0, parseInt(val, 10) || 0);
  autoSave();
  updateRallyResultsDOM();
}

function stepRallyField(id, field, delta) {
  const l = state.rallyLeaders.find(x => x.id === id);
  if (!l) return;
  l[field] = Math.max(field === 'march' ? 1 : 0, (Number(l[field]) || 0) + delta);
  const inp = document.getElementById(`rally-${field}-${id}`);
  if (inp) inp.value = l[field];
  autoSave();
  updateRallyResultsDOM();
}

function toggleRallySimulation() {
  if (runtime.rallySimTween) { stopRallyLoops(true); return; }
  stopRallyTimer();
  const { maxImpact } = computeRallySchedule();
  const simObj = { t: 0, shock: 0 };
  const btn = document.getElementById('rally-sim-btn');
  if (btn) btn.innerHTML = '<span>⏹</span><span>إيقاف المحاكاة</span>';

  if (window.gsap) {
    runtime.rallySimTween = gsap.timeline({
      onComplete: () => {
        runtime.rallySimTween = null;
        runtime.rallySimTime = null;
        runtime.rallySimShock = 0;
        if (btn) btn.innerHTML = '<span>⚡</span><span>محاكاة الإطلاق</span>';
        showToast(`اكتمل الاصطدام المتزامن بـ «${state.rallyTargetType}»!`, 'success');
      }
    });
    runtime.rallySimTween.to(simObj, {
      t: maxImpact, duration: 4.2, ease: 'none',
      onUpdate: () => {
        runtime.rallySimTime = simObj.t;
        const clk = document.getElementById('rally-clock-display');
        if (clk) clk.textContent = `T+${simObj.t.toFixed(1)}s`;
      }
    }).to(simObj, {
      shock: 1, duration: 0.7, ease: 'power2.out',
      onStart: () => {
        const cv = document.getElementById('hero-building-canvas');
        if (cv) spawnStageRipple(cv.width / 2, cv.height * 0.52, '251, 191, 36', 165);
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
  if (!keepStageAlive) stopHeroBuildingLoop();
  if (runtime.rallySimTween) { runtime.rallySimTween.kill(); runtime.rallySimTween = null; }
  runtime.rallySimTime = null;
  runtime.rallySimShock = 0;
  const btn = document.getElementById('rally-sim-btn');
  if (btn) btn.innerHTML = '<span>⚡</span><span>محاكاة الإطلاق</span>';
}

function toggleRallyTimer() {
  if (runtime.rallyTimerRunning) { stopRallyTimer(); updateRallyResultsDOM(); return; }
  stopRallyLoops(true);
  const { maxImpact } = computeRallySchedule();
  runtime.rallyTimerRunning = true;
  if (runtime.rallyElapsed > maxImpact) runtime.rallyElapsed = -3;
  updateRallyResultsDOM();
  runtime.rallyTimerRef = setInterval(() => {
    runtime.rallyElapsed++;
    updateRallyResultsDOM();
    if (runtime.rallyElapsed === maxImpact) {
      const cv = document.getElementById('hero-building-canvas');
      if (cv) spawnStageRipple(cv.width / 2, cv.height * 0.52, '251, 191, 36', 165);
    }
    if (runtime.rallyElapsed > maxImpact) { stopRallyTimer(); updateRallyResultsDOM(); }
  }, 1000);
}

function resetRallyTimer() {
  stopRallyLoops(true);
  runtime.rallyElapsed = -3;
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
      ? `T+${impactBase}s`
      : t < 0 ? `استعد ${Math.abs(t)}...` : t <= maxImpact ? `T+${t}s / ${maxImpact}s` : 'اصطدام ✓';
  }
  if (btn) btn.textContent = runtime.rallyTimerRunning ? 'إيقاف ⏹' : 'عدّ حي ▶';

  out.innerHTML = rows.map((r, idx) => `
    <div onclick="selectRallyLeader(${r.id})" class="p-2.5 rounded-xl bg-white/[0.03] border border-white/[0.09] flex items-center justify-between gap-2 cursor-pointer hover:border-sky-400/50">
      <div>
        <strong class="text-xs text-white">#${idx + 1} ${escapeHtml(r.name)}</strong>
        <span class="text-[10px] text-slate-400 mono-num mr-2">مسير ${r.march}ث • فارق +${r.offset}ث</span>
      </div>
      <span class="mono-num text-xs font-bold ${r.launchAt === 0 ? 'text-emerald-400' : 'text-amber-300'}">
        ${r.launchAt === 0 ? 'انطلق فوراً (0ث)' : `انطلق +${r.launchAt}ث`}
      </span>
    </div>
  `).join('');
}

function copyRallyPlan() {
  const { impactBase, rows } = computeRallySchedule();
  const lines = [
    `⚓ خطة تزامن حشود «${state.rallyTargetType}» — منارة النجاة [${state.allianceTag}]`,
    `⏱️ الاصطدام الأساسي: بعد ${impactBase} ثانية`,
    `🛡️ ${JOINER_HERO_TIERS.ruleText}`,
    `⚠️ ${JOINER_HERO_TIERS.warningText}`,
    '────────────────────',
    ...rows.map((r, i) => `${i + 1}. ${r.name} | مسير ${r.march}ث | ${r.launchAt === 0 ? 'انطلق فوراً (0ث)' : `بعد +${r.launchAt}ث`} (فارق +${r.offset}ث)`),
    '────────────────────',
    'AEGIS COMMAND V9'
  ];
  copyTextSafe(lines.join('\n'), 'تم نسخ خطة الإطلاق!');
}

// =====================================================================
// STATION 2: JOINER HEROES (S/A/B/C) & GENERATION PRIORITIES / OASIS SHOP
// =====================================================================
function renderJoinerHeroesSheet() {
  const filters = ['ALL', 'S', 'A', 'B', 'C'];
  const visibleTiers = state.joinerTierFilter === 'ALL'
    ? JOINER_HERO_TIERS.tiers
    : JOINER_HERO_TIERS.tiers.filter(t => t.id === state.joinerTierFilter);

  return `
    <div class="space-y-4">
      <!-- Top Rule & Critical Warning -->
      <div class="p-3.5 rounded-2xl bg-sky-500/[0.09] border border-sky-400/35 space-y-1.5 text-xs">
        <p class="font-extrabold text-sky-200">🛡️ ${JOINER_HERO_TIERS.ruleTitle}</p>
        <p class="text-slate-100 leading-relaxed">${JOINER_HERO_TIERS.ruleText}</p>
        <p class="text-rose-300 font-bold leading-relaxed">⛔ ${JOINER_HERO_TIERS.warningText}</p>
      </div>

      <!-- Horizontal Tier Filter + Quick Export to PNG -->
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          ${filters.map(f => `
            <button type="button" onclick="setJoinerTierFilter('${f}')" class="px-3 py-1.5 rounded-xl mono-num text-xs font-bold border transition-all ${state.joinerTierFilter === f ? 'bg-sky-400 text-[#030A16] border-sky-400' : 'bg-white/[0.04] border-white/[0.09] text-slate-300 hover:text-white'}">
              ${f === 'ALL' ? 'الكل' : `${f}-Tier`}
            </button>
          `).join('')}
        </div>
        <button type="button" onclick="openCardStudioWithTemplate('joiners')" class="px-3 py-1.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/40 text-amber-200 text-[11px] font-bold">
          تصدير كبطاقة PNG ⬇
        </button>
      </div>

      <!-- S / A / B / C Tier Cards -->
      <div class="space-y-2.5">
        ${visibleTiers.map(tier => `
          <div class="p-3.5 rounded-2xl bg-white/[0.03] border border-white/[0.09] space-y-2.5">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div class="flex items-center gap-2">
                <span class="mono-num text-xs font-extrabold px-2.5 py-0.5 rounded-lg text-[#030A16]" style="background:${tier.color}">${tier.label}</span>
                <strong class="text-xs text-white">${tier.badge}</strong>
              </div>
              <span class="text-[10px] text-slate-400">${tier.heroes.length} أبطال</span>
            </div>
            <p class="text-[11px] text-slate-300">${tier.summary}</p>
            <div class="flex flex-wrap gap-1.5">
              ${tier.heroes.map(h => `
                <div class="px-2.5 py-1.5 rounded-xl bg-[#040E1E]/90 border border-white/[0.09] flex items-center gap-1.5 text-xs">
                  <strong class="text-white">${h.name}</strong>
                  <span class="mono-num text-[10px] text-sky-300">${h.gen}</span>
                  <span class="text-[10px] text-slate-400">• ${h.effect}</span>
                </div>
              `).join('')}
            </div>
          </div>
        `).join('')}
      </div>

      <!-- Generation Priorities & Oasis Shop Card -->
      ${renderGenPrioritiesCard(true)}
    </div>
  `;
}

function renderGenPrioritiesCard(showExportBtn = false) {
  const curGen = getEffectiveGen();
  return `
    <div class="p-4 rounded-2xl bg-gradient-to-b from-amber-500/[0.08] to-sky-950/30 border border-amber-400/35 space-y-3">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div>
          <span class="text-[10px] text-amber-300 font-bold">دليل الاستثمار الذكي</span>
          <h3 class="font-display text-sm font-extrabold text-white">${GEN_PRIORITIES.title}</h3>
        </div>
        ${showExportBtn ? `<button type="button" onclick="openCardStudioWithTemplate('priorities')" class="px-2.5 py-1 rounded-lg bg-amber-500/20 border border-amber-400/40 text-amber-200 text-[10px] font-bold">بطاقة PNG ⬇</button>` : ''}
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
        ${GEN_PRIORITIES.gens.map(g => `
          <div class="p-2.5 rounded-xl border ${g.gen === curGen ? 'bg-sky-500/15 border-sky-400/60' : 'bg-black/35 border-white/[0.08]'}">
            <div class="flex items-center justify-between gap-1">
              <strong class="mono-num text-xs text-amber-300">${g.gen}: ${g.priority}</strong>
              <span class="text-[10px] text-slate-400">${g.ageRange}</span>
            </div>
            <p class="text-[11px] text-slate-300 mt-1 leading-relaxed">${g.note}</p>
          </div>
        `).join('')}
      </div>

      <div class="space-y-1.5 text-[11px]">
        <p class="p-2.5 rounded-xl bg-sky-500/10 border border-sky-400/25 text-sky-200">🏝️ <strong>متجر الواحة:</strong> ${GEN_PRIORITIES.oasisNote}</p>
        <p class="p-2.5 rounded-xl bg-rose-500/10 border border-rose-400/30 text-rose-200">⚠️ ${GEN_PRIORITIES.dailyDealWarning}</p>
      </div>
    </div>
  `;
}

function setJoinerTierFilter(f) {
  state.joinerTierFilter = f;
  autoSave();
  renderBottomSheet();
}

function openCardStudioWithTemplate(tpl) {
  state.cardStudio.template = tpl;
  autoSave();
  openStation('event_card');
}

// =====================================================================
// STATION 3: TROOP TRAINING & PROMOTION CALCULATOR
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

function renderTroopCalcSheet() {
  const game = GAMES_CONFIG[state.game];
  const isPromote = state.troopMode === 'promote';
  const activeBuff = getActiveBuffTotalPct();
  const preset = TROOP_EVENT_PRESETS.find(p => p.id === state.troopEventPreset) || TROOP_EVENT_PRESETS[0];
  const curPt = getSavedPointForTier(preset.id, state.troopTier);
  const fromPt = getSavedPointForTier(preset.id, state.promoteFromTier);
  const toPt = getSavedPointForTier(preset.id, state.promoteToTier);

  return `
    <div class="space-y-3.5">
      <div class="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-white/[0.04] border border-white/[0.09]">
        <button type="button" onclick="setTroopMode('new')" class="py-2 rounded-xl text-xs font-bold transition-all ${!isPromote ? 'bg-sky-400 text-[#030A16]' : 'text-slate-300'}">تدريب جنود جدد</button>
        <button type="button" onclick="setTroopMode('promote')" class="py-2 rounded-xl text-xs font-bold transition-all ${isPromote ? 'bg-sky-400 text-[#030A16]' : 'text-slate-300'}">ترقية (Promotion)</button>
      </div>

      <!-- 3 Real Unit Portrait Cards -->
      <div class="grid grid-cols-3 gap-2">
        ${game.troopClasses.map(c => `
          <button type="button" onclick="setTroopClass('${c.id}')" class="unit-card text-center ${state.troopClass === c.id ? 'is-selected' : ''}">
            <img src="${c.img}" alt="${c.label}" />
            <div class="p-1.5">
              <strong class="text-[11px] text-white block">${c.label}</strong>
              <span class="mono-num text-[9px] text-sky-300">${c.en}</span>
            </div>
          </button>
        `).join('')}
      </div>

      <!-- Event Preset Selector -->
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
        ${TROOP_EVENT_PRESETS.map(p => `
          <button type="button" onclick="setTroopEventPreset('${p.id}')" class="p-2 rounded-xl border text-right transition-all ${state.troopEventPreset === p.id ? 'bg-sky-500/15 border-sky-400 text-white' : 'bg-white/[0.03] border-white/[0.09] text-slate-300'}">
            <strong class="text-[11px] block">${p.title}</strong>
            <span class="text-[9px] ${p.verified ? 'text-emerald-300' : 'text-slate-400'}">${p.badge}</span>
          </button>
        `).join('')}
      </div>

      <!-- Tiers (New vs Promotion) -->
      ${!isPromote ? `
        <div class="space-y-2">
          <div class="grid grid-cols-5 gap-1.5">
            ${game.tiers.filter(t => t.group === 'classic').map(t => `
              <button type="button" onclick="setTroopTier('${t.id}')" class="py-1.5 rounded-lg border mono-num text-[11px] font-bold ${state.troopTier === t.id ? 'bg-sky-400 text-[#030A16] border-sky-400' : 'bg-white/[0.03] border-white/[0.09] text-slate-300'}">${t.label}</button>
            `).join('')}
          </div>
          <div class="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
            ${game.tiers.filter(t => t.group !== 'classic').map(t => `
              <button type="button" onclick="setTroopTier('${t.id}')" class="py-1.5 rounded-lg border mono-num text-[10px] font-bold ${state.troopTier === t.id ? 'bg-amber-500/25 border-amber-400 text-amber-200' : 'bg-sky-500/[0.05] border-sky-500/25 text-sky-300'}">${t.label}</button>
            `).join('')}
          </div>
          <div class="p-2.5 rounded-xl bg-black/35 border border-white/[0.09] flex items-center justify-between gap-2">
            <span class="text-xs text-slate-200">نقاط الجندي (${state.troopTier}):</span>
            <input type="number" min="0" value="${curPt !== null ? curPt : ''}" placeholder="أدخل من لعبتك" oninput="setSavedPointForTier('${preset.id}', '${state.troopTier}', this.value)" class="aegis-input w-28 rounded-lg px-2 py-1 text-xs mono-num text-center" />
          </div>
        </div>
      ` : `
        <div class="p-3 rounded-2xl bg-sky-500/[0.07] border border-sky-400/30 space-y-2">
          <div class="grid grid-cols-2 gap-2">
            <select onchange="setPromoteTiers(this.value, state.promoteToTier)" class="aegis-input rounded-lg px-2 py-1.5 text-xs mono-num bg-[#040E1E]">
              ${game.tiers.map(t => `<option value="${t.id}" ${state.promoteFromTier === t.id ? 'selected' : ''}>من ${t.label}</option>`).join('')}
            </select>
            <select onchange="setPromoteTiers(state.promoteFromTier, this.value)" class="aegis-input rounded-lg px-2 py-1.5 text-xs mono-num bg-[#040E1E]">
              ${game.tiers.map(t => `<option value="${t.id}" ${state.promoteToTier === t.id ? 'selected' : ''}>إلى ${t.label}</option>`).join('')}
            </select>
          </div>
          <div class="grid grid-cols-2 gap-2">
            <input type="number" min="0" value="${fromPt !== null ? fromPt : ''}" placeholder="نقاط ${state.promoteFromTier}" oninput="setSavedPointForTier('${preset.id}', '${state.promoteFromTier}', this.value)" class="aegis-input rounded-lg px-2 py-1 text-xs mono-num text-center" />
            <input type="number" min="0" value="${toPt !== null ? toPt : ''}" placeholder="نقاط ${state.promoteToTier}" oninput="setSavedPointForTier('${preset.id}', '${state.promoteToTier}', this.value)" class="aegis-input rounded-lg px-2 py-1 text-xs mono-num text-center" />
          </div>
          <div id="promote-diff-strip" class="p-2 rounded-lg bg-black/40 text-[11px] text-center"></div>
        </div>
      `}

      <!-- Batch & Speedups -->
      <div class="p-3 rounded-2xl bg-white/[0.03] border border-white/[0.09] space-y-2.5">
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <div>
            <label class="text-[10px] text-slate-400 block mb-1">جنود الدفعة</label>
            <input id="inp-batchSize" type="number" min="1" value="${state.batchSize}" oninput="state.batchSize=Math.max(1,parseInt(this.value,10)||0); autoSave(); updateTroopCalcDOM()" class="aegis-input w-full rounded-lg px-2 py-1.5 text-xs mono-num text-center" />
          </div>
          <div>
            <label class="text-[10px] text-slate-400 block mb-1">وقت الدفعة (ساعات / دقائق)</label>
            <div class="grid grid-cols-2 gap-1.5">
              <input id="inp-batchHours" type="number" min="0" value="${state.batchHours}" oninput="state.batchHours=Math.max(0,parseInt(this.value,10)||0); autoSave(); updateTroopCalcDOM()" class="aegis-input rounded-lg px-2 py-1.5 text-xs mono-num text-center" placeholder="س" />
              <input id="inp-batchMins" type="number" min="0" max="59" value="${state.batchMins}" oninput="state.batchMins=Math.max(0,parseInt(this.value,10)||0); autoSave(); updateTroopCalcDOM()" class="aegis-input rounded-lg px-2 py-1.5 text-xs mono-num text-center" placeholder="د" />
            </div>
          </div>
          <div>
            <label class="text-[10px] text-slate-400 block mb-1">التسريعات (أيام / س / د)</label>
            <div class="grid grid-cols-3 gap-1">
              <input id="inp-speedDays" type="number" min="0" value="${state.speedDays}" oninput="state.speedDays=Math.max(0,parseInt(this.value,10)||0); autoSave(); updateTroopCalcDOM()" class="aegis-input rounded-lg px-1 py-1.5 text-xs mono-num text-center" />
              <input id="inp-speedHours" type="number" min="0" value="${state.speedHours}" oninput="state.speedHours=Math.max(0,parseInt(this.value,10)||0); autoSave(); updateTroopCalcDOM()" class="aegis-input rounded-lg px-1 py-1.5 text-xs mono-num text-center" />
              <input id="inp-speedMins" type="number" min="0" value="${state.speedMins}" oninput="state.speedMins=Math.max(0,parseInt(this.value,10)||0); autoSave(); updateTroopCalcDOM()" class="aegis-input rounded-lg px-1 py-1.5 text-xs mono-num text-center" />
            </div>
          </div>
        </div>
      </div>

      <!-- Optional Buffs -->
      <div class="rounded-2xl bg-white/[0.025] border border-white/[0.09] overflow-hidden">
        <button type="button" onclick="toggleBuffsSection()" class="w-full px-3.5 py-2 flex items-center justify-between text-xs font-bold text-slate-200">
          <span>⚡ تعزيزات سرعة التدريب (اختياري)</span>
          <span class="mono-num text-[11px] ${activeBuff > 0 ? 'text-emerald-400' : 'text-slate-400'}">${activeBuff > 0 ? `+${activeBuff}%` : 'مغلق'} ${state.buffsOpen ? '▲' : '▼'}</span>
        </button>
        <div class="${state.buffsOpen ? 'block' : 'hidden'} px-3.5 pb-3 pt-1 space-y-1.5 border-t border-white/[0.07]">
          ${Object.entries(state.buffs).map(([k, b]) => `
            <div class="flex items-center justify-between gap-2 p-2 rounded-xl bg-black/35">
              <label class="flex items-center gap-2 text-xs text-slate-200 cursor-pointer flex-1">
                <input type="checkbox" ${b.enabled ? 'checked' : ''} onchange="toggleBuff('${k}', this.checked)" class="w-4 h-4 accent-sky-400" />
                <span>${b.label}</span>
              </label>
              <input type="number" min="0" max="500" value="${b.pct}" oninput="updateBuffPct('${k}', this.value)" class="aegis-input w-16 rounded-lg px-2 py-1 text-xs mono-num text-center" />
            </div>
          `).join('')}
        </div>
      </div>

      <div id="troop-calc-output" class="grid grid-cols-2 sm:grid-cols-4 gap-2"></div>
      <button type="button" onclick="copyTroopCalcResult()" class="btn-ocean w-full py-2.5 rounded-xl text-xs">نسخ نتيجة التدريب والتسريعات</button>
    </div>
  `;
}

function setTroopMode(m) { state.troopMode = m; autoSave(); renderBottomSheet(); }
function setTroopClass(c) { state.troopClass = c; autoSave(); renderBottomSheet(); }
function setTroopTier(t) { state.troopTier = t; autoSave(); renderBottomSheet(); }
function setTroopEventPreset(p) { state.troopEventPreset = p; autoSave(); renderBottomSheet(); }
function setPromoteTiers(f, t) { state.promoteFromTier = f; state.promoteToTier = t; autoSave(); renderBottomSheet(); }
function toggleBuffsSection() { state.buffsOpen = !state.buffsOpen; autoSave(); renderBottomSheet(); }
function toggleBuff(k, ch) { state.buffs[k].enabled = ch; autoSave(); renderBottomSheet(); }
function updateBuffPct(k, v) { state.buffs[k].pct = Math.max(0, parseFloat(v) || 0); autoSave(); updateTroopCalcDOM(); }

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
  return { valid: true, batches, totalTroops, leftoverMins, totalPoints: ptsPerUnit !== null ? totalTroops * ptsPerUnit : null, promoteBreakdown };
}

function formatMinutesAr(m) {
  const tot = Math.max(0, Math.round(m));
  const d = Math.floor(tot / 1440), h = Math.floor((tot % 1440) / 60), min = tot % 60;
  return [d ? `${d}ي` : '', h ? `${h}س` : '', (min || (!d && !h)) ? `${min}د` : ''].filter(Boolean).join(' ');
}

function updateTroopCalcDOM() {
  const out = document.getElementById('troop-calc-output');
  const diffStrip = document.getElementById('promote-diff-strip');
  if (!out) return;
  const res = computeTroopTraining();
  const isPromote = state.troopMode === 'promote';

  if (diffStrip && isPromote) {
    diffStrip.innerHTML = res.promoteBreakdown
      ? `الفارق: <strong class="mono-num text-emerald-300">${res.promoteBreakdown.t} − ${res.promoteBreakdown.f} = +${res.promoteBreakdown.diff} نقطة/جندي</strong>`
      : `<span class="text-amber-300">أدخل نقاط الفئتين لحساب الفارق تلقائياً</span>`;
  }
  if (!res.valid) {
    out.innerHTML = `<div class="col-span-full p-3 rounded-xl bg-rose-500/10 text-rose-300 text-xs text-center">أدخل وقت الدفعة أكبر من 0</div>`;
    return;
  }
  out.innerHTML = `
    <div class="p-2.5 rounded-xl bg-white/[0.03] border border-white/[0.09] text-center"><span class="text-[10px] text-slate-400 block">الدفعات</span><strong class="mono-num text-lg text-white">${res.batches.toLocaleString('en-US')}</strong></div>
    <div class="p-2.5 rounded-xl bg-sky-500/15 border border-sky-400/40 text-center"><span class="text-[10px] text-sky-200 block">${isPromote ? 'المرقّون' : 'إجمالي الجنود'}</span><strong class="mono-num text-lg text-sky-300">${res.totalTroops.toLocaleString('en-US')}</strong></div>
    <div class="p-2.5 rounded-xl bg-white/[0.03] border border-white/[0.09] text-center"><span class="text-[10px] text-slate-400 block">الفائض</span><strong class="text-xs text-slate-200">${formatMinutesAr(res.leftoverMins)}</strong></div>
    <div class="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-400/35 text-center"><span class="text-[10px] text-emerald-300 block">النقاط</span><strong class="mono-num text-base text-emerald-300">${res.totalPoints !== null ? res.totalPoints.toLocaleString('en-US') : '—'}</strong></div>
  `;
}

function copyTroopCalcResult() {
  const res = computeTroopTraining();
  if (!res.valid) return;
  copyTextSafe(`🛡️ تدريب/ترقية منارة النجاة:\n• الدفعات: ${res.batches}\n• الجنود: ${res.totalTroops.toLocaleString('en-US')}\n• النقاط: ${res.totalPoints !== null ? res.totalPoints.toLocaleString('en-US') : 'غير محدد'}\nAEGIS COMMAND V9`, 'تم نسخ نتيجة التدريب!');
}

// =====================================================================
// STATION 4: HERO WHEEL + SHARD CALCULATOR (1,065 + 10 = 1,075) + OASIS
// =====================================================================
function renderHeroWheelSheet() {
  const goals = [
    { id: 'gems_to_spins', title: 'لفات جواهري', icon: '💎' },
    { id: 'target_to_gems', title: 'جواهر الهدف', icon: '🎯' },
    { id: 'star_shards', title: 'حاسبة الشظايا (1,075)', icon: '⭐' },
    { id: 'gen_compare', title: 'مقارنة الأجيال', icon: '⚖️' }
  ];

  return `
    <div class="space-y-4">
      <div class="p-3.5 rounded-2xl bg-black/40 border border-sky-400/25 flex flex-col sm:flex-row items-center gap-4">
        <div class="relative shrink-0 w-32 h-32 flex items-center justify-center">
          <div class="wheel-stage-shell w-32 h-32">
            <img id="wheel-disc-img" src="${ASSETS.wheel}" alt="عجلة الأبطال" class="w-32 h-32 object-contain rounded-full cursor-pointer" onclick="spinWheelWithGSAP(true)" />
          </div>
          <div id="wheel-pointer" class="wheel-pointer-wrap absolute -top-2 left-1/2 -translate-x-1/2 z-20 w-0 h-0 border-l-[7px] border-l-transparent border-r-[7px] border-r-transparent border-t-[13px] border-t-amber-400"></div>
        </div>
        <div class="flex-1 w-full space-y-2">
          <div class="flex items-center justify-between gap-2 text-xs">
            <span class="font-bold text-white">صناديق العجلة (10 / 35 / 70 / 120)</span>
            <div class="flex items-center gap-1.5">
              <span id="wheel-spins-badge" class="mono-num text-amber-300 font-bold">0 لفة</span>
              <button type="button" onclick="spinWheelWithGSAP(true)" class="px-2.5 py-0.5 rounded-lg bg-amber-500/20 border border-amber-400/40 text-[10px] font-bold text-amber-200">تدوير ⚡</button>
            </div>
          </div>
          <div id="wheel-milestones-grid" class="grid grid-cols-4 gap-1.5"></div>
        </div>
      </div>

      <!-- Horizontal Quick Goal Cards -->
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
        ${goals.map(g => `
          <button type="button" onclick="setWheelGoalMode('${g.id}')" class="p-2 rounded-xl border text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${state.wheelGoalMode === g.id ? 'bg-sky-400 text-[#030A16] border-sky-400' : 'bg-white/[0.04] border-white/[0.09] text-slate-300'}">
            <span>${g.icon}</span><span>${g.title}</span>
          </button>
        `).join('')}
      </div>

      <div id="hero-wheel-goal-panel" class="p-3.5 rounded-2xl bg-white/[0.03] border border-white/[0.09] space-y-3"></div>

      <!-- Generation Priorities & Oasis Shop Card -->
      ${renderGenPrioritiesCard(true)}
    </div>
  `;
}

function setWheelGoalMode(m) { state.wheelGoalMode = m; autoSave(); renderBottomSheet(); }
function getChestBonus(sp) { return sp >= 120 ? 115 : sp >= 70 ? 60 : sp >= 35 ? 25 : sp >= 10 ? 5 : 0; }

function spinWheelWithGSAP(manualTrigger = false) {
  const img = document.getElementById('wheel-disc-img');
  const pointer = document.getElementById('wheel-pointer');
  if (!img) return;
  const extraTurns = manualTrigger ? (720 + Math.floor(Math.random() * 360)) : (360 + Math.floor(Math.random() * 180));
  const startRot = runtime.wheelRotation;
  runtime.wheelRotation += extraTurns;

  if (window.gsap && !runtime.reducedMotion) {
    if (runtime.wheelSpinTween) runtime.wheelSpinTween.kill();
    const spinObj = { rot: startRot };
    let lastTick = Math.floor(startRot / 36);
    runtime.wheelSpinTween = gsap.to(spinObj, {
      rot: runtime.wheelRotation,
      duration: manualTrigger ? 2.1 : 1.5,
      ease: 'power4.out',
      onUpdate: () => {
        gsap.set(img, { rotation: spinObj.rot });
        const b = Math.floor(spinObj.rot / 36);
        if (b !== lastTick) {
          lastTick = b;
          if (pointer) gsap.fromTo(pointer, { rotation: -16 }, { rotation: 0, duration: 0.14, overwrite: 'auto' });
        }
      }
    });
  } else {
    img.style.transform = `rotate(${runtime.wheelRotation}deg)`;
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

  if (spBadge) spBadge.textContent = `${activeSpins} لفة`;
  if (msGrid) {
    msGrid.innerHTML = [10, 35, 70, 120].map(m => {
      const lit = activeSpins >= m;
      return `
        <div class="p-1.5 rounded-xl border text-center ${lit ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200' : 'bg-black/40 border-white/[0.08] text-slate-500'}">
          <span class="block text-[11px]">${lit ? '🎁' : '🔒'}</span>
          <strong class="mono-num text-[11px]">${m}</strong>
        </div>
      `;
    }).join('');
  }

  const mode = state.wheelGoalMode;
  if (mode === 'gems_to_spins') {
    const reached = [10, 35, 70, 120].filter(m => possibleSpins >= m);
    const best = reached.length ? reached[reached.length - 1] : 0;
    const estShards = Math.round(best * 0.72) + getChestBonus(best);
    panel.innerHTML = `
      <div class="flex items-center justify-between">
        <label class="text-xs text-slate-200 font-bold">جواهرك الحالية</label>
        <div class="flex gap-1">${[52500, 105000, 180000].map(g => `<button type="button" onclick="state.wheelCurrentGems=${g}; autoSave(); updateHeroWheelViewDOM(true)" class="quick-chip mono-num">${Math.round(g/1000)}K</button>`).join('')}</div>
      </div>
      <input type="range" min="0" max="250000" step="1500" value="${Math.min(250000, state.wheelCurrentGems)}" oninput="state.wheelCurrentGems=parseInt(this.value,10); autoSave(); updateHeroWheelViewDOM(false)" class="w-full" />
      <div class="grid grid-cols-3 gap-2 text-center">
        <div class="p-2 rounded-xl bg-black/40"><span class="text-[10px] text-slate-400 block">اللفات</span><strong class="mono-num text-base text-white">${possibleSpins}</strong></div>
        <div class="p-2 rounded-xl bg-black/40"><span class="text-[10px] text-slate-400 block">أقرب صندوق</span><strong class="mono-num text-base text-amber-300">${best}</strong></div>
        <div class="p-2 rounded-xl bg-black/40"><span class="text-[10px] text-slate-400 block">الشظايا المتوقعة</span><strong class="mono-num text-base text-emerald-400">~${estShards}</strong></div>
      </div>
    `;
  } else if (mode === 'target_to_gems') {
    const req = state.wheelTargetSpins * cost;
    const diff = state.wheelCurrentGems - req;
    panel.innerHTML = `
      <div class="grid grid-cols-5 gap-1.5">
        ${[10, 35, 70, 120].map(sp => `<button type="button" onclick="state.wheelTargetSpins=${sp}; autoSave(); updateHeroWheelViewDOM(true)" class="py-1.5 rounded-lg border mono-num text-xs font-bold ${state.wheelTargetSpins === sp ? 'bg-sky-400 text-[#030A16] border-sky-400' : 'bg-white/[0.03] border-white/[0.09] text-slate-300'}">${sp}</button>`).join('')}
        <input type="number" min="1" value="${state.wheelTargetSpins}" oninput="state.wheelTargetSpins=Math.max(1,parseInt(this.value,10)||1); autoSave(); updateHeroWheelViewDOM(false)" class="aegis-input rounded-lg px-1.5 py-1 text-xs mono-num text-center" />
      </div>
      <div class="grid grid-cols-2 gap-2 text-center">
        <div class="p-2.5 rounded-xl bg-black/40"><span class="text-[10px] text-slate-400 block">المطلوب من الجواهر</span><strong class="mono-num text-sm text-white">${req.toLocaleString('en-US')}</strong></div>
        <div class="p-2.5 rounded-xl bg-black/40"><span class="text-[10px] text-slate-400 block">${diff >= 0 ? 'فائض' : 'عجز'}</span><strong class="mono-num text-sm ${diff >= 0 ? 'text-emerald-400' : 'text-rose-400'}">${diff >= 0 ? '+' : '-'}${Math.abs(diff).toLocaleString('en-US')}</strong></div>
      </div>
    `;
  } else if (mode === 'star_shards') {
    const fObj = STAR_STEPS.find(s => s.star === Number(state.starFrom)) || STAR_STEPS[0];
    const tObj = STAR_STEPS.find(s => s.star === Number(state.starTo)) || STAR_STEPS[5];
    const key = state.starIncludeUnlock ? 'cumShards' : 'afterUnlock';
    const req = Math.max(0, tObj[key] - fObj[key]);
    const rem = Math.max(0, req - (Number(state.starOwnedShards) || 0));

    panel.innerHTML = `
      <div class="flex flex-wrap items-center justify-between gap-2">
        <span class="text-xs font-bold text-amber-300">حاسبة الشظايا الموثّقة (نجمة 30 / 5★)</span>
        <label class="flex items-center gap-1.5 text-[11px] text-sky-200 cursor-pointer">
          <input type="checkbox" ${state.starIncludeUnlock ? 'checked' : ''} onchange="state.starIncludeUnlock=this.checked; autoSave(); updateHeroWheelViewDOM(false)" class="w-3.5 h-3.5 accent-sky-400" />
          <span>احتساب +10 شظايا لفتح البطل (1,075)</span>
        </label>
      </div>
      <div class="grid grid-cols-3 gap-2">
        <select onchange="state.starFrom=parseInt(this.value,10); if(state.starTo<=state.starFrom)state.starTo=Math.min(5,state.starFrom+1); autoSave(); updateHeroWheelViewDOM(false)" class="aegis-input rounded-lg px-2 py-1.5 text-xs bg-[#040E1E]">${STAR_STEPS.slice(0, 5).map(s => `<option value="${s.star}" ${state.starFrom === s.star ? 'selected' : ''}>${s.label}</option>`).join('')}</select>
        <select onchange="state.starTo=parseInt(this.value,10); autoSave(); updateHeroWheelViewDOM(false)" class="aegis-input rounded-lg px-2 py-1.5 text-xs bg-[#040E1E]">${STAR_STEPS.slice(1).map(s => `<option value="${s.star}" ${state.starTo === s.star ? 'selected' : ''}>${s.label}</option>`).join('')}</select>
        <input type="number" min="0" value="${state.starOwnedShards}" placeholder="شظاياك" oninput="state.starOwnedShards=Math.max(0,parseInt(this.value,10)||0); autoSave(); updateHeroWheelViewDOM(false)" class="aegis-input rounded-lg px-2 py-1.5 text-xs mono-num text-center" />
      </div>
      <div class="grid grid-cols-2 gap-2 text-center">
        <div class="p-2.5 rounded-xl bg-black/40"><span class="text-[10px] text-slate-400 block">المطلوب</span><strong class="mono-num text-base text-white">${req.toLocaleString('en-US')} شظية</strong></div>
        <div class="p-2.5 rounded-xl bg-sky-500/15 border border-sky-400/35"><span class="text-[10px] text-sky-200 block">المتبقي عليك</span><strong class="mono-num text-base text-sky-300">${rem.toLocaleString('en-US')} شظية</strong></div>
      </div>
      <div class="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-400/30 text-[11px] text-emerald-200 leading-relaxed">
        ✓ <strong>التوضيح الرسمي:</strong> يحتاج البطل <strong class="mono-num text-white">1,065</strong> شظية بعد الفتح (<span class="mono-num">10 + 40 + 115 + 300 + 600</span>)، ومع <strong class="mono-num text-white">+10</strong> شظايا لفتح البطل يصبح الإجمالي <strong class="mono-num text-amber-300">1,075</strong> شظية لنجمة 30 (5★ ماكس).
      </div>
    `;
  } else {
    const gens = ['G1', 'G2', 'G3', 'G4'];
    const cur = GAMES_CONFIG.beacon.heroes.find(h => h.gen === state.compareServerGen && h.roleId === state.compareRole);
    const nextGen = gens[gens.indexOf(state.compareServerGen) + 1] || null;
    const nxt = nextGen ? GAMES_CONFIG.beacon.heroes.find(h => h.gen === nextGen && h.roleId === state.compareRole) : null;
    panel.innerHTML = `
      <div class="grid grid-cols-2 gap-2">
        <select onchange="state.compareServerGen=this.value; autoSave(); updateHeroWheelViewDOM(false)" class="aegis-input rounded-lg px-2 py-1.5 text-xs mono-num bg-[#040E1E]">${gens.map(g => `<option value="${g}" ${state.compareServerGen === g ? 'selected' : ''}>جيل ${g}</option>`).join('')}</select>
        <select onchange="state.compareRole=this.value; autoSave(); updateHeroWheelViewDOM(false)" class="aegis-input rounded-lg px-2 py-1.5 text-xs bg-[#040E1E]"><option value="shielder" ${state.compareRole === 'shielder' ? 'selected' : ''}>مدرّعون / مشاة</option><option value="ranger" ${state.compareRole === 'ranger' ? 'selected' : ''}>رماة</option><option value="rider" ${state.compareRole === 'rider' ? 'selected' : ''}>فرسان</option></select>
      </div>
      <div class="grid grid-cols-2 gap-2 text-xs">
        <div class="p-3 rounded-xl bg-black/40 border border-white/[0.09]"><span class="text-amber-300 mono-num text-[10px]">${state.compareServerGen}</span><strong class="block text-white mt-0.5">${cur?.name || '—'}</strong><span class="text-[10px] text-slate-400">${cur?.joinerBonus || ''}</span></div>
        <div class="p-3 rounded-xl bg-black/40 border border-sky-400/35"><span class="text-sky-300 mono-num text-[10px]">${nextGen || 'الأحدث'}</span><strong class="block text-white mt-0.5">${nxt?.name || 'قمة الأجيال'}</strong><span class="text-[10px] text-slate-400">${nxt?.joinerBonus || ''}</span></div>
      </div>
    `;
  }
}

// =====================================================================
// STATION 5: ALLIANCE CARD STUDIO — 4 ONE-CLICK PNG TEMPLATES (ARABIC RTL)
// =====================================================================
function renderCardStudioSheet() {
  const cs = state.cardStudio;
  const templates = [
    { id: 'events', label: '1. جدول الفعاليات' },
    { id: 'joiners', label: '2. أبطال الدعم S/A/B/C' },
    { id: 'priorities', label: '3. أولويات الأجيال والواحة' },
    { id: 'upgrades', label: '4. مراجع الترقية (لومن/VIP)' }
  ];
  const eventStyles = [
    { id: 'visual', label: 'بصري' },
    { id: 'direct', label: 'مباشر' },
    { id: 'detailed', label: 'تفصيلي' }
  ];

  return `
    <div class="space-y-3.5">
      <!-- 4 One-Click Ready Templates -->
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
        ${templates.map(t => `
          <button type="button" onclick="setCardTemplate('${t.id}')" class="py-2 px-2 rounded-xl border text-[11px] font-bold transition-all ${cs.template === t.id ? 'bg-sky-400 text-[#030A16] border-sky-400' : 'bg-white/[0.04] border-white/[0.09] text-slate-200 hover:text-white'}">
            ${t.label}
          </button>
        `).join('')}
      </div>

      ${cs.template === 'events' ? `
        <div class="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-white/[0.03] border border-white/[0.09]">
          ${eventStyles.map(s => `
            <button type="button" onclick="setCardEventStyle('${s.id}')" class="py-1.5 rounded-lg text-xs font-bold transition-all ${cs.eventStyle === s.id ? 'bg-amber-400 text-[#030A16]' : 'text-slate-300 hover:text-white'}">${s.label}</button>
          `).join('')}
        </div>
      ` : ''}

      <!-- Common Header Metadata -->
      <div class="grid grid-cols-3 gap-2">
        <input type="text" value="${escapeHtml(cs.allianceName)}" oninput="updateCardMeta('allianceName', this.value)" class="aegis-input rounded-lg px-2 py-1.5 text-xs" placeholder="اسم التحالف" />
        <input type="text" value="${escapeHtml(cs.serverNum)}" oninput="updateCardMeta('serverNum', this.value)" class="aegis-input rounded-lg px-2 py-1.5 text-xs mono-num" placeholder="المقاطعة" />
        <input type="text" value="${escapeHtml(cs.dateRange)}" oninput="updateCardMeta('dateRange', this.value)" class="aegis-input rounded-lg px-2 py-1.5 text-xs" placeholder="التاريخ" />
      </div>

      <!-- Editable Upgrade Reference Table (for Template 4) -->
      ${cs.template === 'upgrades' ? `
        <div class="p-3 rounded-2xl bg-white/[0.03] border border-white/[0.09] space-y-2">
          <p class="text-[11px] font-bold text-amber-300">تعديل قيم ورقة مراجع الترقية (اللومن L1–L5 / VIP):</p>
          <div class="space-y-1.5 max-h-44 overflow-y-auto pr-1">
            ${cs.upgradeRows.map((r, i) => `
              <div class="grid grid-cols-12 gap-1.5">
                <input type="text" value="${escapeHtml(r.level)}" oninput="updateUpgradeRow(${i}, 'level', this.value)" class="aegis-input col-span-3 rounded-lg px-2 py-1 text-[11px]" />
                <input type="text" value="${escapeHtml(r.lumenCost)}" oninput="updateUpgradeRow(${i}, 'lumenCost', this.value)" class="aegis-input col-span-3 rounded-lg px-2 py-1 text-[11px]" />
                <input type="text" value="${escapeHtml(r.speedReq)}" oninput="updateUpgradeRow(${i}, 'speedReq', this.value)" class="aegis-input col-span-2 rounded-lg px-2 py-1 text-[11px]" />
                <input type="text" value="${escapeHtml(r.note)}" oninput="updateUpgradeRow(${i}, 'note', this.value)" class="aegis-input col-span-4 rounded-lg px-2 py-1 text-[11px]" />
              </div>
            `).join('')}
          </div>
        </div>
      ` : ''}

      <!-- Live High-Res Arabic RTL Preview Canvas -->
      <div class="rounded-2xl overflow-hidden border border-sky-400/35 bg-[#030A16] max-w-md mx-auto">
        <canvas id="alliance-card-canvas" width="1080" height="1440" class="w-full h-auto block"></canvas>
      </div>

      <div class="grid grid-cols-2 gap-2">
        <button type="button" onclick="downloadAllianceCardPNG()" class="btn-ocean py-2.5 rounded-xl text-xs">تحميل البطاقة PNG بجودة عالية ⬇</button>
        <button type="button" onclick="copyAllianceCardText()" class="py-2.5 rounded-xl bg-white/[0.06] border border-white/[0.09] text-xs font-bold text-white">نسخ كنص</button>
      </div>
    </div>
  `;
}

function setCardTemplate(tpl) { state.cardStudio.template = tpl; autoSave(); renderBottomSheet(); }
function setCardEventStyle(st) { state.cardStudio.eventStyle = st; autoSave(); renderBottomSheet(); }
function updateCardMeta(f, v) { state.cardStudio[f] = v; autoSave(); drawAllianceCardCanvas(); }
function updateUpgradeRow(idx, field, val) {
  if (!state.cardStudio.upgradeRows[idx]) return;
  state.cardStudio.upgradeRows[idx][field] = val;
  autoSave();
  drawAllianceCardCanvas();
}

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

function drawWrappedCanvasText(ctx, text, x, y, maxW, lineH, maxLines = 2) {
  const words = String(text || '').split(/\s+/);
  const lines = [];
  let cur = '';
  for (const w of words) {
    const test = cur ? `${cur} ${w}` : w;
    if (ctx.measureText(test).width <= maxW || !cur) {
      cur = test;
    } else {
      lines.push(cur);
      cur = w;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (cur) {
    const remIdx = words.join(' ').indexOf(cur);
    const tail = lines.length === maxLines - 1 && remIdx >= 0 ? words.join(' ').slice(remIdx) : cur;
    lines.push(truncateCanvasText(ctx, tail, maxW));
  }
  lines.slice(0, maxLines).forEach((ln, idx) => {
    ctx.fillText(ln, x, y + idx * lineH);
  });
}

async function drawAllianceCardCanvas() {
  const cv = document.getElementById('alliance-card-canvas');
  if (!cv) return;
  try {
    await document.fonts.ready;
    await Promise.all([document.fonts.load('800 44px "Cairo"'), document.fonts.load('600 22px "IBM Plex Sans Arabic"')]);
  } catch {}
  const ctx = cv.getContext('2d');
  const W = cv.width, H = cv.height, cs = state.cardStudio;

  ctx.save();
  ctx.clearRect(0, 0, W, H);

  // Luxury Deep Ocean Gradient Background
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#041022');
  bg.addColorStop(0.55, '#030A16');
  bg.addColorStop(1, '#071B33');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

  // Subtle Top Cyan Glow
  const glow = ctx.createRadialGradient(W / 2, 120, 20, W / 2, 120, 520);
  glow.addColorStop(0, 'rgba(56, 189, 248, 0.16)');
  glow.addColorStop(1, 'rgba(56, 189, 248, 0)');
  ctx.fillStyle = glow; ctx.fillRect(0, 0, W, 640);

  // Outer Frame
  drawRoundedRect(ctx, 34, 34, W - 68, H - 68, 34);
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.42)'; ctx.lineWidth = 2.4; ctx.stroke();

  ctx.direction = 'rtl';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';

  const subtitleMap = {
    events: 'جدول مبارزة التحالف (VS) — منارة النجاة',
    joiners: 'دليل أبطال الدعم (الخانة الأولى) — S / A / B / C',
    priorities: 'أولويات الأجيال ومتجر الواحة — G1 إلى G4',
    upgrades: 'ورقة مراجع الترقية — اللومن (L1–L5) و VIP'
  };

  ctx.font = '700 23px "Cairo", sans-serif'; ctx.fillStyle = '#FBBF24';
  ctx.fillText(subtitleMap[cs.template] || subtitleMap.events, W / 2, 92);
  ctx.font = '800 46px "Cairo", sans-serif'; ctx.fillStyle = '#FFFFFF';
  ctx.fillText(truncateCanvasText(ctx, cs.allianceName, W - 140), W / 2, 160);
  ctx.font = '600 22px "IBM Plex Sans Arabic", sans-serif'; ctx.fillStyle = '#BAE6FD';
  ctx.fillText(`المقاطعة #${cs.serverNum}  •  ${cs.dateRange}`, W / 2, 212);

  if (cs.template === 'events') {
    const startY = 274, rowH = 142, gap = 14, rowX = 72, rowW = W - 144;
    cs.rows.forEach((row, i) => {
      const y = startY + i * (rowH + gap);
      const col = row.badgeColor || '#38BDF8';
      drawRoundedRect(ctx, rowX, y, rowW, rowH, 20);
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.045)' : 'rgba(255,255,255,0.025)'; ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.09)'; ctx.lineWidth = 1.4; ctx.stroke();

      const bW = 156, bH = 52, bX = rowX + rowW - bW - 22, bY = y + (rowH - bH) / 2;
      drawRoundedRect(ctx, bX, bY, bW, bH, 14);
      ctx.fillStyle = col; ctx.fill();
      ctx.textAlign = 'center'; ctx.font = '800 24px "Cairo", sans-serif'; ctx.fillStyle = '#030A16';
      ctx.fillText(row.day, bX + bW / 2, bY + bH / 2 + 1);

      const tx = bX - 26, maxW = rowW - bW - 76;
      ctx.textAlign = 'right';
      if (cs.eventStyle === 'direct') {
        ctx.font = '800 27px "Cairo", sans-serif'; ctx.fillStyle = '#FFFFFF';
        ctx.fillText(truncateCanvasText(ctx, row.direct, maxW), tx, y + rowH / 2);
      } else if (cs.eventStyle === 'visual') {
        ctx.font = '800 27px "Cairo", sans-serif'; ctx.fillStyle = '#FFFFFF';
        ctx.fillText(truncateCanvasText(ctx, row.title, maxW), tx, y + 48);
        ctx.font = '700 23px "Cairo", sans-serif'; ctx.fillStyle = col;
        ctx.fillText(row.badge, tx, y + 96);
      } else {
        ctx.font = '800 26px "Cairo", sans-serif'; ctx.fillStyle = '#FFFFFF';
        ctx.fillText(truncateCanvasText(ctx, row.title, maxW), tx, y + 46);
        ctx.font = '500 20px "IBM Plex Sans Arabic", sans-serif'; ctx.fillStyle = '#FBBF24';
        ctx.fillText(truncateCanvasText(ctx, `نصيحة: ${row.tip}`, maxW), tx, y + 96);
      }
    });
  } else if (cs.template === 'joiners') {
    // Rule Banner
    drawRoundedRect(ctx, 72, 260, W - 144, 142, 20);
    ctx.fillStyle = 'rgba(56, 189, 248, 0.12)'; ctx.fill();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.textAlign = 'right';
    ctx.font = '800 22px "Cairo", sans-serif'; ctx.fillStyle = '#E0F2FE';
    drawWrappedCanvasText(ctx, `🛡️ ${JOINER_HERO_TIERS.ruleText}`, W - 96, 294, W - 196, 30, 2);
    ctx.font = '700 21px "Cairo", sans-serif'; ctx.fillStyle = '#FDA4AF';
    drawWrappedCanvasText(ctx, `⛔ ${JOINER_HERO_TIERS.warningText}`, W - 96, 362, W - 196, 28, 2);

    let cy = 420;
    JOINER_HERO_TIERS.tiers.forEach(tier => {
      const boxH = tier.id === 'C' ? 245 : 192;
      drawRoundedRect(ctx, 72, cy, W - 144, boxH, 22);
      ctx.fillStyle = 'rgba(255,255,255,0.035)'; ctx.fill();
      ctx.strokeStyle = tier.color; ctx.lineWidth = 2; ctx.stroke();

      drawRoundedRect(ctx, W - 235, cy + 18, 140, 46, 12);
      ctx.fillStyle = tier.color; ctx.fill();
      ctx.textAlign = 'center'; ctx.font = '800 23px "JetBrains Mono", sans-serif'; ctx.fillStyle = '#030A16';
      ctx.fillText(tier.label, W - 165, cy + 42);

      ctx.textAlign = 'right'; ctx.font = '800 25px "Cairo", sans-serif'; ctx.fillStyle = '#FFFFFF';
      ctx.fillText(tier.badge, W - 255, cy + 41);

      const namesLine = tier.heroes.map(h => `${h.name} (${h.gen})`).join(' • ');
      ctx.font = '700 23px "Cairo", sans-serif'; ctx.fillStyle = '#E2E8F0';
      drawWrappedCanvasText(ctx, namesLine, W - 98, cy + 100, W - 200, 34, tier.id === 'C' ? 2 : 1);

      ctx.font = '500 19px "IBM Plex Sans Arabic", sans-serif'; ctx.fillStyle = '#94A3B8';
      drawWrappedCanvasText(ctx, tier.summary, W - 98, cy + (tier.id === 'C' ? 194 : 154), W - 200, 26, 2);

      cy += boxH + 16;
    });
  } else if (cs.template === 'priorities') {
    let cy = 268;
    GEN_PRIORITIES.gens.forEach(g => {
      drawRoundedRect(ctx, 72, cy, W - 144, 194, 22);
      ctx.fillStyle = 'rgba(255,255,255,0.04)'; ctx.fill();
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.32)'; ctx.lineWidth = 1.6; ctx.stroke();

      drawRoundedRect(ctx, W - 210, cy + 20, 114, 46, 12);
      ctx.fillStyle = '#F59E0B'; ctx.fill();
      ctx.textAlign = 'center'; ctx.font = '800 24px "JetBrains Mono", sans-serif'; ctx.fillStyle = '#030A16';
      ctx.fillText(g.gen, W - 153, cy + 44);

      ctx.textAlign = 'right'; ctx.font = '800 29px "Cairo", sans-serif'; ctx.fillStyle = '#FFFFFF';
      ctx.fillText(g.priority, W - 230, cy + 43);

      ctx.font = '600 19px "IBM Plex Sans Arabic", sans-serif'; ctx.fillStyle = '#7DD3FC';
      ctx.fillText(`عمر المقاطعة: ${g.ageRange}`, W - 98, cy + 94);

      ctx.font = '500 20px "IBM Plex Sans Arabic", sans-serif'; ctx.fillStyle = '#E2E8F0';
      drawWrappedCanvasText(ctx, g.note, W - 98, cy + 132, W - 200, 28, 2);
      cy += 208;
    });

    // Oasis & Daily Deals Warning Box
    drawRoundedRect(ctx, 72, cy + 4, W - 144, 200, 22);
    ctx.fillStyle = 'rgba(245, 158, 11, 0.11)'; ctx.fill();
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.5)'; ctx.lineWidth = 1.8; ctx.stroke();
    ctx.textAlign = 'right';
    ctx.font = '800 22px "Cairo", sans-serif'; ctx.fillStyle = '#BAE6FD';
    drawWrappedCanvasText(ctx, `🏝️ ${GEN_PRIORITIES.oasisNote}`, W - 98, cy + 44, W - 200, 30, 2);
    ctx.font = '700 21px "Cairo", sans-serif'; ctx.fillStyle = '#FDA4AF';
    drawWrappedCanvasText(ctx, `⚠️ ${GEN_PRIORITIES.dailyDealWarning}`, W - 98, cy + 124, W - 200, 30, 2);
  } else {
    // Template 4: Editable Upgrade Reference Sheet (Lumen L1-L5 / VIP)
    const startY = 280, rowH = 132, gap = 16, rowX = 72, rowW = W - 144;
    cs.upgradeRows.slice(0, 7).forEach((r, i) => {
      const y = startY + i * (rowH + gap);
      drawRoundedRect(ctx, rowX, y, rowW, rowH, 20);
      ctx.fillStyle = i < 5 ? 'rgba(56, 189, 248, 0.06)' : 'rgba(245, 158, 11, 0.08)'; ctx.fill();
      ctx.strokeStyle = i < 5 ? 'rgba(56, 189, 248, 0.28)' : 'rgba(245, 158, 11, 0.35)'; ctx.lineWidth = 1.5; ctx.stroke();

      drawRoundedRect(ctx, rowX + rowW - 210, y + 36, 186, 60, 14);
      ctx.fillStyle = i < 5 ? '#38BDF8' : '#F59E0B'; ctx.fill();
      ctx.textAlign = 'center'; ctx.font = '800 23px "Cairo", sans-serif'; ctx.fillStyle = '#030A16';
      ctx.fillText(truncateCanvasText(ctx, r.level, 170), rowX + rowW - 117, y + 67);

      ctx.textAlign = 'right';
      ctx.font = '800 26px "Cairo", sans-serif'; ctx.fillStyle = '#FFFFFF';
      ctx.fillText(truncateCanvasText(ctx, `${r.lumenCost}  •  ${r.speedReq}`, rowW - 260), rowX + rowW - 236, y + 48);
      ctx.font = '500 21px "IBM Plex Sans Arabic", sans-serif'; ctx.fillStyle = '#CBD5E1';
      ctx.fillText(truncateCanvasText(ctx, r.note, rowW - 260), rowX + rowW - 236, y + 92);
    });
  }

  ctx.textAlign = 'center';
  ctx.font = '600 21px "IBM Plex Sans Arabic", sans-serif';
  ctx.fillStyle = 'rgba(186, 230, 253, 0.65)';
  ctx.fillText('AEGIS COMMAND OS V9 — Last Beacon Living Ocean', W / 2, H - 62);
  ctx.restore();
}

async function downloadAllianceCardPNG() {
  await drawAllianceCardCanvas();
  const cv = document.getElementById('alliance-card-canvas');
  if (!cv) return;
  const a = document.createElement('a');
  a.download = `aegis-v9-${state.cardStudio.template}-S${state.cardStudio.serverNum || '402'}.png`;
  a.href = cv.toDataURL('image/png', 1.0);
  document.body.appendChild(a); a.click(); document.body.removeChild(a);
  showToast('تم تحميل البطاقة PNG بجودة عالية!', 'success');
}

function copyAllianceCardText() {
  const cs = state.cardStudio;
  let lines = [];
  if (cs.template === 'events') {
    lines = [`📅 مبارزة التحالف (VS) — ${cs.allianceName}`, ...cs.rows.map(r => `• ${r.day}: ${r.direct}`)];
  } else if (cs.template === 'joiners') {
    lines = [
      `🛡️ أبطال الدعم (الخانة الأولى) — ${cs.allianceName}`,
      JOINER_HERO_TIERS.ruleText,
      JOINER_HERO_TIERS.warningText,
      ...JOINER_HERO_TIERS.tiers.map(t => `• ${t.label} (${t.badge}): ${t.heroes.map(h => h.name).join('، ')}`)
    ];
  } else if (cs.template === 'priorities') {
    lines = [
      `🏝️ أولويات الأجيال ومتجر الواحة — ${cs.allianceName}`,
      ...GEN_PRIORITIES.gens.map(g => `• ${g.gen}: ${g.priority} (${g.ageRange})`),
      GEN_PRIORITIES.oasisNote,
      GEN_PRIORITIES.dailyDealWarning
    ];
  } else {
    lines = [
      `📘 ورقة مراجع الترقية (لومن/VIP) — ${cs.allianceName}`,
      ...cs.upgradeRows.map(r => `• ${r.level}: ${r.lumenCost} | ${r.speedReq} — ${r.note}`)
    ];
  }
  lines.push('— AEGIS COMMAND V9');
  copyTextSafe(lines.join('\n'), 'تم نسخ نص البطاقة!');
}

// ---------------------------------------------------------------------
// 9. WORLD-PER-GAME SWITCHING, COMING SOON WORLDS & UTILITIES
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

  if (instant || !window.gsap || runtime.reducedMotion) {
    ind.style.opacity = '1';
    ind.style.transform = `translate3d(${left}px, 0, 0)`;
    ind.style.width = `${width}px`;
  } else {
    const prev = runtime.indPrev[indId];
    if (prev) {
      gsap.fromTo(ind, { x: prev.left, width: prev.width, opacity: 1 }, { x: left, width, opacity: 1, duration: 0.4, ease: 'power3.out', overwrite: 'auto' });
    } else {
      gsap.to(ind, { x: left, width, opacity: 1, duration: 0.4, ease: 'power3.out', overwrite: 'auto' });
    }
  }
  runtime.indPrev[indId] = { left, width };
}

function hasVoted(id) { return !!runtime.votes[id]; }
function toggleGameVote(id, name) {
  if (runtime.votes[id]) delete runtime.votes[id];
  else runtime.votes[id] = name;
  try { localStorage.setItem(STORAGE_VOTES, JSON.stringify(runtime.votes)); } catch {}
  renderCurrentGameWorld();
  showToast(runtime.votes[id] ? `تم تسجيل صوتك لعالم ${name} ★` : `تم إلغاء التصويت لـ ${name}`, 'info');
}

function renderComingSoonWorld(game) {
  const voted = hasVoted(game.id);
  const count = (game.baseVotes || 100) + (voted ? 1 : 0);
  const el = document.getElementById('coming-soon-world-view');
  if (!el) return;
  el.innerHTML = `
    <div class="glass-panel rounded-3xl p-7 sm:p-10 text-center space-y-5">
      <span class="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-sky-500/15 border border-sky-400/35 text-sky-200 text-xs font-bold">
        ${game.worldBadge}
      </span>
      <h2 class="font-display text-2xl sm:text-3xl font-extrabold text-white">${game.name}</h2>
      <p class="mono-num text-xs text-slate-400">${game.enName} • ${game.worldStyle}</p>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-right text-xs text-slate-200">
        ${(game.plannedTools || []).map(t => `<div class="p-3 rounded-xl bg-black/35 border border-white/[0.08]">◆ ${t}</div>`).join('')}
      </div>
      <div class="p-4 rounded-2xl bg-black/40 border border-white/[0.09] flex flex-col sm:flex-row items-center justify-between gap-3">
        <div class="text-right">
          <span class="text-xs text-slate-400 block">أصوات القادة لإطلاق هذا العالم</span>
          <strong class="mono-num text-xl text-amber-300">${count} صوت</strong>
        </div>
        <button type="button" onclick="toggleGameVote('${game.id}', '${game.name}')" class="px-5 py-2.5 rounded-xl text-xs font-bold ${voted ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40' : 'btn-amber'}">
          ${voted ? 'تم تسجيل صوتك ✓' : `صوّت لعالم ${game.name} ★`}
        </button>
      </div>
      <button type="button" onclick="setGame('beacon')" class="px-6 py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.12] text-xs font-bold text-white transition-all">
        → العودة إلى عالم المحيط الحي (منارة النجاة)
      </button>
    </div>
  `;
}

function renderCurrentGameWorld() {
  const game = GAMES_CONFIG[state.game];
  const liveView = document.getElementById('live-world-view');
  const soonView = document.getElementById('coming-soon-world-view');

  if (game.status === 'live') {
    liveView?.classList.remove('hidden');
    soonView?.classList.add('hidden');
    renderTopGenBar();
    renderFloatingStations();
    startHeroBuildingLoop();
  } else {
    stopHeroBuildingLoop();
    liveView?.classList.add('hidden');
    soonView?.classList.remove('hidden');
    renderComingSoonWorld(game);
  }
}

function setGame(gameKey, isRestore = false) {
  if (!GAMES_CONFIG[gameKey]) return;
  if (!isRestore && state.sheetOpen) closeBottomSheet(true);
  state.game = gameKey;
  if (!isRestore) autoSave();
  const g = GAMES_CONFIG[gameKey];

  document.body.setAttribute('data-game', gameKey);
  document.body.setAttribute('data-world', g.worldStyle);

  const sel = document.getElementById('mobile-game-select');
  if (sel) sel.value = gameKey;
  const fTag = document.getElementById('footer-game-tag');
  if (fTag) fTag.textContent = g.tag;

  document.querySelectorAll('.game-pill').forEach(btn => {
    const active = btn.getAttribute('data-game-pill') === gameKey;
    btn.className = active
      ? 'game-pill relative z-10 px-3.5 py-1.5 rounded-full text-xs font-bold text-[#030A16] flex items-center gap-1.5 transition-colors'
      : 'game-pill relative z-10 px-3 py-1.5 rounded-full text-xs font-medium text-slate-400 hover:text-white flex items-center gap-1.5 transition-colors';
  });

  updateSlidingIndicator('game-switcher-bar', 'game-switcher-indicator', `[data-game-pill="${gameKey}"]`, isRestore);
  renderCurrentGameWorld();
}

function copyTextSafe(text, msg) {
  if (navigator.clipboard && window.isSecureContext) {
    navigator.clipboard.writeText(text).then(() => showToast(msg, 'success')).catch(() => fallbackCopy(text, msg));
  } else {
    fallbackCopy(text, msg);
  }
}

function fallbackCopy(text, msg) {
  const ta = document.createElement('textarea');
  ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
  document.body.appendChild(ta); ta.select(); document.execCommand('copy'); document.body.removeChild(ta);
  showToast(msg, 'success');
}

function showToast(msg, type = 'info') {
  const stack = document.getElementById('toast-stack');
  if (!stack) return;
  const t = document.createElement('div');
  t.className = `pointer-events-auto glass-panel ${type === 'success' ? 'border-emerald-400/50' : 'border-sky-400/45'} rounded-2xl px-4 py-2.5 text-xs text-white shadow-2xl`;
  t.textContent = msg;
  stack.appendChild(t);
  if (window.gsap && !runtime.reducedMotion) gsap.fromTo(t, { opacity: 0, y: -10 }, { opacity: 1, y: 0, duration: 0.28 });
  setTimeout(() => t.remove(), 3500);
}

// ---------------------------------------------------------------------
// 10. INIT
// ---------------------------------------------------------------------
window.addEventListener('DOMContentLoaded', () => {
  resizeOceanCanvas();
  startOceanLoop();
  syncTopEntryInputs();
  setGame(state.game || 'beacon', true);

  if (state.sheetOpen && GAMES_CONFIG[state.game]?.status === 'live') {
    openStation(state.activeStationId || 'rally_sync', true);
  }
});
