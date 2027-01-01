/* =====================================================================
   TactikOps — Smart Focus Flow Troop Calculator (js/app.js)
   Human-Crafted Tactical UI • Zero Emojis • Zero Sound • Zero Glow
   Verified Troop Math • Silent Auto-Save • Saved Plans & Comparison
   ===================================================================== */
'use strict';

const {
  getLang,
  setLang,
  t,
  applyDocumentLanguage
} = window.TACTIKOPS_I18N;

const {
  PRIVATE_VOTE_ENDPOINT,
  HERO_MEDIA_CONFIG,
  MINISTRY_BUFF_PCT,
  HERO_GENERATIONS,
  DUEL_DAY_OPTIONS,
  TACTICAL_SVGS,
  VERIFIED_SEASONAL_POINTS,
  TIER_BASE_TIME_WEIGHT,
  TROOP_TIERS,
  TROOP_CLASSES,
  CALC_MODES,
  TROOP_EVENT_PRESETS,
  UPCOMING_TOOLS,
  sanitizePromotionTiers,
  computeTrainingPlan,
  resolveCalibrationAndSpeed,
  resolveEventPoints,
  getUtcDayStartMs,
  resolveDistrictProfile,
  getTrackedAllianceDuelDay,
  getFilteredAllianceDuelStages,
  computeServerEpochFromStartDate,
  getDuelDecisionForDay
} = window.TACTIKOPS_DATA;

function L(val) {
  if (val === null || val === undefined) return '';
  if (typeof val === 'string') return val;
  const lang = getLang();
  return val[lang] !== undefined ? val[lang] : (val.ar ?? val.en ?? '');
}

// ---------------------------------------------------------------------
// 1. PERSISTED STATE (localStorage — Silent Auto-Save)
// ---------------------------------------------------------------------
const STORAGE_STATE = 'tactikops_v1_state';
const STORAGE_PLANS = 'tactikops_saved_plans_v1';
const STORAGE_VOTES = 'tactikops_private_votes_v1';
const STORAGE_CLIENT_ID = 'tactikops_client_id_v1';
const STORAGE_SERVER_ONBOARDING = 'tactikops_server_onboarding_v1';
const STORAGE_PROFILE = 'tactikops_profile_v1';
const STORAGE_WEEKLY_PLAN = 'tactikops_weekly_plan_v1';
const MAX_SAVED_PLANS = 5;

function createDefaultProfile() {
  return {
    completed: false,
    skipped: false,
    spendTier: '',       // 'f2p' | 'under_150' | '150_500' | '500_2000' | '2000_plus'
    role: 'player',      // 'player' | 'leader'
    cycleMode: 'day'     // 'day' | 'start_date'
  };
}

function loadProfile() {
  const def = createDefaultProfile();
  try {
    const raw = localStorage.getItem(STORAGE_PROFILE);
    if (!raw) return def;
    const p = JSON.parse(raw);
    const validSpend = ['', 'f2p', 'under_150', '150_500', '500_2000', '2000_plus'];
    return {
      completed: Boolean(p.completed),
      skipped: Boolean(p.skipped),
      spendTier: validSpend.includes(p.spendTier) ? p.spendTier : '',
      role: p.role === 'leader' ? 'leader' : 'player',
      cycleMode: p.cycleMode === 'start_date' ? 'start_date' : 'day'
    };
  } catch {
    return def;
  }
}

function saveProfile() {
  try {
    localStorage.setItem(STORAGE_PROFILE, JSON.stringify(profile));
  } catch {}
}

function loadWeeklyPlanPrefs() {
  const def = { allianceName: '', trapText: '', leaderNote: '', icsTrapEnabled: false, icsTrapDay: 3, icsTrapTime: '20:00', icsTrapName: '' };
  try {
    const raw = localStorage.getItem(STORAGE_WEEKLY_PLAN);
    if (!raw) return def;
    const p = JSON.parse(raw);
    return {
      allianceName: String(p.allianceName || '').slice(0, 36),
      trapText: String(p.trapText || '').slice(0, 44),
      leaderNote: String(p.leaderNote || '').slice(0, 72),
      icsTrapEnabled: Boolean(p.icsTrapEnabled),
      icsTrapDay: Number.isInteger(Number(p.icsTrapDay)) ? Math.max(0, Math.min(6, Number(p.icsTrapDay))) : 3,
      icsTrapTime: /^\d{2}:\d{2}$/.test(String(p.icsTrapTime || '')) ? String(p.icsTrapTime) : '20:00',
      icsTrapName: String(p.icsTrapName || '').slice(0, 48)
    };
  } catch {
    return def;
  }
}

function saveWeeklyPlanPrefs() {
  try {
    localStorage.setItem(STORAGE_WEEKLY_PLAN, JSON.stringify(weeklyPlanPrefs));
  } catch {}
}

function createDefaultState() {
  return {
    batchConfigured: false,
    serverOnboardingDone: false,
    batchSize: 1000,
    batchHours: 8,
    batchMins: 0,
    currentSpeedBuffPct: 150,
    stateNum: '',
    heroGen: '',
    serverStartDate: '',
    duelDayAnchorValue: null,
    duelDayAnchorUtc: null,

    tempBuffs: {
      ministry50: false,
      speed10: false,
      speed20: false,
      cap200: false
    },

    calibration: {
      pointsOverrides: {},
      barracksEnabled: false,
      barracksTimeMode: 'shown',
      barracksBatchSize: '',
      barracksHours: '',
      barracksMins: '',
      barracksSecs: ''
    },

    troopMode: 'new',
    troopClass: 'shielder',
    troopTier: 'T9',
    promoteFromTier: 'T8',
    promoteToTier: 'T9',

    troopEventPreset: 'seasonal',
    customEventConfig: {
      vs: { troopPts: '', speedupPtsPerMin: '' },
      kots: { troopPts: '', speedupPtsPerMin: '' },
      custom: { troopPts: '', speedupPtsPerMin: '' }
    },

    calcMode: 'by_count',
    targetTroopCount: 10000,
    speedDays: 7,
    speedHours: 0,
    speedMins: 0,
    targetPoints: 500000
  };
}

function getTierIndex(tierId) {
  const idx = TROOP_TIERS.indexOf(tierId);
  return idx >= 0 ? idx : 0;
}

function loadPersistedState() {
  const defaults = createDefaultState();
  try {
    const raw = localStorage.getItem(STORAGE_STATE);
    if (!raw) return defaults;
    const p = JSON.parse(raw);
    const merged = { ...defaults };
    for (const key of Object.keys(defaults)) {
      if (Object.prototype.hasOwnProperty.call(p, key)) {
        merged[key] = p[key];
      }
    }
    const rawTemp = p.tempBuffs || {};
    merged.tempBuffs = {
      ministry50: Boolean(rawTemp.ministry50 || rawTemp.speed50),
      speed10: Boolean(rawTemp.speed10),
      speed20: Boolean(rawTemp.speed20),
      cap200: Boolean(rawTemp.cap200)
    };
    const rawCal = p.calibration || {};
    const cleanOverrides = {};
    if (rawCal.pointsOverrides && typeof rawCal.pointsOverrides === 'object') {
      for (const tier of TROOP_TIERS) {
        const val = rawCal.pointsOverrides[tier];
        if (val !== undefined && val !== null && String(val).trim() !== '' && Number.isFinite(Number(val)) && Number(val) >= 0) {
          cleanOverrides[tier] = String(val).trim();
        }
      }
    }
    merged.calibration = {
      pointsOverrides: cleanOverrides,
      barracksEnabled: Boolean(rawCal.barracksEnabled),
      barracksTimeMode: rawCal.barracksTimeMode === 'base' ? 'base' : 'shown',
      barracksBatchSize: String(rawCal.barracksBatchSize ?? ''),
      barracksHours: String(rawCal.barracksHours ?? ''),
      barracksMins: String(rawCal.barracksMins ?? ''),
      barracksSecs: String(rawCal.barracksSecs ?? '')
    };
    const parsedCurSpeed = Number(p.currentSpeedBuffPct);
    merged.currentSpeedBuffPct = Number.isFinite(parsedCurSpeed)
      ? Math.max(0, Math.min(5000, parsedCurSpeed))
      : defaults.currentSpeedBuffPct;

    merged.customEventConfig = {
      vs: { ...defaults.customEventConfig.vs, ...(p.customEventConfig?.vs || {}) },
      kots: { ...defaults.customEventConfig.kots, ...(p.customEventConfig?.kots || {}) },
      custom: { ...defaults.customEventConfig.custom, ...(p.customEventConfig?.custom || {}) }
    };

    merged.batchConfigured = Boolean(merged.batchConfigured);
    merged.serverOnboardingDone = Boolean(merged.serverOnboardingDone);
    merged.stateNum = String(merged.stateNum || '').replace(/\D/g, '').slice(0, 8);
    if (!['', 'G1', 'G2', 'G3'].includes(merged.heroGen)) merged.heroGen = '';
    merged.serverStartDate = /^\d{4}-\d{2}-\d{2}$/.test(String(merged.serverStartDate || ''))
      ? String(merged.serverStartDate)
      : '';

    const anchorDay = Number(merged.duelDayAnchorValue);
    const anchorUtc = Number(merged.duelDayAnchorUtc);
    if (merged.duelDayAnchorValue !== null && Number.isInteger(anchorDay) && anchorDay >= 0 && anchorDay <= 6 && Number.isFinite(anchorUtc) && anchorUtc > 0) {
      merged.duelDayAnchorValue = anchorDay;
      merged.duelDayAnchorUtc = anchorUtc;
    } else {
      merged.duelDayAnchorValue = null;
      merged.duelDayAnchorUtc = null;
    }
    merged.batchSize = Math.max(1, parseInt(merged.batchSize, 10) || defaults.batchSize);
    merged.batchHours = Math.max(0, Math.min(999, parseInt(merged.batchHours, 10) || 0));
    merged.batchMins = Math.max(0, Math.min(59, parseInt(merged.batchMins, 10) || 0));
    if (merged.batchHours === 0 && merged.batchMins === 0) merged.batchMins = 1;

    if (!TROOP_TIERS.includes(merged.troopTier)) merged.troopTier = 'T9';
    const sanitizedPromo = sanitizePromotionTiers(merged.promoteFromTier, merged.promoteToTier);
    merged.promoteFromTier = sanitizedPromo.fromTier;
    merged.promoteToTier = sanitizedPromo.toTier;
    if (!['by_count', 'by_speedups', 'by_target_points'].includes(merged.calcMode)) {
      merged.calcMode = 'by_count';
    }
    if (!['new', 'promote'].includes(merged.troopMode)) {
      merged.troopMode = 'new';
    }
    return merged;
  } catch {
    return defaults;
  }
}

function loadSavedPlans() {
  try {
    const raw = localStorage.getItem(STORAGE_PLANS);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    if (!Array.isArray(arr)) return [];
    return arr
      .filter(p => p && typeof p.id === 'string' && /^[a-zA-Z0-9_-]+$/.test(p.id) && p.results)
      .slice(0, MAX_SAVED_PLANS);
  } catch {
    return [];
  }
}

function persistSavedPlans() {
  try {
    localStorage.setItem(STORAGE_PLANS, JSON.stringify(savedPlans.slice(0, MAX_SAVED_PLANS)));
  } catch {}
}

function loadVotes() {
  try {
    const raw = localStorage.getItem(STORAGE_VOTES);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function saveVotes(votes) {
  try {
    localStorage.setItem(STORAGE_VOTES, JSON.stringify(votes));
  } catch {}
}

function getClientId() {
  try {
    let cid = localStorage.getItem(STORAGE_CLIENT_ID);
    if (!cid) {
      cid = (window.crypto && typeof window.crypto.randomUUID === 'function')
        ? window.crypto.randomUUID()
        : `tactikops-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
      localStorage.setItem(STORAGE_CLIENT_ID, cid);
    }
    return cid;
  } catch {
    return `tactikops-ephemeral-${Date.now().toString(36)}`;
  }
}

let state = loadPersistedState();
let profile = loadProfile();
let weeklyPlanPrefs = loadWeeklyPlanPrefs();
let savedPlans = loadSavedPlans();
let votedTools = loadVotes();

const runtime = {
  viewMode: 'lobby', // 'lobby' | 'workspace'
  currentStep: 1,
  reducedMotion: window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  spatialRafId: null,
  spatialResizeBound: false,
  spatialState: { tx: 0, ty: 0, cx: 0, cy: 0, particles: [] },
  utcTimerId: null,
  lastUtcDateKey: null,
  lastCalcSnapshot: null,
  comparePlanIds: [],
  onboardingIsEdit: false,
  obDraftStateNum: '',
  obDraftDuelDay: null,
  obDraftHeroGen: '',
  setupStep: 1,
  setupIsEdit: false,
  setupDraftSpend: '',
  setupDraftGen: '',
  setupDraftCycleMode: 'day',
  setupDraftDuelDay: null,
  setupDraftStartDate: '',
  setupDraftRole: 'player',
  profileModalTab: 'setup', // 'setup' | 'sync'
  syncPrivacyMode: 'personal', // 'personal' | 'alliance'
  pendingVotes: new Set(),
  submittingSuggestion: false,
  confirmTimerId: null
};

function autoSave() {
  try {
    localStorage.setItem(STORAGE_STATE, JSON.stringify(state));
  } catch {}
}

function getCurrentServerProfile() {
  return resolveDistrictProfile(state.stateNum, state.heroGen);
}

function getCurrentTrackedDuelDay() {
  const prof = getCurrentServerProfile();
  if (state.serverStartDate && (profile.cycleMode === 'start_date' || state.duelDayAnchorValue === null)) {
    const ep = computeServerEpochFromStartDate(state.serverStartDate);
    if (ep) {
      const tracked = getTrackedAllianceDuelDay(ep.duelDay, ep.todayUtcMs, prof);
      return { ...tracked, serverAgeDays: ep.serverAgeDays, fromServerEpoch: true };
    }
  }
  const tracked = getTrackedAllianceDuelDay(state.duelDayAnchorValue, state.duelDayAnchorUtc, prof);
  return { ...tracked, serverAgeDays: null, fromServerEpoch: false };
}

function getEffectiveGen() {
  return getCurrentServerProfile().gen;
}

// Smart Focus Helpers (Desktop-only numeric focus prevents jarring mobile keyboard jump)
function isDesktopPointer() {
  return Boolean(window.matchMedia && window.matchMedia('(pointer: fine)').matches && window.innerWidth >= 768);
}

function smoothScrollToShell(shellId) {
  const shell = document.getElementById(shellId);
  if (!shell) return;
  const headerOffset = 72;
  const rect = shell.getBoundingClientRect();
  const targetY = Math.max(0, window.scrollY + rect.top - headerOffset);
  if (Math.abs(window.scrollY - targetY) > 24) {
    window.scrollTo({ top: targetY, behavior: runtime.reducedMotion ? 'auto' : 'smooth' });
  }
}

function smartFocusInput(inputId) {
  if (!isDesktopPointer()) return;
  const el = document.getElementById(inputId);
  if (el && typeof el.focus === 'function') {
    try { el.focus({ preventScroll: true }); } catch { el.focus(); }
  }
}

window.TACTIKOPS_UI = {
  isDesktopPointer,
  smoothScrollToShell,
  smartFocusInput
};

// ---------------------------------------------------------------------
// 1B. DYNAMIC BILINGUAL SWITCHER (AR / EN)
// ---------------------------------------------------------------------
function switchLanguage(lang) {
  setLang(lang);
  rerenderAllDynamicViews();
}

function rerenderAllDynamicViews() {
  renderWizardBreadcrumb();
  renderServerTacticalStrip();
  syncSpatialHotspotsStatus();
  renderUpcomingTools();
  renderAllianceDuelReminder();
  updateHeaderPlansBadge();

  if (runtime.currentStep === 1) renderStep1Cards();
  if (runtime.currentStep === 2) renderStep2All();
  if (runtime.currentStep === 3) renderStep3All();
  if (runtime.currentStep === 4) renderResultsScreen();

  const obModal = document.getElementById('modal-onboarding');
  if (obModal && !obModal.classList.contains('hidden')) {
    renderOnboardingPickers();
    renderOnboardingAutoPreview();
    const skipBtn = document.getElementById('btn-ob-skip');
    if (skipBtn) {
      skipBtn.textContent = runtime.onboardingIsEdit ? t('modals.obCloseNoEdit') : t('modals.obSkip');
    }
  }

  const plansModal = document.getElementById('modal-plans');
  if (plansModal && !plansModal.classList.contains('hidden')) {
    renderPlansModal();
  }

  const setupModal = document.getElementById('modal-smart-setup');
  if (setupModal && !setupModal.classList.contains('hidden')) {
    renderSmartSetupModal();
  }

  const icsModal = document.getElementById('modal-ics-export');
  if (icsModal && !icsModal.classList.contains('hidden')) {
    populateIcsWeekdaySelect();
  }

  const wpModal = document.getElementById('modal-alliance-plan');
  if (wpModal && !wpModal.classList.contains('hidden')) {
    renderWeeklyPlanCanvas();
  }

  if (window.TACTIKOPS_TOPUP && typeof window.TACTIKOPS_TOPUP.rerender === 'function') {
    window.TACTIKOPS_TOPUP.rerender();
  }
  if (window.TACTIKOPS_PRO && typeof window.TACTIKOPS_PRO.rerender === 'function') {
    window.TACTIKOPS_PRO.rerender();
  }
  if (window.TACTIKOPS_WAR && typeof window.TACTIKOPS_WAR.rerender === 'function') {
    window.TACTIKOPS_WAR.rerender();
  }
  if (window.TACTIKOPS_MOTION) {
    requestAnimationFrame(() => window.TACTIKOPS_MOTION.updateSlidingPill());
  }
}

function switchActiveTool(tool) {
  const proUnlocked = Boolean(window.TACTIKOPS_PRO && typeof window.TACTIKOPS_PRO.isQaUnlocked === 'function' && window.TACTIKOPS_PRO.isQaUnlocked());
  const warUnlocked = Boolean(window.TACTIKOPS_WAR && typeof window.TACTIKOPS_WAR.isQaUnlocked === 'function' && window.TACTIKOPS_WAR.isQaUnlocked());
  const activeTool = (tool === 'war' && warUnlocked)
    ? 'war'
    : (tool === 'pro' && proUnlocked)
      ? 'pro'
      : (tool === 'topup' ? 'topup' : 'troops');
  const isTroops = activeTool === 'troops';
  const isTopup = activeTool === 'topup';
  const isPro = activeTool === 'pro';
  const isWar = activeTool === 'war';

  const wizardEl = document.getElementById('wizard-shell');
  const topupEl = document.getElementById('topup-shell');
  const proEl = document.getElementById('pro-shell');
  const warEl = document.getElementById('war-shell');
  const tabTroops = document.getElementById('tool-tab-troops');
  const tabTopup = document.getElementById('tool-tab-topup');
  const tabPro = document.getElementById('tool-tab-pro');
  const tabWar = document.getElementById('tool-tab-war');

  if (wizardEl) wizardEl.classList.toggle('hidden', !isTroops);
  if (topupEl) topupEl.classList.toggle('hidden', !isTopup);
  if (proEl) proEl.classList.toggle('hidden', !isPro);
  if (warEl) warEl.classList.toggle('hidden', !isWar);

  if (tabTroops) {
    tabTroops.classList.toggle('is-active', isTroops);
    tabTroops.setAttribute('aria-pressed', String(isTroops));
  }
  if (tabTopup) {
    tabTopup.classList.toggle('is-active', isTopup);
    tabTopup.setAttribute('aria-pressed', String(isTopup));
  }
  if (tabPro) {
    tabPro.classList.toggle('is-active', isPro);
    tabPro.setAttribute('aria-pressed', String(isPro));
  }
  if (tabWar) {
    tabWar.classList.toggle('is-active', isWar);
    tabWar.setAttribute('aria-pressed', String(isWar));
  }

  if (isTopup && window.TACTIKOPS_TOPUP && typeof window.TACTIKOPS_TOPUP.render === 'function') {
    window.TACTIKOPS_TOPUP.render();
  }
  if (isPro && window.TACTIKOPS_PRO && typeof window.TACTIKOPS_PRO.render === 'function') {
    window.TACTIKOPS_PRO.render();
  }
  if (window.TACTIKOPS_WAR && typeof window.TACTIKOPS_WAR.setActive === 'function') {
    window.TACTIKOPS_WAR.setActive(isWar);
  }
  if (window.TACTIKOPS_MOTION) {
    requestAnimationFrame(() => window.TACTIKOPS_MOTION.updateSlidingPill());
  }

  window.scrollTo({ top: 0, behavior: runtime.reducedMotion ? 'auto' : 'smooth' });
}

// ---------------------------------------------------------------------
// 1C. SPATIAL LIVING DIORAMA (HERO MEDIA SLOT + 3D PARALLAX + CANVAS)
// ---------------------------------------------------------------------
function initHeroMediaSlot() {
  const slot = document.getElementById('hero-media-slot');
  if (!slot || !HERO_MEDIA_CONFIG) return;
  const cfg = HERO_MEDIA_CONFIG;
  const alt = escapeHtml(L(cfg.alt) || 'TactikOps Command Table');

  if (cfg.type === 'video' && Array.isArray(cfg.videoSources) && cfg.videoSources.length > 0) {
    const sourcesHtml = cfg.videoSources
      .map(s => `<source src="${escapeHtml(s.src)}" type="${escapeHtml(s.type)}" />`)
      .join('');
    slot.innerHTML = `
      <video class="spatial-media-el" autoplay muted loop playsinline preload="metadata" poster="${escapeHtml(cfg.poster || cfg.src || '')}">
        ${sourcesHtml}
      </video>
    `;
    return;
  }

  if (cfg.type === 'glb' && cfg.glbSrc) {
    if (!window.customElements || !window.customElements.get('model-viewer')) {
      const modScript = document.createElement('script');
      modScript.type = 'module';
      modScript.src = 'https://ajax.googleapis.com/ajax/libs/model-viewer/3.5.0/model-viewer.min.js';
      document.head.appendChild(modScript);
    }
    slot.innerHTML = `
      <model-viewer
        src="${escapeHtml(cfg.glbSrc)}"
        poster="${escapeHtml(cfg.poster || cfg.src || '')}"
        alt="${alt}"
        auto-rotate
        camera-controls
        disable-zoom
        interaction-prompt="none"
        class="spatial-media-el"
      ></model-viewer>
    `;
    return;
  }

  slot.innerHTML = `<img src="${escapeHtml(cfg.src)}" alt="${alt}" width="1280" height="720" loading="eager" decoding="async" class="spatial-media-el" />`;
}

function buildSpatialParticles(w, h) {
  const isMobile = window.innerWidth < 768;
  const count = isMobile ? 12 : 22;
  const arr = [];
  for (let i = 0; i < count; i++) {
    const depth = 0.45 + (i % 3) * 0.35; // far / mid / near parallax layers
    arr.push({
      x: Math.random() * w,
      y: Math.random() * h,
      z: depth,
      r: (0.65 + Math.random() * 1.1) * depth,
      vx: (Math.random() - 0.5) * 0.12 * depth,
      vy: (-0.05 - Math.random() * 0.11) * depth,
      a: (0.07 + Math.random() * 0.16) * Math.min(1, depth),
      amber: i % 4 === 0
    });
  }
  return arr;
}

function resizeSpatialCanvas() {
  const canvas = document.getElementById('spatial-ambient-canvas');
  const world = document.getElementById('spatial-world');
  if (!canvas || !world) return;
  const rect = world.getBoundingClientRect();
  if (rect.width < 10 || rect.height < 10) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  canvas.width = Math.round(rect.width * dpr);
  canvas.height = Math.round(rect.height * dpr);
  runtime.spatialState.particles = buildSpatialParticles(canvas.width, canvas.height);
}

function drawSpatialAmbientFrame(ts) {
  const canvas = document.getElementById('spatial-ambient-canvas');
  const stage = document.getElementById('spatial-stage-card');
  if (!canvas || !stage) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const s = runtime.spatialState;
  const ease = runtime.reducedMotion ? 1 : 0.085;
  s.cx += (s.tx - s.cx) * ease;
  s.cy += (s.ty - s.cy) * ease;

  if (!runtime.reducedMotion) {
    const tiltX = (-s.cy * 4.2).toFixed(3);
    const tiltY = (s.cx * 5.6).toFixed(3);
    stage.style.setProperty('--px', s.cx.toFixed(4));
    stage.style.setProperty('--py', s.cy.toFixed(4));
    stage.style.setProperty('--tilt-x', `${tiltX}deg`);
    stage.style.setProperty('--tilt-y', `${tiltY}deg`);
  }

  const w = canvas.width;
  const h = canvas.height;
  if (w < 10 || h < 10) return;

  ctx.clearRect(0, 0, w, h);

  // 1. Soft Volumetric Dim Amber Key Light Cone (Upper-Left Studio Beam — 1% Amber Discipline)
  const gx = w * (0.24 + s.cx * 0.045);
  const gy = h * (0.22 + s.cy * 0.035);
  const grad = ctx.createRadialGradient(gx, gy, w * 0.02, gx, gy, Math.max(w, h) * 0.62);
  grad.addColorStop(0, 'rgba(255, 107, 26, 0.085)');
  grad.addColorStop(0.45, 'rgba(217, 119, 36, 0.03)');
  grad.addColorStop(1, 'rgba(5, 6, 8, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // 2. Animated Perspective Depth Grid Lines (Calm Tactical Table Depth)
  const tSec = runtime.reducedMotion ? 0 : ((ts || 0) * 0.001);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.028)';
  ctx.lineWidth = 1;
  const horizonY = h * 0.24;
  const centerX = w * (0.5 + s.cx * 0.022);
  ctx.beginPath();
  for (let i = -5; i <= 5; i++) {
    ctx.moveTo(centerX + i * (w * 0.058), horizonY);
    ctx.lineTo(centerX + i * (w * 0.21), h);
  }
  const rows = 5;
  const scrollOffset = runtime.reducedMotion ? 0 : ((tSec * 0.14) % 1);
  for (let r = 0; r < rows; r++) {
    const tNorm = (r + scrollOffset) / rows;
    const ry = horizonY + (h - horizonY) * (tNorm * tNorm);
    ctx.moveTo(0, ry);
    ctx.lineTo(w, ry);
  }
  ctx.stroke();

  // 2B. Calm Dim Amber Tactical Radar Sweep (1% Amber Discipline, Zero Neon)
  const rCx = w * (0.5 + s.cx * 0.015);
  const rCy = h * (0.54 + s.cy * 0.015);
  const rMax = Math.min(w, h) * 0.44;
  const sweepAngle = runtime.reducedMotion ? -Math.PI * 0.28 : ((tSec * 0.42) % (Math.PI * 2));
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.032)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(rCx, rCy, rMax * 0.55, 0, Math.PI * 2);
  ctx.moveTo(rCx + rMax, rCy);
  ctx.arc(rCx, rCy, rMax, 0, Math.PI * 2);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(rCx, rCy);
  ctx.arc(rCx, rCy, rMax, sweepAngle - 0.36, sweepAngle);
  ctx.closePath();
  ctx.fillStyle = 'rgba(255, 107, 26, 0.045)';
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(rCx, rCy);
  ctx.lineTo(rCx + Math.cos(sweepAngle) * rMax, rCy + Math.sin(sweepAngle) * rMax);
  ctx.strokeStyle = 'rgba(255, 176, 103, 0.22)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.restore();

  // 3. Lightweight Depth-Layered Atmospheric Particles (Paused Off-Lobby)
  const pts = s.particles;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    if (!runtime.reducedMotion) {
      p.x += p.vx + s.cx * 0.08 * (p.z || 1);
      p.y += p.vy + s.cy * 0.04 * (p.z || 1);
      if (p.y < -4) { p.y = h + 4; p.x = Math.random() * w; }
      if (p.x < -4) p.x = w + 4;
      if (p.x > w + 4) p.x = -4;
    }
    const pulse = runtime.reducedMotion ? 1 : (0.72 + 0.28 * Math.sin(tSec * 1.1 + i));
    ctx.fillStyle = p.amber
      ? `rgba(255, 176, 103, ${(p.a * pulse).toFixed(3)})`
      : `rgba(234, 236, 239, ${(p.a * 0.65 * pulse).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function stopSpatialLoop() {
  if (runtime.spatialRafId !== null) {
    cancelAnimationFrame(runtime.spatialRafId);
    runtime.spatialRafId = null;
  }
}

function startSpatialLoop() {
  stopSpatialLoop();
  if (runtime.viewMode !== 'lobby') return;
  resizeSpatialCanvas();
  if (runtime.reducedMotion) {
    drawSpatialAmbientFrame(0);
    return;
  }
  const tick = ts => {
    if (runtime.viewMode !== 'lobby' || document.hidden) {
      runtime.spatialRafId = null;
      return;
    }
    drawSpatialAmbientFrame(ts);
    runtime.spatialRafId = requestAnimationFrame(tick);
  };
  runtime.spatialRafId = requestAnimationFrame(tick);
}

function initSpatialParallaxAndCanvas() {
  const stage = document.getElementById('spatial-stage-card');
  if (!stage) return;

  const setTargetFromClient = (clientX, clientY) => {
    const rect = stage.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = ((clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((clientY - rect.top) / rect.height - 0.5) * 2;
    runtime.spatialState.tx = Math.max(-1, Math.min(1, nx));
    runtime.spatialState.ty = Math.max(-1, Math.min(1, ny));
  };

  stage.addEventListener('mousemove', e => {
    if (runtime.reducedMotion) return;
    setTargetFromClient(e.clientX, e.clientY);
  }, { passive: true });

  stage.addEventListener('mouseleave', () => {
    runtime.spatialState.tx = 0;
    runtime.spatialState.ty = 0;
  }, { passive: true });

  stage.addEventListener('touchmove', e => {
    if (runtime.reducedMotion || !e.touches || !e.touches[0]) return;
    setTargetFromClient(e.touches[0].clientX, e.touches[0].clientY);
  }, { passive: true });

  stage.addEventListener('touchend', () => {
    runtime.spatialState.tx = 0;
    runtime.spatialState.ty = 0;
  }, { passive: true });

  if (typeof window.DeviceOrientationEvent !== 'undefined' && !runtime.reducedMotion) {
    window.addEventListener('deviceorientation', e => {
      if (runtime.viewMode !== 'lobby') return;
      if (typeof e.gamma === 'number' && typeof e.beta === 'number') {
        runtime.spatialState.tx = Math.max(-1, Math.min(1, e.gamma / 28));
        runtime.spatialState.ty = Math.max(-1, Math.min(1, (e.beta - 45) / 28));
      }
    }, { passive: true });
  }

  if (!runtime.spatialResizeBound) {
    runtime.spatialResizeBound = true;
    window.addEventListener('resize', () => {
      if (runtime.viewMode === 'lobby') {
        resizeSpatialCanvas();
        if (runtime.reducedMotion) drawSpatialAmbientFrame(0);
      }
    }, { passive: true });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) stopSpatialLoop();
      else if (runtime.viewMode === 'lobby') startSpatialLoop();
    });
  }

  startSpatialLoop();
}

function enterToolFromDiorama(tool) {
  runtime.viewMode = 'workspace';
  stopSpatialLoop();
  const stage = document.getElementById('spatial-diorama-stage');
  const ws = document.getElementById('workspace-view');
  if (stage) stage.classList.add('hidden');
  if (ws) ws.classList.remove('hidden');
  switchActiveTool(tool || 'troops');
}

function returnToSpatialLobby() {
  runtime.viewMode = 'lobby';
  const stage = document.getElementById('spatial-diorama-stage');
  const ws = document.getElementById('workspace-view');
  if (ws) ws.classList.add('hidden');
  if (stage) stage.classList.remove('hidden');
  if (window.TACTIKOPS_WAR && typeof window.TACTIKOPS_WAR.setActive === 'function') {
    window.TACTIKOPS_WAR.setActive(false);
  }
  syncSpatialHotspotsStatus();
  renderServerTacticalStrip();
  startSpatialLoop();
  window.scrollTo({ top: 0, behavior: runtime.reducedMotion ? 'auto' : 'smooth' });
}

function onWarHotspotClick() {
  const warUnlocked = Boolean(window.TACTIKOPS_WAR && typeof window.TACTIKOPS_WAR.isQaUnlocked === 'function' && window.TACTIKOPS_WAR.isQaUnlocked());
  if (warUnlocked) {
    enterToolFromDiorama('war');
    return;
  }
  syncSpatialHotspotsStatus();
  openModal('modal-war-lock');
}

function openDecisionDrawerModal() {
  renderServerTacticalStrip();
  openModal('modal-decision-drawer');
}

function syncSpatialHotspotsStatus() {
  const warUnlocked = Boolean(window.TACTIKOPS_WAR && typeof window.TACTIKOPS_WAR.isQaUnlocked === 'function' && window.TACTIKOPS_WAR.isQaUnlocked());
  const topupUnlocked = Boolean(window.TACTIKOPS_TOPUP && typeof window.TACTIKOPS_TOPUP.isQaUnlocked === 'function' && window.TACTIKOPS_TOPUP.isQaUnlocked());
  const proUnlocked = Boolean(window.TACTIKOPS_PRO && typeof window.TACTIKOPS_PRO.isQaUnlocked === 'function' && window.TACTIKOPS_PRO.isQaUnlocked());

  const warTag = document.getElementById('hotspot-war-status');
  if (warTag) {
    warTag.textContent = warUnlocked ? t('spatial.statusPreview') : t('spatial.statusLocked');
    warTag.classList.toggle('is-unlocked', warUnlocked);
  }
  const topupTag = document.getElementById('hotspot-topup-status');
  if (topupTag) {
    topupTag.textContent = topupUnlocked ? t('spatial.statusPreview') : t('spatial.statusLocked');
    topupTag.classList.toggle('is-unlocked', topupUnlocked);
  }
  const proPill = document.getElementById('hotspot-pro-pill');
  if (proPill) {
    proPill.classList.toggle('hidden', !proUnlocked);
  }
  const warInterestBtn = document.getElementById('btn-war-lock-interest');
  if (warInterestBtn) {
    const voted = hasVotedTool('alliance_war_room');
    warInterestBtn.disabled = voted;
    warInterestBtn.className = voted
      ? 'btn-ghost w-full py-2.5 px-5 text-sm opacity-75 cursor-default'
      : 'btn-molten w-full py-2.5 px-5 text-sm';
    warInterestBtn.textContent = voted ? t('upcoming.interestDoneBtn') : t('upcoming.interestBtn');
  }
}

// ---------------------------------------------------------------------
// 2. FORMATTING & ESCAPING HELPERS
// ---------------------------------------------------------------------
function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function fmtNum(n) {
  const num = Number(n);
  if (!Number.isFinite(num)) return '0';
  return Math.round(num).toLocaleString('en-US');
}

function formatDurationAr(totalSeconds) {
  const s = Math.max(0, Math.round(Number(totalSeconds) || 0));
  const days = Math.floor(s / 86400);
  const hours = Math.floor((s % 86400) / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  const parts = [];
  const isEn = getLang() === 'en';
  if (days > 0) parts.push(isEn ? `${days}${t('duration.day')}` : `${days}${t('duration.day')}`);
  if (hours > 0) parts.push(`${hours}${t('duration.hour')}`);
  if (mins > 0) parts.push(`${mins}${t('duration.min')}`);
  if (parts.length === 0) {
    parts.push(secs > 0 ? `${secs}${t('duration.sec')}` : t('duration.zero'));
  }
  return parts.join(t('duration.join'));
}

function formatDurationCompact(totalSeconds) {
  const s = Math.max(0, Math.round(Number(totalSeconds) || 0));
  const days = Math.floor(s / 86400);
  const hours = Math.floor((s % 86400) / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const d = t('duration.cDay');
  const h = t('duration.cHour');
  const m = t('duration.cMin');
  if (days > 0) return `${days}${d} ${hours}${h} ${mins}${m}`;
  if (hours > 0) return `${hours}${h} ${mins}${m}`;
  return `${mins}${m}`;
}

// ---------------------------------------------------------------------
// 3. CORE TROOP CALCULATOR MATH ENGINE (Delegates to Pure Engine in data.js)
// ---------------------------------------------------------------------
function getCampCalibration() {
  return resolveCalibrationAndSpeed(state);
}

function getEventPointsInfo() {
  return resolveEventPoints(state);
}

function computeCalculation() {
  const snap = computeTrainingPlan(state);
  runtime.lastCalcSnapshot = snap;
  return snap;
}

// ---------------------------------------------------------------------
// 4. SMART FOCUS FLOW NAVIGATION, PROGRESS BAR & BREADCRUMB SUMMARY
// ---------------------------------------------------------------------
function goToStep(stepNum, scrollToWizard = false, autoFocusField = false) {
  if (runtime.confirmTimerId) {
    clearTimeout(runtime.confirmTimerId);
    runtime.confirmTimerId = null;
  }

  const s = Math.max(1, Math.min(4, stepNum));
  runtime.currentStep = s;

  for (let i = 1; i <= 4; i++) {
    const panel = document.getElementById(`wizard-step-${i}`);
    if (panel) panel.classList.toggle('hidden', i !== runtime.currentStep);
  }

  renderWizardBreadcrumb();

  if (runtime.currentStep === 1) renderStep1Cards();
  if (runtime.currentStep === 2) {
    renderStep2All();
    if (autoFocusField) {
      const targetId = state.calcMode === 'by_speedups'
        ? 'inp-speedDays'
        : state.calcMode === 'by_target_points'
          ? 'inp-targetPoints'
          : 'inp-targetTroopCount';
      setTimeout(() => smartFocusInput(targetId), 60);
    }
  }
  if (runtime.currentStep === 3) {
    renderStep3All();
    if (autoFocusField) {
      setTimeout(() => smartFocusInput('inp-batchSize'), 60);
    }
  }
  if (runtime.currentStep === 4) renderResultsScreen();

  const activePanel = document.getElementById(`wizard-step-${runtime.currentStep}`);
  if (activePanel && window.TACTIKOPS_MOTION) {
    window.TACTIKOPS_MOTION.reveal(activePanel);
  }

  if (scrollToWizard) {
    smoothScrollToShell('wizard-shell');
  }
}

function jumpToStep(stepNum) {
  goToStep(stepNum, true, false);
}

function renderWizardBreadcrumb() {
  const fill = document.getElementById('wizard-progress-fill');
  if (fill) {
    fill.style.width = `${runtime.currentStep * 25}%`;
  }

  const bar = document.getElementById('wizard-crumb-bar');
  if (!bar) return;

  const modeObj = CALC_MODES.find(m => m.id === state.calcMode) || CALC_MODES[0];
  const unitObj = TROOP_CLASSES.find(u => u.id === state.troopClass) || TROOP_CLASSES[0];
  const tierSummary = state.troopMode === 'promote'
    ? `${state.promoteFromTier}→${state.promoteToTier}`
    : state.troopTier;
  const cal = getCampCalibration();

  const crumbs = [
    {
      step: 1,
      html: `<span>${escapeHtml(runtime.currentStep > 1 ? L(modeObj.short) : t('stepper.step1'))}</span>`
    },
    {
      step: 2,
      html: runtime.currentStep > 2
        ? `${unitObj.svg}<span>${escapeHtml(L(unitObj.label))} • <span class="mono-num ltr-num" dir="ltr">${escapeHtml(tierSummary)}</span></span>`
        : `<span>${escapeHtml(t('stepper.step2'))}</span>`
    },
    {
      step: 3,
      html: `<span>${escapeHtml((runtime.currentStep > 3 || state.batchConfigured)
        ? `${fmtNum(cal.effectiveBatchSize)} / ${formatDurationCompact(cal.effectiveBatchSec)}`
        : t('stepper.step3'))}</span>`
    },
    {
      step: 4,
      html: `<span>${escapeHtml(t('stepper.step4'))}</span>`
    }
  ];

  const html = crumbs.map((c, idx) => {
    const isCurrent = runtime.currentStep === c.step;
    const isDone = runtime.currentStep > c.step;
    const cls = isCurrent ? 'is-current' : (isDone ? 'is-done' : '');
    const sep = idx > 0 ? '<span class="focus-crumb-sep" aria-hidden="true">/</span>' : '';
    return `${sep}<button type="button" id="stepper-btn-${c.step}" onclick="jumpToStep(${c.step})" class="focus-crumb-btn ${cls}" ${isCurrent ? 'aria-current="step"' : ''}>${c.html}</button>`;
  }).join('');

  bar.innerHTML = `
    <div class="focus-crumb-list">${html}</div>
    <span class="focus-step-index ltr-num" dir="ltr"><strong>0${runtime.currentStep}</strong> / 04</span>
  `;
}

function updateHeaderPlansBadge() {
  const btn = document.getElementById('header-plans-btn');
  const badge = document.getElementById('header-plans-count');
  const count = savedPlans.length;
  if (btn) btn.classList.toggle('has-plans', count > 0);
  if (badge) {
    badge.textContent = String(count);
    badge.classList.toggle('hidden', count === 0);
  }
}

// ---------------------------------------------------------------------
// 5. STEP 1 — CHOOSE GOAL (180ms Confirmation + Smooth Focus Advance)
// ---------------------------------------------------------------------
function renderStep1Cards() {
  const grid = document.getElementById('step1-cards-grid');
  if (!grid) return;
  const ctaText = t('step1.cta');
  const arrow = t('step1.arrow');

  grid.innerHTML = CALC_MODES.map(m => {
    const selected = state.calcMode === m.id;
    return `
      <button type="button" data-goal-id="${m.id}" onclick="selectStep1Goal('${m.id}', this)" class="goal-card ${selected ? 'is-selected' : ''}">
        <div class="space-y-2">
          <div class="flex items-center justify-between gap-2">
            <span class="choice-icon-wrap">${m.svg || ''}</span>
            <span class="mono-num text-xs font-bold ${selected ? 'text-accent' : 'text-muted'}">${m.num}</span>
          </div>
          <div class="space-y-0.5">
            <h3 class="font-display text-base font-extrabold text-[#EAECEF] leading-snug">${escapeHtml(L(m.title))}</h3>
            <p class="text-xs text-muted leading-relaxed">${escapeHtml(L(m.desc))}</p>
          </div>
        </div>
        <div class="pt-2 border-t border-white/[0.07] flex items-center justify-between text-xs font-bold text-accent-2">
          <span>${escapeHtml(ctaText)}</span>
          <span aria-hidden="true">${arrow}</span>
        </div>
      </button>
    `;
  }).join('');
}

function selectStep1Goal(modeId, btnEl) {
  state.calcMode = modeId;
  autoSave();
  renderWizardBreadcrumb();

  const cards = document.querySelectorAll('#step1-cards-grid .goal-card');
  cards.forEach(c => c.classList.remove('is-selected', 'is-confirming'));
  if (btnEl) btnEl.classList.add('is-selected', 'is-confirming');

  if (runtime.confirmTimerId) clearTimeout(runtime.confirmTimerId);
  runtime.confirmTimerId = setTimeout(() => {
    runtime.confirmTimerId = null;
    goToStep(2, true, true);
  }, runtime.reducedMotion ? 0 : 140);
}

// ---------------------------------------------------------------------
// 6. STEP 2 — UNIT, TIER, EVENT & VOLUME
// ---------------------------------------------------------------------
function renderStep2All() {
  const modeObj = CALC_MODES.find(m => m.id === state.calcMode) || CALC_MODES[0];
  const caption = document.getElementById('step2-mode-caption');
  if (caption) caption.textContent = t('step2.modeCaption', { title: L(modeObj.title) });

  renderOperationSwitcher();
  renderTierSelector();
  renderUnitClasses();
  renderEventPresets();
  renderEventPointsPanel();
  renderCalcModeInputs();
  renderStep2NavBar();
}

function renderStep2NavBar() {
  const nav = document.getElementById('step2-nav-bar');
  const sumEl = document.getElementById('step2-controls-summary');

  if (sumEl) {
    const opStr = state.troopMode === 'promote'
      ? `${state.promoteFromTier}→${state.promoteToTier}`
      : state.troopTier;
    const evObj = TROOP_EVENT_PRESETS.find(p => p.id === state.troopEventPreset) || TROOP_EVENT_PRESETS[0];
    sumEl.textContent = `${opStr} • ${L(evObj.title)}`;
  }

  if (!nav) return;

  if (state.batchConfigured) {
    nav.innerHTML = `
      <button type="button" id="btn-fast-calc" onclick="goToStep(4, true)" class="btn-molten w-full py-3 px-6 text-sm sm:text-base flex items-center justify-center">
        <span>${escapeHtml(t('step2.fastCalc'))}</span>
      </button>
    `;
  } else {
    nav.innerHTML = `
      <button type="button" id="btn-to-step3" onclick="goToStep(3, true, true)" class="btn-molten w-full py-3 px-6 text-sm sm:text-base flex items-center justify-center">
        <span>${escapeHtml(t('step2.nextBatch'))}</span>
      </button>
    `;
  }
}

function setTroopMode(mode) {
  if (mode !== 'new' && mode !== 'promote') return;
  state.troopMode = mode;
  autoSave();
  renderWizardBreadcrumb();
  renderOperationSwitcher();
  renderTierSelector();
  renderEventPointsPanel();
  renderCalcModeInputs();
  renderStep2NavBar();
}

function setTroopClass(cls) {
  state.troopClass = cls;
  autoSave();
  renderWizardBreadcrumb();
  renderUnitClasses();
}

function setTroopTier(tier) {
  state.troopTier = tier;
  autoSave();
  renderWizardBreadcrumb();
  renderTierSelector();
  renderEventPointsPanel();
  renderStep2NavBar();
}

function setPromoteFrom(tier) {
  const fromIdx = getTierIndex(tier);
  if (fromIdx >= 9) return;
  state.promoteFromTier = tier;
  if (getTierIndex(state.promoteToTier) <= fromIdx) {
    state.promoteToTier = TROOP_TIERS[fromIdx + 1];
  }
  autoSave();
  renderWizardBreadcrumb();
  renderTierSelector();
  renderEventPointsPanel();
  renderStep2NavBar();
}

function setPromoteTo(tier) {
  const toIdx = getTierIndex(tier);
  const fromIdx = getTierIndex(state.promoteFromTier);
  if (toIdx <= fromIdx) return;
  state.promoteToTier = tier;
  autoSave();
  renderWizardBreadcrumb();
  renderTierSelector();
  renderEventPointsPanel();
  renderStep2NavBar();
}

function setTroopEventPreset(presetId) {
  state.troopEventPreset = presetId;
  autoSave();
  renderEventPresets();
  renderEventPointsPanel();
  renderStep2NavBar();
}

function normalizeDigits(val) {
  return String(val ?? '')
    .replace(/[٠-٩]/g, d => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, d => String(d.charCodeAt(0) - 0x06F0))
    .replace(/٫/g, '.');
}

function onCustomEventInput(presetId, field, rawVal) {
  if (!state.customEventConfig[presetId]) {
    state.customEventConfig[presetId] = { troopPts: '', speedupPtsPerMin: '' };
  }
  state.customEventConfig[presetId][field] = normalizeDigits(rawVal);
  autoSave();
}

function addTroopCount(delta) {
  state.targetTroopCount = Math.max(0, (parseInt(state.targetTroopCount, 10) || 0) + delta);
  const el = document.getElementById('inp-targetTroopCount');
  if (el) el.value = state.targetTroopCount;
  autoSave();
}

function clearTroopCount() {
  state.targetTroopCount = 0;
  const el = document.getElementById('inp-targetTroopCount');
  if (el) el.value = 0;
  autoSave();
}

function onTroopCountInput(val) {
  state.targetTroopCount = Math.max(0, parseInt(normalizeDigits(val), 10) || 0);
  autoSave();
}

function setSpeedupPreset(days) {
  state.speedDays = days;
  state.speedHours = 0;
  state.speedMins = 0;
  const dEl = document.getElementById('inp-speedDays');
  const hEl = document.getElementById('inp-speedHours');
  const mEl = document.getElementById('inp-speedMins');
  if (dEl) dEl.value = days;
  if (hEl) hEl.value = 0;
  if (mEl) mEl.value = 0;
  autoSave();
}

function onSpeedupInput(field, val) {
  const n = Math.max(0, parseInt(normalizeDigits(val), 10) || 0);
  state[field] = field === 'speedMins' ? Math.min(59, n) : field === 'speedHours' ? Math.min(23, n) : Math.min(999, n);
  autoSave();
}

function addTargetPoints(delta) {
  state.targetPoints = Math.max(0, (parseInt(state.targetPoints, 10) || 0) + delta);
  const el = document.getElementById('inp-targetPoints');
  if (el) el.value = state.targetPoints;
  autoSave();
}

function clearTargetPoints() {
  state.targetPoints = 0;
  const el = document.getElementById('inp-targetPoints');
  if (el) el.value = 0;
  autoSave();
}

function onTargetPointsInput(val) {
  state.targetPoints = Math.max(0, parseInt(normalizeDigits(val), 10) || 0);
  autoSave();
}

function renderOperationSwitcher() {
  const btnNew = document.getElementById('op-btn-new');
  const btnPro = document.getElementById('op-btn-promote');
  if (btnNew) btnNew.classList.toggle('is-active', state.troopMode === 'new');
  if (btnPro) btnPro.classList.toggle('is-active', state.troopMode === 'promote');
}

function renderUnitClasses() {
  const box = document.getElementById('unit-class-grid');
  if (!box) return;
  box.innerHTML = TROOP_CLASSES.map(c => {
    const label = L(c.label);
    const alt = L(c.alt) || label;
    const selected = state.troopClass === c.id;
    return `
      <button type="button" data-unit="${c.id}" onclick="setTroopClass('${c.id}')" class="unit-showcase-card ${selected ? 'is-selected' : ''}" aria-pressed="${selected}">
        <div class="unit-stage">
          <img src="${c.img}" alt="${escapeHtml(alt)}" width="480" height="640" loading="eager" decoding="async" class="unit-showcase-img" />
        </div>
        <div class="unit-card-footer">
          ${c.svg}
          <strong class="unit-card-name">${escapeHtml(label)}</strong>
        </div>
        <span class="unit-lock-bar" aria-hidden="true"></span>
      </button>
    `;
  }).join('');
}

function renderTierSelector() {
  const box = document.getElementById('tier-selector-container');
  if (!box) return;
  const arrow = getLang() === 'en' ? '→' : '←';

  if (state.troopMode === 'new') {
    box.innerHTML = `
      <div class="flex items-center justify-between gap-2">
        <span class="text-xs font-bold text-muted uppercase tracking-wider">${escapeHtml(t('step2.tierLabel'))}</span>
        <span class="mono-num text-xs font-bold text-accent-2">${escapeHtml(state.troopTier)}</span>
      </div>
      <div class="grid grid-cols-5 sm:grid-cols-10 gap-1.5">
        ${TROOP_TIERS.map(tier => `
          <button type="button" onclick="setTroopTier('${tier}')" class="tier-btn mono-num ${state.troopTier === tier ? 'is-active' : ''}">${tier}</button>
        `).join('')}
      </div>
    `;
  } else {
    const fromIdx = getTierIndex(state.promoteFromTier);
    box.innerHTML = `
      <div class="space-y-3">
        <div class="flex items-center justify-between gap-2">
          <span class="text-xs font-bold text-muted uppercase tracking-wider">${escapeHtml(t('step2.promoPath'))}</span>
          <span class="mono-num text-xs font-bold text-accent-2">${state.promoteFromTier} ${arrow} ${state.promoteToTier}</span>
        </div>

        <div class="space-y-1.5">
          <span class="text-xs font-semibold text-[#B4BAC5] block">${escapeHtml(t('step2.promoFrom'))}</span>
          <div class="grid grid-cols-5 sm:grid-cols-9 gap-1.5">
            ${TROOP_TIERS.slice(0, 9).map(tier => `
              <button type="button" onclick="setPromoteFrom('${tier}')" class="tier-btn mono-num ${state.promoteFromTier === tier ? 'is-active' : ''}">${tier}</button>
            `).join('')}
          </div>
        </div>

        <div class="space-y-1.5">
          <span class="text-xs font-semibold text-[#B4BAC5] block">${escapeHtml(t('step2.promoTo'))}</span>
          <div class="grid grid-cols-5 sm:grid-cols-9 gap-1.5">
            ${TROOP_TIERS.slice(1).map(tier => {
              const disabled = getTierIndex(tier) <= fromIdx;
              return `
                <button type="button" ${disabled ? 'disabled' : ''} onclick="setPromoteTo('${tier}')" class="tier-btn mono-num ${state.promoteToTier === tier ? 'is-active' : ''}">${tier}</button>
              `;
            }).join('')}
          </div>
        </div>
      </div>
    `;
  }
}

function renderEventPresets() {
  const box = document.getElementById('event-presets-grid');
  if (!box) return;
  box.innerHTML = TROOP_EVENT_PRESETS.map(p => {
    const active = state.troopEventPreset === p.id;
    return `
      <button type="button" onclick="setTroopEventPreset('${p.id}')" class="event-choice-btn ${active ? 'is-active' : ''}">
        <strong class="text-sm block leading-snug text-[#EAECEF]">${escapeHtml(L(p.title))}</strong>
        <span class="text-xs block mt-0.5 ${active ? 'text-accent-2' : 'text-muted'}">${escapeHtml(L(p.badge))}</span>
      </button>
    `;
  }).join('');
}

function renderEventPointsPanel() {
  const box = document.getElementById('event-points-panel');
  if (!box) return;
  const ev = getEventPointsInfo();
  const calBadge = ev.isPointsCalibrated
    ? `<span class="cal-status-badge is-calibrated">${escapeHtml(t('step2.tableCalibratedBadge'))}</span>`
    : `<span class="cal-status-badge">${escapeHtml(t('step2.tableDefaultBadge'))}</span>`;
  const vsNote = state.troopEventPreset === 'vs'
    ? `<p class="text-[11.5px] text-accent-2/90">${escapeHtml(t('step2.vsDayNote'))}</p>`
    : '';

  if (ev.preset.verified || ev.isPointsCalibrated) {
    const activeDetail = state.troopMode === 'promote'
      ? t('step2.promoDiffDetail', {
          from: state.promoteFromTier,
          to: state.promoteToTier,
          toPts: ev.toPts,
          fromPts: ev.fromPts,
          pts: ev.troopPts
        })
      : t('step2.newPtsDetail', { tier: state.troopTier, pts: ev.troopPts });

    if (ev.preset.verified) {
      box.innerHTML = `
        <div class="flex flex-wrap items-center justify-between gap-2 text-xs text-muted pt-1">
          <span>${activeDetail}</span>
          <div class="flex items-center gap-2 flex-wrap">
            <span class="mono-num text-[11px]">T1=5 … T9=88 • T10=118</span>
            ${calBadge}
          </div>
        </div>
      `;
      return;
    }
  }

  const cfg = state.customEventConfig[ev.preset.id] || { troopPts: '', speedupPtsPerMin: '' };
  const troopLabel = state.troopMode === 'promote'
    ? t('step2.customPromoLabel', { from: state.promoteFromTier, to: state.promoteToTier })
    : t('step2.customNewLabel', { tier: state.troopTier });

  box.innerHTML = `
    <div class="pt-2 space-y-2.5">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <p class="text-xs text-accent-2">${t('step2.customEventWarn', { title: escapeHtml(L(ev.preset.title)) })}</p>
        ${calBadge}
      </div>
      ${vsNote}
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <div>
          <label for="inp-custom-troopPts" class="text-xs font-bold text-[#B4BAC5] block mb-1">${escapeHtml(troopLabel)}</label>
          <input id="inp-custom-troopPts" type="text" lang="en" dir="ltr" inputmode="decimal" placeholder="${escapeHtml(t('step2.customTroopPh'))}" value="${escapeHtml(cfg.troopPts)}" oninput="onCustomEventInput('${ev.preset.id}', 'troopPts', this.value)" class="tactik-input w-full px-3 py-2 mono-num text-center" />
        </div>
        <div>
          <label for="inp-custom-speedupPts" class="text-xs font-bold text-[#B4BAC5] block mb-1">${escapeHtml(t('step2.customSpeedLabel'))}</label>
          <input id="inp-custom-speedupPts" type="text" lang="en" dir="ltr" inputmode="decimal" placeholder="${escapeHtml(t('step2.customSpeedPh'))}" value="${escapeHtml(cfg.speedupPtsPerMin)}" oninput="onCustomEventInput('${ev.preset.id}', 'speedupPtsPerMin', this.value)" class="tactik-input w-full px-3 py-2 mono-num text-center" />
        </div>
      </div>
    </div>
  `;
}

function renderCalcModeInputs() {
  const box = document.getElementById('calc-mode-input-area');
  if (!box) return;

  if (state.calcMode === 'by_count') {
    const q = state.troopMode === 'promote' ? t('step2.askTroopsPromote') : t('step2.askTroopsNew');
    box.innerHTML = `
      <div class="space-y-2.5">
        <label for="inp-targetTroopCount" class="text-sm font-bold text-[#EAECEF] block">${escapeHtml(q)}</label>
        <input id="inp-targetTroopCount" type="text" lang="en" dir="ltr" inputmode="numeric" value="${state.targetTroopCount}" oninput="onTroopCountInput(this.value)" class="tactik-input w-full px-4 py-3 mono-num text-2xl font-extrabold text-center" />
        <div class="flex flex-wrap gap-1.5">
          <button type="button" onclick="addTroopCount(1000)" class="quick-chip mono-num">+1K</button>
          <button type="button" onclick="addTroopCount(5000)" class="quick-chip mono-num">+5K</button>
          <button type="button" onclick="addTroopCount(10000)" class="quick-chip mono-num">+10K</button>
          <button type="button" onclick="addTroopCount(50000)" class="quick-chip mono-num">+50K</button>
          <button type="button" onclick="clearTroopCount()" class="quick-chip quick-chip-clear mr-auto rtl-mr-auto">${escapeHtml(t('step2.clear'))}</button>
        </div>
      </div>
    `;
  } else if (state.calcMode === 'by_speedups') {
    box.innerHTML = `
      <div class="space-y-2.5">
        <span class="text-sm font-bold text-[#EAECEF] block">${escapeHtml(t('step2.askSpeedups'))}</span>
        <div class="grid grid-cols-3 gap-2">
          <div>
            <label for="inp-speedDays" class="text-xs text-muted block mb-1">${escapeHtml(t('step2.days'))}</label>
            <input id="inp-speedDays" type="text" lang="en" dir="ltr" inputmode="numeric" value="${state.speedDays}" oninput="onSpeedupInput('speedDays', this.value)" class="tactik-input w-full px-2 py-2.5 mono-num text-xl font-extrabold text-center" />
          </div>
          <div>
            <label for="inp-speedHours" class="text-xs text-muted block mb-1">${escapeHtml(t('step2.hours'))}</label>
            <input id="inp-speedHours" type="text" lang="en" dir="ltr" inputmode="numeric" value="${state.speedHours}" oninput="onSpeedupInput('speedHours', this.value)" class="tactik-input w-full px-2 py-2.5 mono-num text-xl font-extrabold text-center" />
          </div>
          <div>
            <label for="inp-speedMins" class="text-xs text-muted block mb-1">${escapeHtml(t('step2.mins'))}</label>
            <input id="inp-speedMins" type="text" lang="en" dir="ltr" inputmode="numeric" value="${state.speedMins}" oninput="onSpeedupInput('speedMins', this.value)" class="tactik-input w-full px-2 py-2.5 mono-num text-xl font-extrabold text-center" />
          </div>
        </div>
        <div class="flex flex-wrap gap-1.5">
          <button type="button" onclick="setSpeedupPreset(1)" class="quick-chip mono-num">${escapeHtml(t('step2.day1'))}</button>
          <button type="button" onclick="setSpeedupPreset(3)" class="quick-chip mono-num">${escapeHtml(t('step2.day3'))}</button>
          <button type="button" onclick="setSpeedupPreset(7)" class="quick-chip mono-num">${escapeHtml(t('step2.day7'))}</button>
          <button type="button" onclick="setSpeedupPreset(14)" class="quick-chip mono-num">${escapeHtml(t('step2.day14'))}</button>
          <button type="button" onclick="setSpeedupPreset(0)" class="quick-chip quick-chip-clear mr-auto rtl-mr-auto">${escapeHtml(t('step2.clear'))}</button>
        </div>
      </div>
    `;
  } else {
    box.innerHTML = `
      <div class="space-y-2.5">
        <label for="inp-targetPoints" class="text-sm font-bold text-[#EAECEF] block">${escapeHtml(t('step2.askPoints'))}</label>
        <input id="inp-targetPoints" type="text" lang="en" dir="ltr" inputmode="numeric" value="${state.targetPoints}" oninput="onTargetPointsInput(this.value)" class="tactik-input w-full px-4 py-3 mono-num text-2xl font-extrabold text-center" />
        <div class="flex flex-wrap gap-1.5">
          <button type="button" onclick="addTargetPoints(50000)" class="quick-chip mono-num">+50K</button>
          <button type="button" onclick="addTargetPoints(100000)" class="quick-chip mono-num">+100K</button>
          <button type="button" onclick="addTargetPoints(250000)" class="quick-chip mono-num">+250K</button>
          <button type="button" onclick="addTargetPoints(500000)" class="quick-chip mono-num">+500K</button>
          <button type="button" onclick="clearTargetPoints()" class="quick-chip quick-chip-clear mr-auto rtl-mr-auto">${escapeHtml(t('step2.clear'))}</button>
        </div>
      </div>
    `;
  }
}

// ---------------------------------------------------------------------
// 7. STEP 3 — BATCH SPEED, BUFFS & COLLAPSIBLE ADVANCED CALIBRATION
// ---------------------------------------------------------------------
function renderStep3All() {
  const sEl = document.getElementById('inp-batchSize');
  const hEl = document.getElementById('inp-batchHours');
  const mEl = document.getElementById('inp-batchMins');
  const curSpdEl = document.getElementById('inp-currentSpeedBuff');
  const distEl = document.getElementById('inp-stateNum');

  if (sEl) sEl.value = state.batchSize;
  if (hEl) hEl.value = state.batchHours;
  if (mEl) mEl.value = state.batchMins;
  if (curSpdEl) curSpdEl.value = state.currentSpeedBuffPct;
  if (distEl) distEl.value = state.stateNum || '';

  renderTempBuffs();
  renderStep3CalibrationBox();
  renderStep3DistrictPickers();
  updateCalibrationReadout();
}

function onCurrentSpeedBuffInput(rawVal) {
  const clean = normalizeDigits(rawVal).replace(/[^0-9.]/g, '');
  const num = parseFloat(clean);
  state.currentSpeedBuffPct = Number.isFinite(num) ? Math.max(0, Math.min(5000, num)) : 0;
  state.batchConfigured = true;
  autoSave();
  renderWizardBreadcrumb();
  renderTempBuffs();
  updateCalibrationReadout();
}

function setCurrentSpeedBuff(val) {
  state.currentSpeedBuffPct = Math.max(0, Math.min(5000, Number(val) || 0));
  state.batchConfigured = true;
  const el = document.getElementById('inp-currentSpeedBuff');
  if (el) el.value = state.currentSpeedBuffPct;
  autoSave();
  renderWizardBreadcrumb();
  renderTempBuffs();
  updateCalibrationReadout();
}

function onCalibrationPointInput(tier, rawVal) {
  if (!TROOP_TIERS.includes(tier)) return;
  const clean = normalizeDigits(rawVal).trim();
  if (!state.calibration) state.calibration = createDefaultState().calibration;
  if (!state.calibration.pointsOverrides) state.calibration.pointsOverrides = {};
  if (clean === '') {
    delete state.calibration.pointsOverrides[tier];
  } else {
    const n = Number(clean);
    if (Number.isFinite(n) && n >= 0) {
      state.calibration.pointsOverrides[tier] = clean;
    }
  }
  autoSave();
  updateCalibrationReadout();
}

function setCalibrationTimeMode(mode) {
  if (!state.calibration) state.calibration = createDefaultState().calibration;
  state.calibration.barracksTimeMode = mode === 'base' ? 'base' : 'shown';
  autoSave();
  renderStep3CalibrationBox();
  updateCalibrationReadout();
}

function onCalibrationBarracksInput(field, rawVal) {
  if (!state.calibration) state.calibration = createDefaultState().calibration;
  const clean = normalizeDigits(rawVal).replace(/[^0-9]/g, '');
  state.calibration[field] = clean;
  const sz = parseInt(state.calibration.barracksBatchSize, 10) || 0;
  const hh = parseInt(state.calibration.barracksHours, 10) || 0;
  const mm = parseInt(state.calibration.barracksMins, 10) || 0;
  const ss = parseInt(state.calibration.barracksSecs, 10) || 0;
  state.calibration.barracksEnabled = sz >= 1 && (hh * 3600 + mm * 60 + ss) >= 1;
  state.batchConfigured = true;
  autoSave();
  renderWizardBreadcrumb();
  updateCalibrationReadout();
}

function resetCalibrationDefaults() {
  state.calibration = createDefaultState().calibration;
  autoSave();
  renderWizardBreadcrumb();
  renderStep3CalibrationBox();
  updateCalibrationReadout();
  showToast(t('toasts.calibrationReset'), 'info');
}

function renderStep3CalibrationBox() {
  const box = document.getElementById('step3-calibration-box');
  if (!box) return;
  const cal = getCampCalibration();
  const ev = getEventPointsInfo();
  const isCalibrated = cal.isBarracksCalibrated || ev.isPointsCalibrated;
  const c = state.calibration || createDefaultState().calibration;
  const targetTier = cal.targetTier;
  const fromTier = cal.fromTier;
  const ovTargetVal = (c.pointsOverrides && c.pointsOverrides[targetTier] !== undefined) ? c.pointsOverrides[targetTier] : '';
  const ovFromVal = (c.pointsOverrides && c.pointsOverrides[fromTier] !== undefined) ? c.pointsOverrides[fromTier] : '';

  box.innerHTML = `
    <div class="space-y-3">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex items-center gap-2 flex-wrap">
          <strong class="text-xs font-extrabold text-[#EAECEF]">${escapeHtml(t('step3.calSectionTitle'))}</strong>
          <span class="cal-status-badge ${isCalibrated ? 'is-calibrated' : ''}">${escapeHtml(isCalibrated ? t('step2.tableCalibratedBadge') : t('step2.tableDefaultBadge'))}</span>
        </div>
        <button type="button" id="btn-reset-calibration" onclick="resetCalibrationDefaults()" class="plan-action-btn text-[11px]">
          ${escapeHtml(t('step3.calResetBtn'))}
        </button>
      </div>
      <p class="text-[11.5px] text-muted">${escapeHtml(t('step3.calDefaultHint'))}</p>

      <!-- Option A: Event Points Override -->
      <div class="p-3 rounded bg-[#080A0D] border border-white/[0.07] space-y-2.5">
        <span class="text-xs font-bold text-[#B4BAC5] block">${escapeHtml(t('step3.calPointsTitle'))}</span>
        <div class="grid grid-cols-1 ${state.troopMode === 'promote' ? 'sm:grid-cols-2' : ''} gap-2.5">
          <div>
            <label for="inp-cal-targetPts" class="text-[11.5px] text-muted block mb-1">${escapeHtml(t('step3.calTargetPtsLabel', { tier: targetTier }))}</label>
            <input id="inp-cal-targetPts" type="text" lang="en" dir="ltr" inputmode="decimal" placeholder="${VERIFIED_SEASONAL_POINTS[targetTier] || 0}" value="${escapeHtml(ovTargetVal)}" oninput="onCalibrationPointInput('${targetTier}', this.value)" class="tactik-input w-full px-3 py-1.5 mono-num text-sm text-center" />
          </div>
          ${state.troopMode === 'promote' ? `
            <div>
              <label for="inp-cal-fromPts" class="text-[11.5px] text-muted block mb-1">${escapeHtml(t('step3.calFromPtsLabel', { tier: fromTier }))}</label>
              <input id="inp-cal-fromPts" type="text" lang="en" dir="ltr" inputmode="decimal" placeholder="${VERIFIED_SEASONAL_POINTS[fromTier] || 0}" value="${escapeHtml(ovFromVal)}" oninput="onCalibrationPointInput('${fromTier}', this.value)" class="tactik-input w-full px-3 py-1.5 mono-num text-sm text-center" />
            </div>
          ` : ''}
        </div>
      </div>

      <!-- Option B: Barracks Single-Batch Calibration Override -->
      <div class="p-3 rounded bg-[#080A0D] border border-white/[0.07] space-y-2.5">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <span class="text-xs font-bold text-[#B4BAC5]">${escapeHtml(t('step3.calBarracksTitle', { tier: targetTier }))}</span>
          <div class="flex items-center gap-1">
            <button type="button" onclick="setCalibrationTimeMode('shown')" class="plan-action-btn text-[11px] ${c.barracksTimeMode !== 'base' ? 'is-active-cmp' : ''}">${escapeHtml(t('step3.calModeShown'))}</button>
            <button type="button" onclick="setCalibrationTimeMode('base')" class="plan-action-btn text-[11px] ${c.barracksTimeMode === 'base' ? 'is-active-cmp' : ''}">${escapeHtml(t('step3.calModeBase'))}</button>
          </div>
        </div>
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <div>
            <label for="inp-cal-batchSize" class="text-[11px] text-muted block mb-1">${escapeHtml(t('step3.calSizeLabel'))}</label>
            <input id="inp-cal-batchSize" type="text" lang="en" dir="ltr" inputmode="numeric" placeholder="${state.batchSize}" value="${escapeHtml(c.barracksBatchSize || '')}" oninput="onCalibrationBarracksInput('barracksBatchSize', this.value)" class="tactik-input w-full px-2 py-1.5 mono-num text-sm text-center" />
          </div>
          <div>
            <label for="inp-cal-batchH" class="text-[11px] text-muted block mb-1">${escapeHtml(t('step3.hours'))}</label>
            <input id="inp-cal-batchH" type="text" lang="en" dir="ltr" inputmode="numeric" placeholder="0" value="${escapeHtml(c.barracksHours || '')}" oninput="onCalibrationBarracksInput('barracksHours', this.value)" class="tactik-input w-full px-2 py-1.5 mono-num text-sm text-center" />
          </div>
          <div>
            <label for="inp-cal-batchM" class="text-[11px] text-muted block mb-1">${escapeHtml(t('step3.mins'))}</label>
            <input id="inp-cal-batchM" type="text" lang="en" dir="ltr" inputmode="numeric" placeholder="0" value="${escapeHtml(c.barracksMins || '')}" oninput="onCalibrationBarracksInput('barracksMins', this.value)" class="tactik-input w-full px-2 py-1.5 mono-num text-sm text-center" />
          </div>
          <div>
            <label for="inp-cal-batchS" class="text-[11px] text-muted block mb-1">${escapeHtml(t('step3.calSecs'))}</label>
            <input id="inp-cal-batchS" type="text" lang="en" dir="ltr" inputmode="numeric" placeholder="0" value="${escapeHtml(c.barracksSecs || '')}" oninput="onCalibrationBarracksInput('barracksSecs', this.value)" class="tactik-input w-full px-2 py-1.5 mono-num text-sm text-center" />
          </div>
        </div>
        <p id="cal-inferred-readout" class="mono-num text-[11px] text-muted">${escapeHtml(t('step3.calInferredLine', { base: cal.baseSecPerTroop.toFixed(2), eff: cal.effectiveSecPerTroop.toFixed(2) }))}</p>
      </div>
    </div>
  `;
}

function onBatchInput(field, rawVal) {
  const n = parseInt(normalizeDigits(rawVal), 10);
  if (field === 'batchSize') {
    state.batchSize = Number.isFinite(n) && n > 0 ? n : 1;
  } else if (field === 'batchHours') {
    state.batchHours = Number.isFinite(n) && n >= 0 ? Math.min(999, n) : 0;
  } else if (field === 'batchMins') {
    state.batchMins = Number.isFinite(n) && n >= 0 ? Math.min(59, n) : 0;
  }
  state.batchConfigured = true;
  autoSave();
  renderWizardBreadcrumb();
  updateCalibrationReadout();
}

function setCampField(field, val) {
  state[field] = val;
  state.batchConfigured = true;
  const el = document.getElementById(`inp-${field}`);
  if (el) el.value = val;
  autoSave();
  renderWizardBreadcrumb();
  updateCalibrationReadout();
}

function onServerFieldInput(val) {
  state.stateNum = String(val || '').replace(/\D/g, '').slice(0, 8);
  if (state.stateNum) markServerOnboardingCompleted();
  else autoSave();
  renderServerTacticalStrip();
  renderAllianceDuelReminder();
}

function selectStep3HeroGen(genId) {
  if (!['G1', 'G2', 'G3'].includes(genId)) return;
  state.heroGen = genId;
  markServerOnboardingCompleted();
  renderStep3DistrictPickers();
  renderServerTacticalStrip();
  renderAllianceDuelReminder();
}

function selectStep3DuelDay(dayVal) {
  const d = Number(dayVal);
  if (!Number.isInteger(d) || d < 0 || d > 6) return;
  state.serverStartDate = '';
  profile.cycleMode = 'day';
  saveProfile();
  state.duelDayAnchorValue = d;
  state.duelDayAnchorUtc = getUtcDayStartMs();
  markServerOnboardingCompleted();
  renderStep3DistrictPickers();
  renderServerTacticalStrip();
  renderAllianceDuelReminder();
}

function renderStep3DistrictPickers() {
  const genGrid = document.getElementById('step3-gen-grid');
  const dayGrid = document.getElementById('step3-duel-day-grid');
  const tracked = getCurrentTrackedDuelDay();

  if (genGrid) {
    genGrid.innerHTML = HERO_GENERATIONS.map(g => `
      <button type="button" onclick="selectStep3HeroGen('${g.gen}')" class="gen-pick-btn mono-num ${state.heroGen === g.gen ? 'is-active' : ''}">
        <span class="block">${g.gen}</span>
        ${g.eraTag ? `<span class="gen-era-sub">${escapeHtml(L(g.eraTag))}</span>` : ''}
      </button>
    `).join('');
  }

  if (dayGrid) {
    dayGrid.innerHTML = DUEL_DAY_OPTIONS.map(opt => {
      const isSelected = tracked.configured && tracked.day === opt.day;
      const spanClass = opt.day === 0 ? 'col-span-2 sm:col-span-2' : '';
      return `
        <button type="button" onclick="selectStep3DuelDay(${opt.day})" class="day-pick-btn ${spanClass} ${isSelected ? 'is-active' : ''}">
          <span class="block">${escapeHtml(L(opt.short))}</span>
          <span class="day-sub">${escapeHtml(L(opt.name))}</span>
        </button>
      `;
    }).join('');
  }
}

function toggleTempBuff(key) {
  state.tempBuffs[key] = !state.tempBuffs[key];
  state.batchConfigured = true;
  autoSave();
  renderWizardBreadcrumb();
  renderTempBuffs();
  updateCalibrationReadout();
}

function getTempBuffItems() {
  return [
    { key: 'ministry50', label: t('buffs.ministry50') },
    { key: 'speed10', label: t('buffs.speed10') },
    { key: 'speed20', label: t('buffs.speed20') },
    { key: 'cap200', label: t('buffs.cap200') }
  ];
}

function renderTempBuffs() {
  const box = document.getElementById('temp-buffs-bar');
  const badge = document.getElementById('active-buffs-badge');
  const minPrev = document.getElementById('step3-ministry-preview');
  if (!box) return;
  const items = getTempBuffItems();
  box.innerHTML = items.map(it => `
    <button type="button" data-buff-key="${it.key}" onclick="toggleTempBuff('${it.key}')" class="buff-pill ${state.tempBuffs[it.key] ? 'is-on' : ''}">
      ${escapeHtml(it.label)}
    </button>
  `).join('');

  const cal = getCampCalibration();
  if (badge) {
    const parts = [];
    if (cal.ministryActive) {
      parts.push(t('buffs.ministrySum', { pct: cal.realMinistryTimeSavedPct.toFixed(2) }));
    }
    if (cal.tempOrderBuffPct > 0) parts.push(t('buffs.speedSum', { pct: cal.tempOrderBuffPct }));
    if (cal.capMultiplier > 1) parts.push(t('buffs.capSum'));
    badge.textContent = parts.length ? t('step3.activeBuffs', { list: parts.join(' • ') }) : t('step3.noBuffs');
    badge.className = parts.length ? 'text-xs font-bold text-accent-2' : 'text-xs text-muted';
  }

  if (minPrev) {
    const ratio = Math.max(0.25, Math.min(1, cal.noMinistryDenom / Math.max(0.01, cal.withMinistryDenom)));
    const savedPct = cal.realMinistryTimeSavedPct;
    const previewText = t('step3.ministryRealSavePreview', {
      d0: cal.noMinistryDenom.toFixed(2),
      d1: cal.withMinistryDenom.toFixed(2),
      pct: savedPct.toFixed(2)
    });
    minPrev.innerHTML = `
      <div class="ministry-compress-viz mt-1.5" style="--compress-ratio:${ratio.toFixed(4)}">
        <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] mono-num">
          <span class="${cal.ministryActive ? 'text-[#34D399] font-bold' : 'text-muted'}">${escapeHtml(previewText)}</span>
          <span class="text-[#34D399] font-extrabold ltr-num" dir="ltr">-${savedPct.toFixed(2)}%</span>
        </div>
        <div class="compress-track" aria-hidden="true">
          <div class="compress-bar-base"></div>
          <div class="compress-bar-boosted"></div>
          <div class="compress-saved-zone" style="width:${Math.max(4, Math.min(60, savedPct)).toFixed(2)}%"></div>
        </div>
        ${cal.ministryActive ? `<p class="text-[11px] text-accent-2 font-semibold">${escapeHtml(t('step3.ministryNewBatchWarn'))}</p>` : ''}
      </div>
    `;
  }
}

function updateCalibrationReadout() {
  const cal = getCampCalibration();
  const ev = getEventPointsInfo();
  const isCalibrated = cal.isBarracksCalibrated || ev.isPointsCalibrated;
  const pill = document.getElementById('calibrated-speed-pill');
  const sum = document.getElementById('calibrated-batch-summary');
  const denomPill = document.getElementById('current-speed-denom-pill');
  const advBadge = document.getElementById('adv-cal-summary-badge');
  const inferredEl = document.getElementById('cal-inferred-readout');

  if (pill) {
    pill.textContent = t('step3.speedPill', { sec: cal.effectiveSecPerTroop.toFixed(1) });
  }
  if (sum) {
    sum.textContent = t('step3.batchSummary', {
      size: fmtNum(cal.effectiveBatchSize),
      dur: formatDurationCompact(cal.effectiveBatchSec)
    });
  }
  if (denomPill) {
    denomPill.textContent = `${cal.baseDenom.toFixed(2)}x`;
  }
  if (advBadge) {
    advBadge.textContent = isCalibrated ? t('step2.tableCalibratedBadge') : t('step2.tableDefaultBadge');
    advBadge.className = `cal-status-badge ${isCalibrated ? 'is-calibrated' : ''}`;
  }
  if (inferredEl) {
    inferredEl.textContent = t('step3.calInferredLine', {
      base: cal.baseSecPerTroop.toFixed(2),
      eff: cal.effectiveSecPerTroop.toFixed(2)
    });
  }
}

function completeStep3AndCalculate() {
  if (state.batchHours === 0 && state.batchMins === 0) state.batchMins = 1;
  state.batchConfigured = true;
  autoSave();
  goToStep(4, true);
}

function buildTrainingRadarAlerts(r, tracked) {
  const alerts = [];

  // 1. Golden Timing Alert (Day 4 vs Day 5/6 Split & Off-Days 1-3)
  if (tracked && tracked.configured) {
    if (tracked.day === 4) {
      alerts.push({
        type: 'warn',
        title: t('step4.radarDay4Title'),
        body: t('step4.radarDay4Body')
      });
    } else if (tracked.day >= 1 && tracked.day <= 3) {
      alerts.push({
        type: 'warn',
        title: t('step4.radarOffDayTitle', { day: tracked.shortLabel }),
        body: t('step4.radarOffDayBody')
      });
    } else if (tracked.day === 5 || tracked.day === 6) {
      alerts.push({
        type: 'strategy',
        title: t('step4.radarSpeedupDayTitle', { day: tracked.shortLabel }),
        body: t('step4.radarSpeedupDayBody')
      });
    }
  }

  // 2. No-Ruby Speedup Rule (Whenever speedup duration > 0)
  if (r.totalSec > 0) {
    alerts.push({
      type: 'info',
      title: t('step4.radarRubyTitle'),
      body: t('step4.radarRubyBody')
    });
  }

  // 2b. F2P Smart Profile Guidance (Hold speedups & Rubies strictly for Duel Days)
  if (profile.spendTier === 'f2p') {
    alerts.push({
      type: 'warn',
      title: t('step4.radarF2pTitle'),
      body: t('step4.radarF2pBody')
    });
  }

  // 3. Promotion Efficiency Radar (Exact gap + lower-tier stock check)
  if (r.promoEfficiencyHint && r.promoEfficiencyHint.pctDiff > 2) {
    const ph = r.promoEfficiencyHint;
    const pctStr = ph.pctDiff.toFixed(1);
    alerts.push({
      type: 'strategy',
      title: t('step4.radarPromoTitle', { pct: pctStr }),
      body: ph.isCurrentPromote
        ? t('step4.radarPromoBodyActive', {
            from: ph.fromTier,
            to: ph.toTier,
            pct: pctStr,
            troops: fmtNum(ph.requiredStock)
          })
        : t('step4.radarPromoBodyHint', {
            from: ph.fromTier,
            to: ph.toTier,
            pct: pctStr
          })
    });
  }

  return alerts;
}

function renderTrainingRadarHtml(alerts) {
  if (!alerts || alerts.length === 0) return '';
  const itemsHtml = alerts.map(a => `
    <li class="radar-item is-${a.type}">
      <span class="radar-pip" aria-hidden="true"></span>
      <div class="min-w-0 space-y-0.5">
        <strong class="text-xs font-extrabold text-[#EAECEF] block leading-snug">${escapeHtml(a.title)}</strong>
        <p class="text-xs text-[#B4BAC5] leading-relaxed">${escapeHtml(a.body)}</p>
      </div>
    </li>
  `).join('');

  return `
    <aside class="tactical-radar" aria-label="${escapeHtml(t('step4.radarTitle'))}">
      <div class="tactical-radar-head">
        <div class="flex items-center gap-2 min-w-0 text-accent">
          ${TACTICAL_SVGS.radar_icon}
          <h3 class="font-display text-xs sm:text-sm font-extrabold text-[#EAECEF] truncate">${escapeHtml(t('step4.radarTitle'))}</h3>
        </div>
        <span class="mono-num text-[10px] font-bold tracking-widest text-accent-2 uppercase">${escapeHtml(t('step4.radarTag'))} • ${alerts.length}</span>
      </div>
      <ul class="tactical-radar-list">${itemsHtml}</ul>
    </aside>
  `;
}

function renderMinistryComparisonCardHtml(r) {
  const mc = r.ministryComparison;
  if (!mc) return '';
  const statusText = mc.active ? t('step4.ministryStatusOn') : t('step4.ministryStatusOff');
  const showExtraTroops = r.mode === 'by_speedups';
  const dirArrow = getLang() === 'en' ? '→' : '←';

  const ratio = Math.max(0.25, Math.min(1, mc.withoutDenom / Math.max(0.01, mc.withDenom)));
  const savedWidthPct = Math.max(4, Math.min(60, mc.realTimeSavedPct));

  return `
    <section class="ministry-card ${mc.active ? 'is-active' : ''} space-y-3" aria-label="${escapeHtml(t('step4.ministryCardTitle'))}">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="space-y-0.5">
          <h3 class="text-sm font-extrabold text-[#EAECEF]">${escapeHtml(t('step4.ministryCardTitle'))}</h3>
          <p class="mono-num text-[11.5px] text-muted">${escapeHtml(t('step4.ministryMultiplierLine', { d0: mc.withoutDenom.toFixed(2), d1: mc.withDenom.toFixed(2) }))}</p>
        </div>
        <span class="cal-status-badge ${mc.active ? 'is-calibrated' : ''}">${escapeHtml(statusText)}</span>
      </div>

      <!-- Visual Mini-Loop: Time Bar Compression (d0x -> d1x = -realPct%) -->
      <div class="ministry-compress-viz" style="--compress-ratio:${ratio.toFixed(4)}">
        <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] mono-num">
          <span class="text-muted">${escapeHtml(t('visual.ministryVizLabel'))}</span>
          <span class="text-[#EAECEF] ltr-num" dir="ltr">${mc.withoutDenom.toFixed(2)}x → <strong class="text-accent-2">${mc.withDenom.toFixed(2)}x</strong> = <strong class="text-[#34D399]">-${mc.realTimeSavedPct.toFixed(2)}%</strong></span>
        </div>
        <div class="compress-track" aria-hidden="true">
          <div class="compress-bar-base"></div>
          <div class="compress-bar-boosted"></div>
          <div class="compress-saved-zone" style="width:${savedWidthPct.toFixed(2)}%"></div>
        </div>
        <div class="flex items-center justify-between text-[10.5px] text-muted mono-num">
          <span>${escapeHtml(t('visual.ministryBefore'))}: ${escapeHtml(formatDurationCompact(mc.timeWithoutSec))}</span>
          <span class="text-accent-2">${escapeHtml(t('visual.ministryAfter'))}: ${escapeHtml(formatDurationCompact(mc.timeWithSec))}</span>
        </div>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2 border-t border-white/[0.07]">
        <div>
          <span class="text-[11px] text-muted block">${escapeHtml(t('step4.ministryRealSaveLabel'))}</span>
          <strong class="tabular-big text-2xl font-extrabold text-[#34D399] inline-block mt-0.5 ltr-num" dir="ltr" data-roll-key="ministry-save-pct" data-roll-val="${mc.realTimeSavedPct.toFixed(2)}" data-roll-dec="2" data-roll-suffix="%">${mc.realTimeSavedPct.toFixed(2)}%</strong>
          <span class="text-[11px] text-muted block">${escapeHtml(t('step4.ministryNotRawNote'))}</span>
        </div>
        <div>
          <span class="text-[11px] text-muted block">${escapeHtml(t('step4.ministryWithoutLabel'))} / ${escapeHtml(t('step4.ministryWithLabel'))}</span>
          <strong class="mono-num text-sm font-bold text-[#EAECEF] block mt-1">
            ${escapeHtml(formatDurationCompact(mc.timeWithoutSec))} <span class="text-muted">${dirArrow}</span> <span class="text-accent-2">${escapeHtml(formatDurationCompact(mc.timeWithSec))}</span>
          </strong>
        </div>
        <div>
          <span class="text-[11px] text-muted block">${escapeHtml(showExtraTroops ? t('step4.ministryExtraTroopsLabel') : t('step4.ministrySavedLabel'))}</span>
          <strong class="mono-num text-sm font-extrabold text-[#34D399] block mt-1">
            ${showExtraTroops ? `+${fmtNum(mc.extraTroops)}` : escapeHtml(formatDurationAr(mc.timeSavedSec))}
          </strong>
        </div>
      </div>

      <p class="ministry-warn-line">${escapeHtml(t('step4.ministryWarning'))}</p>
    </section>
  `;
}

// ---------------------------------------------------------------------
// 8. STEP 4 — CHAMFERED FINAL RESULT, RADAR, MINISTRY & CRISP DATA BARS
// ---------------------------------------------------------------------
function renderResultsScreen() {
  const r = computeCalculation();
  const resBox = document.getElementById('calc-results-area');
  const radarBox = document.getElementById('training-radar-area');
  const ministryBox = document.getElementById('ministry-compare-card');
  const cmpBox = document.getElementById('auto-compare-card');
  const ctxLine = document.getElementById('result-context-line');
  if (!resBox) return;

  const unitObj = TROOP_CLASSES.find(u => u.id === state.troopClass) || TROOP_CLASSES[0];
  const eventTitle = L(r.ev.preset.title);
  const opLabel = state.troopMode === 'promote'
    ? t('step4.opPromote', { from: state.promoteFromTier, to: state.promoteToTier })
    : t('step4.opNew', { tier: state.troopTier });
  const calStatusLabel = r.isCalibrated ? t('step2.tableCalibratedBadge') : t('step2.tableDefaultBadge');

  if (ctxLine) {
    ctxLine.textContent = `${opLabel}  /  ${L(unitObj.label)}  /  ${eventTitle}  /  ${calStatusLabel}`;
  }

  const batchesRounded = Math.ceil(r.batches);
  const batchesExact = r.batches.toFixed(1);

  const missingPtsBanner = !r.pointsReady
    ? `<div class="p-3 border border-accent/60 bg-[#12151A] rounded text-xs text-accent-2">
         ${t('step4.missingPts', { title: escapeHtml(eventTitle) })}
       </div>`
    : '';

  const ptsBreakdown = (r.pointsReady && r.ev.speedupPtsPerMin > 0)
    ? `<p class="text-xs text-muted mt-1.5">${t('step4.ptsBreakdown', { troopPts: fmtNum(r.troopPointsTotal), speedPts: fmtNum(r.speedupPointsTotal) })}</p>`
    : '';

  let primaryTitle = t('step4.priPointsTitle');
  let primaryValue = r.pointsReady ? fmtNum(r.totalPoints) : '—';
  let primaryRollNum = r.pointsReady ? Math.round(r.totalPoints) : null;
  let primaryUnit = r.pointsReady ? t('step4.priPointsUnit') : '';
  let primarySub = t('step4.priPointsSub', { troops: fmtNum(r.troops), event: eventTitle });

  if (r.mode === 'by_speedups') {
    primaryTitle = state.troopMode === 'promote' ? t('step4.priSpeedTitlePromote') : t('step4.priSpeedTitleNew');
    primaryValue = fmtNum(r.troops);
    primaryRollNum = Math.round(r.troops);
    primaryUnit = t('step4.priTroopsUnit');
    primarySub = r.pointsReady
      ? t('step4.priSpeedSubPts', { pts: fmtNum(r.totalPoints) })
      : t('step4.priSpeedSubNeed');
  } else if (r.mode === 'by_target_points') {
    primaryTitle = t('step4.priGoalTitle');
    primaryValue = r.pointsReady ? fmtNum(r.troops) : '—';
    primaryRollNum = r.pointsReady ? Math.round(r.troops) : null;
    primaryUnit = r.pointsReady ? t('step4.priTroopsUnit') : '';
    primarySub = r.pointsReady
      ? t('step4.priGoalSubOk', { pts: fmtNum(r.totalPoints) })
      : t('step4.priGoalSubNeed');
  }

  const heroRollAttrs = primaryRollNum !== null
    ? `data-roll-key="troop-hero-${r.mode}" data-roll-val="${primaryRollNum}"`
    : '';

  resBox.innerHTML = `
    ${missingPtsBanner}
    <div class="result-hero-chamfer">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <span class="text-xs font-bold uppercase tracking-wider text-accent-2">${escapeHtml(primaryTitle)}</span>
        <span class="mono-num text-xs text-muted">${escapeHtml(opLabel)}</span>
      </div>
      <div class="flex items-baseline gap-2.5 mt-2 flex-wrap">
        <p class="tabular-big text-4xl sm:text-5xl font-extrabold text-[#EAECEF]" ${heroRollAttrs}>${escapeHtml(primaryValue)}</p>
        ${primaryUnit ? `<span class="text-sm font-bold text-accent-2">${escapeHtml(primaryUnit)}</span>` : ''}
      </div>
      <p class="text-xs sm:text-sm text-[#B4BAC5] mt-2">${escapeHtml(primarySub)}</p>
      ${ptsBreakdown}
    </div>
  `;

  const secBox = document.getElementById('calc-results-secondary');
  if (secBox) {
    secBox.innerHTML = `
      <div class="kpi-strip">
        <div class="kpi-cell">
          <span class="text-xs text-muted block">${escapeHtml(r.mode === 'by_speedups' ? t('step4.secPointsTitle') : t('step4.secTimeTitle'))}</span>
          <strong class="tabular-big text-2xl font-extrabold text-[#EAECEF] mt-1 block">
            ${escapeHtml(r.mode === 'by_speedups' ? (r.pointsReady ? fmtNum(r.totalPoints) : '—') : formatDurationAr(r.totalSec))}
          </strong>
          <span class="text-xs text-muted mono-num block mt-1">
            ${escapeHtml(r.mode === 'by_speedups' ? t('step4.secUnused', { dur: formatDurationCompact(r.unusedSec) }) : t('step4.secMins', { mins: fmtNum(Math.ceil(r.totalSec / 60)) }))}
          </span>
        </div>

        <div class="kpi-cell">
          <span class="text-xs text-muted block">${escapeHtml(t('step4.secBatchesTitle'))}</span>
          <strong class="tabular-big text-2xl font-extrabold text-[#EAECEF] mt-1 block">${escapeHtml(t('step4.secBatchesVal', { count: fmtNum(batchesRounded) }))}</strong>
          <span class="text-xs text-muted mono-num block mt-1">${escapeHtml(t('step4.secBatchesSub', { exact: batchesExact, size: fmtNum(r.cal.effectiveBatchSize) }))}</span>
        </div>
      </div>

      <!-- Pre-Start Timing Inline Strip (Crisp Geometric Timer SVG, Zero Emoji) -->
      <div class="flex items-start gap-2.5 pt-1 text-xs sm:text-sm text-[#B4BAC5]">
        <svg class="w-4 h-4 text-accent shrink-0 mt-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
          <circle cx="12" cy="13" r="8" />
          <path stroke-linecap="square" d="M12 9v4l2.5 2M9 2h6" />
        </svg>
        <p class="leading-relaxed">
          <strong class="text-[#EAECEF]">${escapeHtml(t('step4.preStartTitle'))}</strong>
          ${t('step4.preStartBody', { size: fmtNum(r.cal.effectiveBatchSize), dur: formatDurationAr(r.cal.effectiveBatchSec) })}
        </p>
      </div>
    `;
  }

  const drawerSum = document.getElementById('step4-drawer-summary');
  if (drawerSum) {
    drawerSum.textContent = `${formatDurationCompact(r.totalSec)} • ${fmtNum(batchesRounded)}`;
  }

  // Render Smart Training Radar
  if (radarBox) {
    const tracked = getCurrentTrackedDuelDay();
    const radarAlerts = buildTrainingRadarAlerts(r, tracked);
    if (radarAlerts.length > 0) {
      radarBox.classList.remove('hidden');
      radarBox.innerHTML = renderTrainingRadarHtml(radarAlerts);
    } else {
      radarBox.classList.add('hidden');
      radarBox.innerHTML = '';
    }
  }

  // Render Ministry Buff Comparison Card
  if (ministryBox) {
    ministryBox.classList.remove('hidden');
    ministryBox.innerHTML = renderMinistryComparisonCardHtml(r);
  }

  if (cmpBox) {
    if (r.comparison) {
      const c = r.comparison;
      const maxRate = Math.max(1, c.promoPtsPerHour, c.freshPtsPerHour);
      const promoPctBar = c.pointsReady ? Math.max(6, Math.round((c.promoPtsPerHour / maxRate) * 100)) : 50;
      const freshPctBar = c.pointsReady ? Math.max(6, Math.round((c.freshPtsPerHour / maxRate) * 100)) : 50;
      const promoWins = c.pointsReady && c.promoPtsPerHour >= c.freshPtsPerHour;
      const pctText = c.pointsReady ? `${c.pctDiff >= 0 ? '+' : ''}${c.pctDiff.toFixed(1)}%` : '—';

      const deltaLine = !c.pointsReady
        ? t('step4.cmpDeltaNoPts', { fresh: fmtNum(c.freshTroops) })
        : promoWins
          ? t('step4.cmpDeltaPromo', { pct: pctText, fresh: fmtNum(c.freshTroops) })
          : t('step4.cmpDeltaFresh', { fresh: fmtNum(c.freshTroops) });

      cmpBox.classList.remove('hidden');
      cmpBox.innerHTML = `
        <div class="tac-section space-y-3.5">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <h3 class="text-sm font-extrabold text-[#EAECEF]">${escapeHtml(t('step4.cmpTitle'))}</h3>
            <span class="mono-num text-xs text-muted">${escapeHtml(t('step4.cmpTimeBadge', { dur: formatDurationCompact(c.compareSec) }))}</span>
          </div>

          <!-- Crisp Data Bars: Promotion vs Fresh Pts/hr -->
          <div class="space-y-3">
            <div class="space-y-1.5">
              <div class="flex flex-wrap items-baseline justify-between gap-2 text-xs">
                <span class="font-bold ${promoWins ? 'text-accent-2' : 'text-[#EAECEF]'}">${escapeHtml(t('step4.cmpPromoHead', { from: state.promoteFromTier, to: state.promoteToTier }))}</span>
                <span class="mono-num text-[#EAECEF]">
                  <strong>${c.pointsReady ? fmtNum(c.promoPtsPerHour) : '—'}</strong> <span class="text-muted">${escapeHtml(t('step4.cmpPtsPerHr'))}</span>
                  <span class="text-white/20 mx-1.5">|</span>
                  <span class="text-muted">${escapeHtml(t('step4.cmpTroopsLabel'))}:</span> ${fmtNum(c.promoTroops)}
                  <span class="text-white/20 mx-1.5">|</span>
                  <span class="text-muted">${escapeHtml(t('step4.cmpArmyGain'))}:</span> ${escapeHtml(t('step4.cmpPromoGain'))}
                </span>
              </div>
              <div class="kinetic-bar-track">
                <div class="kinetic-bar-fill ${promoWins ? 'is-winner' : ''}" data-bar-scale="${(promoPctBar / 100).toFixed(3)}" style="transform: scaleX(${(promoPctBar / 100).toFixed(3)})"></div>
              </div>
            </div>

            <div class="space-y-1.5">
              <div class="flex flex-wrap items-baseline justify-between gap-2 text-xs">
                <span class="font-bold ${!promoWins && c.pointsReady ? 'text-accent-2' : 'text-[#B4BAC5]'}">${escapeHtml(t('step4.cmpFreshHead', { to: state.promoteToTier }))}</span>
                <span class="mono-num text-[#B4BAC5]">
                  <strong class="text-[#EAECEF]">${c.pointsReady ? fmtNum(c.freshPtsPerHour) : '—'}</strong> <span class="text-muted">${escapeHtml(t('step4.cmpPtsPerHr'))}</span>
                  <span class="text-white/20 mx-1.5">|</span>
                  <span class="text-muted">${escapeHtml(t('step4.cmpTroopsLabel'))}:</span> ${fmtNum(c.freshTroops)}
                  <span class="text-white/20 mx-1.5">|</span>
                  <span class="text-[#34D399] font-bold">${escapeHtml(t('step4.cmpFreshGain', { fresh: fmtNum(c.freshTroops) }))}</span>
                </span>
              </div>
              <div class="kinetic-bar-track">
                <div class="kinetic-bar-fill ${!promoWins && c.pointsReady ? 'is-winner' : ''}" data-bar-scale="${(freshPctBar / 100).toFixed(3)}" style="transform: scaleX(${(freshPctBar / 100).toFixed(3)})"></div>
              </div>
            </div>
          </div>

          <p class="text-xs font-semibold text-[#B4BAC5]">${escapeHtml(deltaLine)}</p>
        </div>
      `;
    } else {
      cmpBox.classList.add('hidden');
      cmpBox.innerHTML = '';
    }
  }

  renderAllianceDuelReminder();
  renderResultsSavedPlansStrip();

  const step4Panel = document.getElementById('wizard-step-4');
  if (step4Panel && window.TACTIKOPS_MOTION) {
    window.TACTIKOPS_MOTION.hydrateCounters(step4Panel);
    window.TACTIKOPS_MOTION.hydrateAnimatedBars(step4Panel);
  }
}

function renderAllianceDuelReminder() {
  const box = document.getElementById('alliance-duel-reminder-body');
  if (!box) return;
  const prof = getCurrentServerProfile();
  const tracked = getCurrentTrackedDuelDay();
  const stages = getFilteredAllianceDuelStages(prof);
  const seasonalLine = TROOP_TIERS.map(tier => `${tier}=${VERIFIED_SEASONAL_POINTS[tier]}`).join(' • ');

  let serverScopeLabel = t('duel.scopeUnset');
  if (prof.hasDistrict && prof.hasGen) {
    serverScopeLabel = t('duel.scopeServer', { num: prof.districtNum, gen: prof.gen });
  } else if (prof.hasGen) {
    serverScopeLabel = t('duel.scopeGenOnly', { gen: prof.gen });
  } else if (prof.hasDistrict) {
    serverScopeLabel = t('duel.scopeServerOnly', { num: prof.districtNum });
  }

  const svsNote = prof.features.svsRaid ? t('duel.svsYes') : t('duel.svsNo');

  const setupBanner = !tracked.configured
    ? `<div class="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-white/[0.07]">
         <span class="text-xs text-muted">${escapeHtml(t('duel.setupPrompt'))}</span>
         <button type="button" onclick="openServerOnboarding(true)" class="plan-action-btn is-primary shrink-0">${escapeHtml(t('duel.setupBtn'))}</button>
       </div>`
    : '';

  box.innerHTML = `
    <div class="space-y-2">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <span class="text-xs font-extrabold text-[#EAECEF]">${escapeHtml(t('duel.heading'))}</span>
        <span class="mono-num text-xs text-accent-2">${escapeHtml(tracked.shortLabel)} • ${escapeHtml(serverScopeLabel)}</span>
      </div>
      ${setupBanner}
      ${tracked.configured && tracked.isRestDay ? `<div class="duel-stage-row is-today text-xs text-accent-2 font-bold">${escapeHtml(tracked.detailLabel)}</div>` : ''}
      <div class="grid grid-cols-1 gap-1.5">
        ${stages.map(st => {
          const isToday = tracked.configured && !tracked.isRestDay && tracked.day === st.day;
          return `
            <div class="duel-stage-row ${isToday ? 'is-today' : ''}">
              <div class="flex flex-wrap items-center justify-between gap-1.5">
                <strong class="text-xs ${isToday ? 'text-accent-2' : 'text-[#EAECEF]'}">${escapeHtml(st.title)}</strong>
                ${isToday ? `<span class="mono-num text-[11px] font-bold text-accent">${escapeHtml(t('duel.todayBadge'))}</span>` : ''}
              </div>
              <p class="text-xs text-muted mt-0.5">${escapeHtml(st.tasks)}</p>
            </div>
          `;
        }).join('')}
      </div>
    </div>
    <p class="text-xs text-[#B4BAC5]">${escapeHtml(t('duel.reminderPrefix') + svsNote)}</p>
    <div class="text-xs text-muted pt-2 border-t border-white/[0.07]">
      <span class="font-bold text-[#EAECEF] me-1">${escapeHtml(t('duel.seasonalRef'))}</span>
      <span class="mono-num">${seasonalLine}</span>
    </div>
  `;
}

function startNewCalculation() {
  goToStep(1, true);
}

// ---------------------------------------------------------------------
// 9. ONE-CLICK ALLIANCE SUMMARY COPY
// ---------------------------------------------------------------------
function copyTroopSummary() {
  const r = runtime.lastCalcSnapshot || computeCalculation();
  const unitObj = TROOP_CLASSES.find(u => u.id === state.troopClass) || TROOP_CLASSES[0];
  const opText = state.troopMode === 'promote'
    ? t('copy.opPromote', { from: state.promoteFromTier, to: state.promoteToTier })
    : t('copy.opNew', { tier: state.troopTier });
  const modeNames = {
    by_count: t('copy.modeByCount'),
    by_speedups: t('copy.modeBySpeedups'),
    by_target_points: t('copy.modeByPoints')
  };

  const metaParts = [];
  if (state.stateNum) metaParts.push(t('copy.stateMeta', { num: state.stateNum }));
  if (getEffectiveGen()) metaParts.push(getEffectiveGen());

  const ptsText = r.pointsReady ? t('copy.ptsValue', { pts: fmtNum(r.totalPoints) }) : t('copy.ptsUnset');
  const titleLine = metaParts.length > 0
    ? t('copy.summaryTitle', { meta: metaParts.join(' • ') })
    : t('copy.summaryTitleNoMeta');

  const lines = [
    titleLine,
    t('copy.lineOp', { op: opText, unit: L(unitObj.label) }),
    t('copy.lineEvent', { event: L(r.ev.preset.title), mode: modeNames[r.mode] }),
    t('copy.lineCount', { troops: fmtNum(r.troops), batches: Math.ceil(r.batches), size: fmtNum(r.cal.effectiveBatchSize) }),
    t('copy.lineTime', { dur: formatDurationAr(r.totalSec), mins: fmtNum(Math.ceil(r.totalSec / 60)) }),
    t('copy.linePoints', { pts: ptsText }),
    t('copy.linePreStart', { dur: formatDurationAr(r.cal.effectiveBatchSec) }),
    'TactikOps | https://tactikops.pages.dev'
  ];

  copyTextSafe(lines.join('\n'), t('toasts.summaryCopied'));
}

function copyTextSafe(text, msg) {
  if (navigator.clipboard && window.isSecureContext) {
    navigator.clipboard.writeText(text)
      .then(() => showToast(msg, 'success'))
      .catch(() => fallbackCopy(text, msg));
  } else {
    fallbackCopy(text, msg);
  }
}

function fallbackCopy(text, msg) {
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  try { document.execCommand('copy'); } catch {}
  document.body.removeChild(ta);
  showToast(msg, 'success');
}

// ---------------------------------------------------------------------
// 10. PRIVATE VOTING & FORMSUBMIT AJAX DISPATCH
// ---------------------------------------------------------------------
function sendPrivatePayload({ type, choice = '', message = '', honeypot = '' }) {
  if (String(honeypot || '').trim() !== '') return Promise.resolve({ skipped: true });
  const endpoint = String(PRIVATE_VOTE_ENDPOINT || '').trim();
  if (!endpoint || endpoint.includes('YOUR_EMAIL')) return Promise.resolve({ skipped: true });

  const controller = typeof AbortController === 'function' ? new AbortController() : null;
  const timeoutId = controller ? setTimeout(() => controller.abort(), 10000) : null;

  try {
    return fetch(endpoint, {
      method: 'POST',
      keepalive: true,
      signal: controller ? controller.signal : undefined,
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify({
        _subject: type === 'vote' ? '[TACTIKOPS-VOTE] New Vote' : '[TACTIKOPS-IDEA] New Suggestion',
        _captcha: 'false',
        _template: 'table',
        _honey: '',
        type, choice, message,
        lang: getLang(),
        state: state.stateNum || '',
        gen: getEffectiveGen(),
        clientId: getClientId()
      })
    })
      .then(res => ({ ok: res.ok, status: res.status }))
      .catch(() => ({ ok: false, aborted: Boolean(controller && controller.signal.aborted) }))
      .finally(() => { if (timeoutId !== null) clearTimeout(timeoutId); });
  } catch {
    if (timeoutId !== null) clearTimeout(timeoutId);
    return Promise.resolve({ ok: false });
  }
}

function hasVotedTool(toolId) {
  const cid = getClientId();
  return Boolean(votedTools[toolId] || votedTools[`${cid}:${toolId}`]);
}

function voteTopupInterest() {
  const toolId = 'topup_comparator';
  if (hasVotedTool(toolId) || runtime.pendingVotes.has(toolId)) return;

  const cid = getClientId();
  runtime.pendingVotes.add(toolId);
  votedTools[toolId] = true;
  votedTools[`${cid}:${toolId}`] = true;
  saveVotes(votedTools);

  if (window.TACTIKOPS_TOPUP && typeof window.TACTIKOPS_TOPUP.rerender === 'function') {
    window.TACTIKOPS_TOPUP.rerender();
  }
  showToast(t('toasts.voteSaved'), 'success');

  sendPrivatePayload({
    type: 'vote',
    choice: toolId,
    message: 'Top-Up Comparator Interest'
  }).finally(() => {
    runtime.pendingVotes.delete(toolId);
  });
}

function syncTopupLockUi() {
  const unlocked = Boolean(window.TACTIKOPS_TOPUP && typeof window.TACTIKOPS_TOPUP.isQaUnlocked === 'function' && window.TACTIKOPS_TOPUP.isQaUnlocked());
  const soonBadge = document.getElementById('topup-tab-soon-badge');
  if (soonBadge) soonBadge.classList.toggle('hidden', unlocked);
  const nudge = document.getElementById('results-topup-nudge');
  if (nudge) nudge.classList.toggle('hidden', !unlocked);
  syncSpatialHotspotsStatus();
}

function syncToolSwitcherCols() {
  const switcher = document.getElementById('primary-tool-switcher');
  if (!switcher) return;
  const proUnlocked = Boolean(window.TACTIKOPS_PRO && typeof window.TACTIKOPS_PRO.isQaUnlocked === 'function' && window.TACTIKOPS_PRO.isQaUnlocked());
  const warUnlocked = Boolean(window.TACTIKOPS_WAR && typeof window.TACTIKOPS_WAR.isQaUnlocked === 'function' && window.TACTIKOPS_WAR.isQaUnlocked());
  const totalTabs = 2 + (proUnlocked ? 1 : 0) + (warUnlocked ? 1 : 0);
  switcher.classList.toggle('has-pro-tab', totalTabs === 3);
  switcher.classList.toggle('has-4-tabs', totalTabs === 4);
  if (window.TACTIKOPS_MOTION) {
    requestAnimationFrame(() => window.TACTIKOPS_MOTION.updateSlidingPill());
  }
}

function syncProLockUi() {
  const unlocked = Boolean(window.TACTIKOPS_PRO && typeof window.TACTIKOPS_PRO.isQaUnlocked === 'function' && window.TACTIKOPS_PRO.isQaUnlocked());
  const tabPro = document.getElementById('tool-tab-pro');
  const proShell = document.getElementById('pro-shell');
  if (tabPro) tabPro.classList.toggle('hidden', !unlocked);
  if (!unlocked && proShell) proShell.classList.add('hidden');
  syncToolSwitcherCols();
  syncSpatialHotspotsStatus();
}

function syncWarLockUi() {
  const unlocked = Boolean(window.TACTIKOPS_WAR && typeof window.TACTIKOPS_WAR.isQaUnlocked === 'function' && window.TACTIKOPS_WAR.isQaUnlocked());
  const tabWar = document.getElementById('tool-tab-war');
  const warShell = document.getElementById('war-shell');
  if (tabWar) tabWar.classList.toggle('hidden', !unlocked);
  if (!unlocked && warShell) warShell.classList.add('hidden');
  syncToolSwitcherCols();
  syncSpatialHotspotsStatus();
}

function applyProBarracksScan(scanData) {
  if (!scanData || typeof scanData !== 'object') return;
  const validUnits = ['shielder', 'ranger', 'rider'];
  const unitClass = validUnits.includes(scanData.unitClass) ? scanData.unitClass : state.troopClass;
  const tier = TROOP_TIERS.includes(String(scanData.tier || '').toUpperCase())
    ? String(scanData.tier).toUpperCase()
    : state.troopTier;

  const batchSize = Math.max(1, Math.min(1000000, Math.round(Number(scanData.batchSize) || state.batchSize)));
  const batchHours = Math.max(0, Math.min(999, Math.floor(Number(scanData.batchHours) || 0)));
  const batchMins = Math.max(0, Math.min(59, Math.floor(Number(scanData.batchMins) || 0)));
  const batchSecs = Math.max(0, Math.min(59, Math.floor(Number(scanData.batchSecs) || 0)));

  let speedPct = Math.max(0, Math.min(5000, Number(scanData.trainingSpeedPct) || 0));
  const defSec = Number(scanData.defaultTimeSec) || 0;
  const actSec = Number(scanData.actualTimeSec) || (batchHours * 3600 + batchMins * 60 + batchSecs);
  if (defSec > 0 && actSec > 0 && typeof window.TACTIKOPS_DATA?.deduceTrainingSpeed === 'function') {
    speedPct = window.TACTIKOPS_DATA.deduceTrainingSpeed(defSec, actSec).speedPct;
  }

  const combined = scanData.trainingPlusGeneral || null;
  const trainOnly = scanData.trainingOnly || null;
  let speedDays = Math.max(0, Math.min(999, Math.floor(Number(combined?.days ?? scanData.speedDays) || 0)));
  let speedHours = Math.max(0, Math.min(23, Math.floor(Number(combined?.hours ?? scanData.speedHours) || 0)));
  let speedMins = Math.max(0, Math.min(59, Math.floor(Number(combined?.mins ?? scanData.speedMins) || 0)));
  if (speedDays === 0 && speedHours === 0 && speedMins === 0 && trainOnly && Number(trainOnly.totalSec) > 0) {
    speedDays = Math.max(0, Math.floor(Number(trainOnly.days) || 0));
    speedHours = Math.max(0, Math.floor(Number(trainOnly.hours) || 0));
    speedMins = Math.max(0, Math.floor(Number(trainOnly.mins) || 0));
  }
  if (speedDays === 0 && speedHours === 0 && speedMins === 0 && Number(scanData.totalSpeedupHours) > 0) {
    const totalMins = Math.round(Number(scanData.totalSpeedupHours) * 60);
    speedDays = Math.floor(totalMins / 1440);
    speedHours = Math.floor((totalMins % 1440) / 60);
    speedMins = totalMins % 60;
  }

  state.troopMode = 'new';
  state.troopClass = unitClass;
  state.troopTier = tier;
  state.batchSize = batchSize;
  state.batchHours = batchHours;
  state.batchMins = (batchHours === 0 && batchMins === 0) ? 1 : batchMins;
  state.currentSpeedBuffPct = speedPct;
  state.batchConfigured = true;

  if (speedDays > 0 || speedHours > 0 || speedMins > 0) {
    state.calcMode = 'by_speedups';
    state.speedDays = speedDays;
    state.speedHours = speedHours;
    state.speedMins = speedMins;
  }

  const prevCal = state.calibration || createDefaultState().calibration;
  const nextPointsOverrides = { ...(prevCal.pointsOverrides || {}) };
  if (scanData.tierPoints && typeof scanData.tierPoints === 'object') {
    for (const k of TROOP_TIERS) {
      const v = Number(scanData.tierPoints[k]);
      if (Number.isFinite(v) && v > 0) nextPointsOverrides[k] = String(v);
    }
  }
  const activePts = Number(scanData.pointsPerTroop);
  if (Number.isFinite(activePts) && activePts > 0) {
    nextPointsOverrides[tier] = String(activePts);
  }

  // Activate Barracks Calibration Override automatically for 100% precision
  state.calibration = {
    ...prevCal,
    pointsOverrides: nextPointsOverrides,
    barracksEnabled: true,
    barracksTimeMode: 'shown',
    barracksBatchSize: String(batchSize),
    barracksHours: String(batchHours),
    barracksMins: String(batchMins),
    barracksSecs: String(batchSecs)
  };

  autoSave();
  renderStep3All();
  switchActiveTool('troops');
  goToStep(4, true);
  showToast(t('pro.appliedToCalcToast'), 'success');
}

window.hasVotedTool = hasVotedTool;
window.voteTopupInterest = voteTopupInterest;
window.syncTopupLockUi = syncTopupLockUi;
window.syncProLockUi = syncProLockUi;
window.syncWarLockUi = syncWarLockUi;
window.applyProBarracksScan = applyProBarracksScan;
window.enterToolFromDiorama = enterToolFromDiorama;
window.returnToSpatialLobby = returnToSpatialLobby;
window.onWarHotspotClick = onWarHotspotClick;
window.openDecisionDrawerModal = openDecisionDrawerModal;
window.syncSpatialHotspotsStatus = syncSpatialHotspotsStatus;

function voteUpcomingTool(toolId) {
  const cid = getClientId();
  const voteKey = `${toolId}`;
  if (votedTools[voteKey] || votedTools[`${cid}:${toolId}`] || runtime.pendingVotes.has(voteKey)) return;

  runtime.pendingVotes.add(voteKey);
  votedTools[voteKey] = true;
  votedTools[`${cid}:${toolId}`] = true;
  saveVotes(votedTools);
  renderUpcomingTools();

  const toolObj = UPCOMING_TOOLS.find(item => item.id === toolId);
  showToast(t('toasts.voteSaved'), 'success');

  sendPrivatePayload({
    type: 'vote',
    choice: toolId,
    message: toolObj ? L(toolObj.title) : toolId
  }).finally(() => {
    runtime.pendingVotes.delete(voteKey);
  });
}

function renderUpcomingTools() {
  const grid = document.getElementById('upcoming-tools-grid');
  if (!grid) return;

  grid.innerHTML = UPCOMING_TOOLS.map(tool => {
    const voted = Boolean(votedTools[tool.id]);
    const title = L(tool.title);
    const subtitle = L(tool.subtitle);
    return `
      <article class="upcoming-card flex flex-col justify-between">
        <div>
          ${tool.svg}
          <div class="p-3.5 space-y-1">
            <div class="flex items-center justify-between gap-2">
              <h3 class="font-display text-sm sm:text-base font-extrabold text-[#EAECEF]">${escapeHtml(title)}</h3>
              ${tool.soonBadge ? `<span class="tab-soon-badge">${escapeHtml(t('nav.soonBadge'))}</span>` : ''}
            </div>
            <p class="text-xs text-muted leading-relaxed">${escapeHtml(subtitle)}</p>
          </div>
        </div>
        <div class="px-3.5 pb-3.5">
          <button type="button" id="vote-btn-${tool.id}" onclick="voteUpcomingTool('${tool.id}')" ${voted ? 'disabled' : ''} class="vote-btn ${voted ? 'is-voted' : ''}">
            ${escapeHtml(tool.interestBtn
              ? (voted ? t('upcoming.interestDoneBtn') : t('upcoming.interestBtn'))
              : (voted ? t('upcoming.votedBtn') : t('upcoming.voteBtn')))}
          </button>
        </div>
      </article>
    `;
  }).join('');
}

// ---------------------------------------------------------------------
// 11. ZERO-GUESS DISTRICT UTC CALENDAR & TOP STRIP
// ---------------------------------------------------------------------
function markServerOnboardingCompleted() {
  state.serverOnboardingDone = true;
  try { localStorage.setItem(STORAGE_SERVER_ONBOARDING, '1'); } catch {}
  autoSave();
}

function buildAutoServerPreviewHtml() {
  const prof = resolveDistrictProfile(runtime.obDraftStateNum, runtime.obDraftHeroGen);
  const draftUtc = runtime.obDraftDuelDay !== null ? getUtcDayStartMs() : null;
  const tracked = getTrackedAllianceDuelDay(runtime.obDraftDuelDay, draftUtc, prof);

  const meta = [];
  if (prof.hasDistrict) meta.push(t('preview.stateLabel', { num: prof.districtNum }));
  if (prof.hasGen) meta.push(prof.gen);

  return `
    <div class="space-y-2">
      <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span class="font-bold text-muted">${escapeHtml(t('preview.summaryTitle'))}</span>
        ${meta.length ? `<span class="mono-num font-bold text-accent-2">${escapeHtml(meta.join(' • '))}</span>` : ''}
      </div>
      <p class="text-xs text-[#EAECEF]">
        <strong class="text-accent-2">${escapeHtml(t('preview.todayUtc'))}</strong>
        ${escapeHtml(tracked.configured ? (tracked.stageLabel || tracked.detailLabel) : t('preview.dayUnset'))}
      </p>
      ${prof.hasGen && prof.unlocks.length ? `
        <p class="text-xs text-muted">${escapeHtml(t('preview.unlocksTitle'))} ${escapeHtml(prof.unlocks.join(' • '))}</p>
      ` : `<p class="text-xs text-muted">${escapeHtml(t('preview.genUnset'))}</p>`}
      <p class="text-[11px] text-muted pt-1.5 border-t border-white/[0.07]">${escapeHtml(t('preview.autoAdvanceNote'))}</p>
    </div>
  `;
}

function openServerOnboarding(isEdit = false) {
  runtime.onboardingIsEdit = Boolean(isEdit);
  const tracked = getCurrentTrackedDuelDay();
  runtime.obDraftStateNum = state.stateNum || '';
  runtime.obDraftHeroGen = state.heroGen || '';
  runtime.obDraftDuelDay = tracked.configured ? tracked.day : null;

  const inp = document.getElementById('ob-stateNum');
  if (inp) inp.value = runtime.obDraftStateNum;

  const skipBtn = document.getElementById('btn-ob-skip');
  if (skipBtn) {
    skipBtn.textContent = isEdit ? t('modals.obCloseNoEdit') : t('modals.obSkip');
  }

  renderOnboardingPickers();
  renderOnboardingAutoPreview();
  openModal('modal-onboarding');
}

function onOnboardingStateInput(val) {
  runtime.obDraftStateNum = String(val || '').replace(/\D/g, '').slice(0, 8);
  renderOnboardingAutoPreview();
}

function selectOnboardingDuelDay(dayVal) {
  const d = Number(dayVal);
  if (!Number.isInteger(d) || d < 0 || d > 6) return;
  runtime.obDraftDuelDay = d;
  renderOnboardingPickers();
  renderOnboardingAutoPreview();
}

function selectOnboardingHeroGen(genId) {
  if (!['G1', 'G2', 'G3'].includes(genId)) return;
  runtime.obDraftHeroGen = genId;
  renderOnboardingPickers();
  renderOnboardingAutoPreview();
}

function renderOnboardingPickers() {
  const dayGrid = document.getElementById('ob-duel-day-grid');
  const genGrid = document.getElementById('ob-gen-grid');

  if (dayGrid) {
    dayGrid.innerHTML = DUEL_DAY_OPTIONS.map(opt => {
      const isSelected = runtime.obDraftDuelDay === opt.day;
      const spanClass = opt.day === 0 ? 'col-span-2 sm:col-span-2' : '';
      return `
        <button type="button" onclick="selectOnboardingDuelDay(${opt.day})" class="day-pick-btn ${spanClass} ${isSelected ? 'is-active' : ''}">
          <span class="block">${escapeHtml(L(opt.short))}</span>
          <span class="day-sub">${escapeHtml(L(opt.name))}</span>
        </button>
      `;
    }).join('');
  }

  if (genGrid) {
    genGrid.innerHTML = HERO_GENERATIONS.map(g => `
      <button type="button" onclick="selectOnboardingHeroGen('${g.gen}')" class="gen-pick-btn mono-num ${runtime.obDraftHeroGen === g.gen ? 'is-active' : ''}">
        <span class="block">${g.gen}</span>
        ${g.eraTag ? `<span class="gen-era-sub">${escapeHtml(L(g.eraTag))}</span>` : ''}
      </button>
    `).join('');
  }
}

function renderOnboardingAutoPreview() {
  const box = document.getElementById('ob-auto-preview');
  if (!box) return;
  box.innerHTML = buildAutoServerPreviewHtml();
}

function saveServerOnboarding() {
  const rawState = String(document.getElementById('ob-stateNum')?.value || '').replace(/\D/g, '').slice(0, 8);
  state.stateNum = rawState;
  state.heroGen = ['G1', 'G2', 'G3'].includes(runtime.obDraftHeroGen) ? runtime.obDraftHeroGen : '';
  if (Number.isInteger(runtime.obDraftDuelDay) && runtime.obDraftDuelDay >= 0 && runtime.obDraftDuelDay <= 6) {
    state.serverStartDate = '';
    profile.cycleMode = 'day';
    saveProfile();
    state.duelDayAnchorValue = runtime.obDraftDuelDay;
    state.duelDayAnchorUtc = getUtcDayStartMs();
  }
  markServerOnboardingCompleted();

  closeModal('modal-onboarding');
  renderServerTacticalStrip();
  renderAllianceDuelReminder();
  if (runtime.currentStep === 3) renderStep3All();
  if (runtime.currentStep === 4) renderResultsScreen();
  showToast(t('toasts.serverSaved'), 'success');
}

function skipServerOnboarding() {
  markServerOnboardingCompleted();
  closeModal('modal-onboarding');
  renderServerTacticalStrip();
}

function renderServerTacticalStrip() {
  const stateBadge = document.getElementById('strip-state-badge');
  const genBadge = document.getElementById('strip-gen-badge');
  const dayBadge = document.getElementById('strip-day-badge');
  const ageBadge = document.getElementById('strip-age-badge');
  const roleBadge = document.getElementById('strip-role-badge');
  const decisionDot = document.getElementById('decision-status-dot');
  const decisionText = document.getElementById('strip-decision-text');
  const f2pTag = document.getElementById('strip-f2p-tag');
  const weeklyBtn = document.getElementById('btn-open-weekly-plan');
  const weeklyLabel = document.getElementById('btn-weekly-plan-label');
  const headerProfileBtn = document.getElementById('header-profile-btn');
  const headerProfileDot = document.getElementById('header-profile-dot');

  const prof = getCurrentServerProfile();
  const tracked = getCurrentTrackedDuelDay();
  const decision = getDuelDecisionForDay(tracked.configured ? tracked.day : null);
  const isLeader = profile.role === 'leader';
  const isF2p = profile.spendTier === 'f2p';
  const isConfigured = Boolean(profile.spendTier || prof.hasGen || tracked.configured || isLeader);

  if (stateBadge) {
    if (prof.hasDistrict) {
      stateBadge.textContent = `${t('strip.statePrefix')}${prof.districtNum}`;
      stateBadge.classList.remove('hidden');
    } else {
      stateBadge.textContent = '';
      stateBadge.classList.add('hidden');
    }
  }
  if (genBadge) genBadge.textContent = prof.hasGen ? prof.gen : t('strip.genUnset');
  if (dayBadge) {
    dayBadge.textContent = tracked.configured ? tracked.stageLabel : tracked.shortLabel;
  }
  if (ageBadge) {
    if (tracked.serverAgeDays) {
      ageBadge.textContent = `• ${t('decision.serverAgeTag', { days: tracked.serverAgeDays })}`;
      ageBadge.classList.remove('hidden');
    } else {
      ageBadge.textContent = '';
      ageBadge.classList.add('hidden');
    }
  }
  if (roleBadge) {
    roleBadge.textContent = t('decision.leaderRoleBadge');
    roleBadge.classList.toggle('hidden', !isLeader);
  }
  if (decisionDot) {
    decisionDot.className = `decision-dot is-${decision.tone}`;
  }
  if (decisionText) {
    decisionText.textContent = decision.detail;
  }
  if (f2pTag) {
    f2pTag.textContent = t('decision.f2pTag');
    f2pTag.classList.toggle('hidden', !isF2p);
  }
  if (weeklyBtn) {
    weeklyBtn.classList.toggle('is-leader', isLeader);
  }
  if (weeklyLabel) {
    weeklyLabel.textContent = isLeader ? t('decision.leaderShortcutBtn') : t('decision.weeklyPlanBtn');
  }
  if (headerProfileBtn) {
    headerProfileBtn.classList.toggle('is-configured', isConfigured);
  }
  if (headerProfileDot) {
    headerProfileDot.classList.toggle('hidden', !isConfigured);
  }

  // Sync Spatial Radar Hotspot (1-word action: Save | Train | Spend) & Workspace Mini Chip
  const spatialWord = document.getElementById('spatial-decision-word');
  if (spatialWord) {
    spatialWord.textContent = decision.word;
    spatialWord.className = `hotspot-decision-word is-${decision.tone}`;
  }
  const wsWord = document.getElementById('workspace-decision-word');
  if (wsWord) wsWord.textContent = decision.word;
  const wsDot = document.getElementById('workspace-decision-dot');
  if (wsDot) wsDot.className = `decision-dot is-${decision.tone}`;

  // Render 6-Day Alliance Duel Horizontal Animated Timeline inside Live Decision Bar
  const tlWrap = document.getElementById('decision-duel-timeline');
  if (tlWrap) {
    const activeDay = tracked.configured && !tracked.isRestDay ? tracked.day : null;
    const nodes = [1, 2, 3, 4, 5, 6].map(d => {
      const tone = d === 4 ? 'train' : (d >= 5 ? 'spend' : 'hold');
      const phaseTag = d === 4 ? t('visual.phaseTrain') : (d >= 5 ? t('visual.phaseSpend') : t('visual.phaseHold'));
      const isCur = activeDay === d;
      return `
        <div class="duel-node is-${tone} ${isCur ? 'is-current' : ''}" ${isCur ? 'aria-current="step"' : ''}>
          <span class="duel-node-num" dir="ltr">D${d}</span>
          <span class="duel-node-tag">${escapeHtml(phaseTag)}</span>
          <span class="duel-node-bar" aria-hidden="true"></span>
        </div>
      `;
    }).join('');
    tlWrap.innerHTML = `
      <div class="flex items-center justify-between gap-2 mb-1.5">
        <span class="text-[10.5px] font-bold text-muted">${escapeHtml(t('visual.timelineTitle'))}</span>
        ${activeDay ? `<span class="mono-num text-[10.5px] font-bold text-accent-2" dir="ltr">D${activeDay} / 06</span>` : ''}
      </div>
      <div class="duel-timeline-track">${nodes}</div>
    `;
  }

  updateUtcResetCountdown();
}

function updateUtcResetCountdown() {
  const el = document.getElementById('utc-reset-countdown');
  const spatialClock = document.getElementById('spatial-reset-clock');
  const wsClock = document.getElementById('workspace-reset-clock');
  const localClockEl = document.getElementById('local-reset-clock');
  if (!el && !spatialClock && !wsClock) return;
  const now = new Date();
  const utcDateKey = `${now.getUTCFullYear()}-${now.getUTCMonth()}-${now.getUTCDate()}`;
  if (runtime.lastUtcDateKey !== null && runtime.lastUtcDateKey !== utcDateKey) {
    runtime.lastUtcDateKey = utcDateKey;
    renderServerTacticalStrip();
    renderAllianceDuelReminder();
    if (runtime.currentStep === 3) renderStep3DistrictPickers();
  } else {
    runtime.lastUtcDateKey = utcDateKey;
  }
  const nextUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1, 0, 0, 0);
  if (localClockEl) {
    const resetLocalDate = new Date(nextUtc);
    const lhh = String(resetLocalDate.getHours()).padStart(2, '0');
    const lmm = String(resetLocalDate.getMinutes()).padStart(2, '0');
    localClockEl.textContent = `${lhh}:${lmm}`;
  }
  const diffSec = Math.max(0, Math.floor((nextUtc - now.getTime()) / 1000));
  const hh = String(Math.floor(diffSec / 3600)).padStart(2, '0');
  const mm = String(Math.floor((diffSec % 3600) / 60)).padStart(2, '0');
  const ss = String(diffSec % 60).padStart(2, '0');
  const clockStr = `${hh}:${mm}:${ss}`;
  if (el) el.textContent = clockStr;
  if (spatialClock) spatialClock.textContent = clockStr;
  if (wsClock) wsClock.textContent = clockStr;
}

function startUtcResetTimer() {
  updateUtcResetCountdown();
  if (runtime.utcTimerId) clearInterval(runtime.utcTimerId);
  runtime.utcTimerId = setInterval(updateUtcResetCountdown, 1000);
}

// ---------------------------------------------------------------------
// 12. SAVED DUEL PLANS ENGINE (MAX 5, COMPARE / LOAD / COPY)
// ---------------------------------------------------------------------
function getPlanDisplayTitle(plan) {
  const custom = String(plan?.customTitle || '').trim();
  if (custom) return custom;
  if (plan?.titleKey) {
    return t(plan.titleKey, plan.titleParams || {});
  }
  if (plan.troopMode === 'promote') {
    return t('plans.autoTitlePromote', { from: plan.promoteFromTier, to: plan.promoteToTier });
  }
  return t('plans.autoTitleNew', { tier: plan.troopTier });
}

function getDuelDayShortLabel(dayVal, genVal) {
  if (dayVal === null || dayVal === undefined) return '';
  const d = Number(dayVal);
  if (!Number.isInteger(d) || d < 0 || d > 6) return '';
  if (d === 0) {
    const hasSvs = genVal === 'G3';
    if (getLang() === 'en') return hasSvs ? 'Battlefield Relief' : 'Off-Cycle';
    return hasSvs ? 'إسعاف ساحة المعركة' : 'خارج الجولة';
  }
  const opt = DUEL_DAY_OPTIONS.find(o => o.day === d);
  return opt ? L(opt.short) : '';
}

function formatPlanDate(isoStr) {
  const d = new Date(isoStr);
  if (Number.isNaN(d.getTime())) return '';
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const mi = String(d.getMinutes()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd} ${hh}:${mi}`;
}

function getCalcModeLabel(mode) {
  const map = {
    by_count: t('copy.modeByCount'),
    by_speedups: t('copy.modeBySpeedups'),
    by_target_points: t('copy.modeByPoints')
  };
  return map[mode] || map.by_count;
}

function getUnitLabelById(classId) {
  const u = TROOP_CLASSES.find(c => c.id === classId) || TROOP_CLASSES[0];
  return L(u.label);
}

function getEventLabelById(presetId) {
  const p = TROOP_EVENT_PRESETS.find(ev => ev.id === presetId) || TROOP_EVENT_PRESETS[0];
  return L(p.title);
}

function saveCurrentPlan() {
  const r = runtime.lastCalcSnapshot || computeCalculation();
  const labelInput = document.getElementById('inp-plan-label');
  const customTitle = String(labelInput?.value || '').trim().slice(0, 44);
  const prof = getCurrentServerProfile();
  const tracked = getCurrentTrackedDuelDay();
  const hours = r.totalSec > 0 ? (r.totalSec / 3600) : 0;
  const ptsPerHour = (r.pointsReady && hours > 0) ? Math.round(r.totalPoints / hours) : 0;

  const customCfg = state.customEventConfig[state.troopEventPreset]
    ? { ...state.customEventConfig[state.troopEventPreset] }
    : { troopPts: '', speedupPtsPerMin: '' };

  const titleKey = state.troopMode === 'promote' ? 'plans.autoTitlePromote' : 'plans.autoTitleNew';
  const titleParams = state.troopMode === 'promote'
    ? { from: state.promoteFromTier, to: state.promoteToTier }
    : { tier: state.troopTier };

  const newPlan = {
    id: `plan_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    customTitle,
    titleKey,
    titleParams,
    createdAt: new Date().toISOString(),
    calcMode: state.calcMode,
    troopMode: state.troopMode,
    troopClass: state.troopClass,
    troopTier: state.troopTier,
    promoteFromTier: state.promoteFromTier,
    promoteToTier: state.promoteToTier,
    troopEventPreset: state.troopEventPreset,
    duelDay: tracked.configured ? tracked.day : null,
    isCalibrated: Boolean(r.isCalibrated),
    customEventSnapshot: customCfg,
    serverNum: state.stateNum || '',
    gen: prof.gen,
    inputs: {
      targetTroopCount: state.targetTroopCount,
      speedDays: state.speedDays,
      speedHours: state.speedHours,
      speedMins: state.speedMins,
      targetPoints: state.targetPoints,
      batchSize: state.batchSize,
      batchHours: state.batchHours,
      batchMins: state.batchMins,
      currentSpeedBuffPct: state.currentSpeedBuffPct,
      tempBuffs: { ...state.tempBuffs },
      calibration: state.calibration ? {
        ...state.calibration,
        pointsOverrides: { ...(state.calibration.pointsOverrides || {}) }
      } : createDefaultState().calibration
    },
    results: {
      troops: r.troops,
      batchesRounded: Math.ceil(r.batches),
      batchesExact: Number(r.batches.toFixed(1)),
      effectiveBatchSize: r.cal.effectiveBatchSize,
      effectiveBatchSec: Math.round(r.cal.effectiveBatchSec),
      totalSec: Math.round(r.totalSec),
      totalMins: Math.ceil(r.totalSec / 60),
      totalPoints: Math.round(r.totalPoints),
      pointsReady: Boolean(r.pointsReady),
      ptsPerHour,
      timeSavedByBuffsSec: Math.round(r.timeSavedByBuffsSec || 0),
      ministryTimeSavedSec: Math.round(r.ministryComparison ? r.ministryComparison.timeSavedSec : 0)
    }
  };

  savedPlans.unshift(newPlan);
  if (savedPlans.length > MAX_SAVED_PLANS) savedPlans.length = MAX_SAVED_PLANS;
  persistSavedPlans();

  const validIds = new Set(savedPlans.map(p => p.id));
  runtime.comparePlanIds = runtime.comparePlanIds.filter(id => validIds.has(id));

  if (labelInput) labelInput.value = '';
  updateHeaderPlansBadge();
  renderResultsSavedPlansStrip();
  showToast(t('toasts.planSaved'), 'success');
}

function renderResultsSavedPlansStrip() {
  const strip = document.getElementById('results-saved-plans-strip');
  if (!strip) return;
  if (savedPlans.length === 0) {
    strip.classList.add('hidden');
    strip.innerHTML = '';
    return;
  }

  strip.classList.remove('hidden');
  const preview = savedPlans.slice(0, 2);
  strip.innerHTML = `
    <div class="space-y-2.5">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <span class="text-xs font-extrabold text-[#EAECEF]">${escapeHtml(t('plans.stripTitle', { count: savedPlans.length }))}</span>
        <button type="button" onclick="openPlansModal()" class="text-xs font-bold text-accent-2 hover:text-[#EAECEF] cursor-pointer">
          ${escapeHtml(t('plans.stripOpenAll'))}
        </button>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
        ${preview.map(p => {
          const ptsTxt = p.results.pointsReady
            ? t('plans.ptsUnit', { val: fmtNum(p.results.totalPoints) })
            : t('plans.unset');
          const calTag = p.isCalibrated ? t('plans.calBadgeCalibrated') : t('plans.calBadgeDefault');
          return `
            <div class="p-2.5 rounded bg-[#080A0D] border border-white/[0.07] flex items-center justify-between gap-2">
              <div class="min-w-0 space-y-0.5">
                <div class="flex items-center gap-1.5 min-w-0">
                  <strong class="text-xs text-[#EAECEF] truncate">${escapeHtml(getPlanDisplayTitle(p))}</strong>
                  <span class="cal-status-badge ${p.isCalibrated ? 'is-calibrated' : ''}">${escapeHtml(calTag)}</span>
                </div>
                <span class="mono-num text-[11px] text-muted block truncate">${escapeHtml(fmtNum(p.results.troops))} • ${escapeHtml(formatDurationCompact(p.results.totalSec))} • ${escapeHtml(ptsTxt)}</span>
              </div>
              <button type="button" onclick="loadSavedPlan('${p.id}')" class="plan-action-btn is-primary shrink-0">
                ${escapeHtml(t('plans.loadBtn'))}
              </button>
            </div>
          `;
        }).join('')}
      </div>
    </div>
  `;
}

function openPlansModal() {
  renderPlansModal();
  openModal('modal-plans');
}

function toggleComparePlan(planId) {
  const idx = runtime.comparePlanIds.indexOf(planId);
  if (idx >= 0) {
    runtime.comparePlanIds.splice(idx, 1);
  } else {
    if (runtime.comparePlanIds.length >= 2) runtime.comparePlanIds.shift();
    runtime.comparePlanIds.push(planId);
  }
  renderPlansModal();
}

function compareLatestTwoPlans() {
  if (savedPlans.length < 2) {
    showToast(t('toasts.needTwoToCompare'), 'info');
    return;
  }
  runtime.comparePlanIds = [savedPlans[0].id, savedPlans[1].id];
  renderPlansModal();
}

function clearPlanComparison() {
  runtime.comparePlanIds = [];
  renderPlansModal();
}

function renderPlansCompareArea() {
  const box = document.getElementById('plans-compare-area');
  if (!box) return;
  if (runtime.comparePlanIds.length < 2) {
    box.classList.add('hidden');
    box.innerHTML = '';
    return;
  }

  const planA = savedPlans.find(p => p.id === runtime.comparePlanIds[0]);
  const planB = savedPlans.find(p => p.id === runtime.comparePlanIds[1]);
  if (!planA || !planB) {
    runtime.comparePlanIds = [];
    box.classList.add('hidden');
    box.innerHTML = '';
    return;
  }

  const bothPts = planA.results.pointsReady && planB.results.pointsReady;
  const timeDeltaSec = (planB.results.totalSec || 0) - (planA.results.totalSec || 0);
  const timePart = timeDeltaSec > 30
    ? t('plans.diffTimeSavedA', { dur: formatDurationCompact(timeDeltaSec) })
    : timeDeltaSec < -30
      ? t('plans.diffTimeSavedB', { dur: formatDurationCompact(Math.abs(timeDeltaSec)) })
      : t('plans.diffTimeEqual');

  let diffSummary = '';
  if (bothPts) {
    const ptsDiff = planA.results.totalPoints - planB.results.totalPoints;
    const ptsPart = ptsDiff > 0
      ? t('plans.diffPtsHigher', { pts: fmtNum(ptsDiff) })
      : ptsDiff < 0
        ? t('plans.diffPtsLower', { pts: fmtNum(Math.abs(ptsDiff)) })
        : t('plans.diffPtsEqual');

    let effPart = '';
    if (planA.results.ptsPerHour > 0 && planB.results.ptsPerHour > 0) {
      const pct = (((planA.results.ptsPerHour - planB.results.ptsPerHour) / planB.results.ptsPerHour) * 100).toFixed(1);
      if (Number(pct) > 0) effPart = ' ' + t('plans.diffEffHigher', { pct });
      else if (Number(pct) < 0) effPart = ' ' + t('plans.diffEffLower', { pct });
    }
    diffSummary = `${ptsPart}${effPart} ${timePart}`;
  } else {
    const tDiff = planA.results.troops - planB.results.troops;
    diffSummary = `${t('plans.diffNoPts', { troops: `${tDiff >= 0 ? '+' : ''}${fmtNum(tDiff)}` })} ${timePart}`;
  }

  const renderSide = (plan, tagLabel) => {
    const savedSec = Number(plan.results.timeSavedByBuffsSec || 0);
    const calTag = plan.isCalibrated ? t('plans.calBadgeCalibrated') : t('plans.calBadgeDefault');
    const dayTag = getDuelDayShortLabel(plan.duelDay, plan.gen);
    return `
    <div class="p-3 rounded bg-[#12151A] border border-white/[0.07] space-y-1 text-xs">
      <div class="flex items-center justify-between gap-2">
        <span class="font-bold text-accent-2">${escapeHtml(tagLabel)}</span>
        <span class="cal-status-badge ${plan.isCalibrated ? 'is-calibrated' : ''}">${escapeHtml(calTag)}</span>
      </div>
      <strong class="text-sm text-[#EAECEF] block truncate">${escapeHtml(getPlanDisplayTitle(plan))}</strong>
      <p class="text-[11px] text-muted truncate">${escapeHtml(getEventLabelById(plan.troopEventPreset))}${dayTag ? ` • ${escapeHtml(dayTag)}` : ''}</p>
      <p class="text-muted">${escapeHtml(t('plans.metricPoints'))}: <strong class="mono-num text-accent-2">${escapeHtml(plan.results.pointsReady ? fmtNum(plan.results.totalPoints) : t('plans.unset'))}</strong></p>
      <p class="text-muted">${escapeHtml(t('plans.metricEff'))}: <strong class="mono-num text-[#EAECEF]">${escapeHtml(plan.results.pointsReady && plan.results.ptsPerHour > 0 ? t('plans.ptsPerHrUnit', { val: fmtNum(plan.results.ptsPerHour) }) : '—')}</strong></p>
      <p class="text-muted">${escapeHtml(t('plans.metricTime'))}: <strong class="mono-num text-[#EAECEF]">${escapeHtml(formatDurationCompact(plan.results.totalSec))}</strong></p>
      <p class="text-muted">${escapeHtml(t('plans.metricSaved'))}: <strong class="mono-num text-[#34D399]">${escapeHtml(savedSec > 0 ? formatDurationCompact(savedSec) : t('duration.zero'))}</strong></p>
    </div>
  `;
  };

  box.classList.remove('hidden');
  box.innerHTML = `
    <div class="plans-compare-box space-y-2.5">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h3 class="text-sm font-extrabold text-[#EAECEF]">${escapeHtml(t('plans.compareTitle'))}</h3>
        <button type="button" onclick="clearPlanComparison()" class="text-xs font-bold text-muted hover:text-[#EAECEF] cursor-pointer">
          ${escapeHtml(t('plans.compareClose'))}
        </button>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
        ${renderSide(planA, t('plans.planA'))}
        ${renderSide(planB, t('plans.planB'))}
      </div>
      <p class="text-xs text-[#EAECEF]">
        <strong class="text-accent-2">${escapeHtml(t('plans.diffLabel'))}</strong> ${escapeHtml(diffSummary)}
      </p>
    </div>
  `;
}

function renderPlansModal() {
  const capEl = document.getElementById('modal-plans-cap');
  const listEl = document.getElementById('plans-list-area');
  const footerEl = document.getElementById('plans-modal-footer');
  const cmpLatestBtn = document.getElementById('btn-compare-latest');

  if (capEl) capEl.textContent = `${savedPlans.length}/${MAX_SAVED_PLANS}`;

  const validIds = new Set(savedPlans.map(p => p.id));
  runtime.comparePlanIds = runtime.comparePlanIds.filter(id => validIds.has(id));

  renderPlansCompareArea();

  if (!listEl) return;

  if (savedPlans.length === 0) {
    if (footerEl) footerEl.classList.add('hidden');
    listEl.innerHTML = `
      <div class="p-5 rounded bg-[#080A0D] border border-white/[0.07] text-center space-y-1">
        <strong class="text-sm text-[#EAECEF] block">${escapeHtml(t('plans.emptyTitle'))}</strong>
        <p class="text-xs text-muted">${escapeHtml(t('plans.emptyDesc'))}</p>
      </div>
    `;
    return;
  }

  if (footerEl) footerEl.classList.remove('hidden');
  if (cmpLatestBtn) cmpLatestBtn.classList.toggle('hidden', savedPlans.length < 2);

  listEl.innerHTML = savedPlans.map(plan => {
    const isCmp = runtime.comparePlanIds.includes(plan.id);
    const metaBadges = [];
    if (plan.serverNum) metaBadges.push(`${t('strip.statePrefix')}${plan.serverNum}`);
    if (plan.gen) metaBadges.push(plan.gen);
    const ptsText = plan.results.pointsReady
      ? t('plans.ptsUnit', { val: fmtNum(plan.results.totalPoints) })
      : t('plans.unset');
    const effText = (plan.results.pointsReady && plan.results.ptsPerHour > 0)
      ? t('plans.ptsPerHrUnit', { val: fmtNum(plan.results.ptsPerHour) })
      : '—';
    const calTag = plan.isCalibrated ? t('plans.calBadgeCalibrated') : t('plans.calBadgeDefault');
    const dayTag = getDuelDayShortLabel(plan.duelDay, plan.gen);
    const eventDayTag = `${getEventLabelById(plan.troopEventPreset)}${dayTag ? ` • ${dayTag}` : ''}`;

    return `
      <article class="plan-card ${isCmp ? 'is-compared' : ''} space-y-2.5">
        <div class="flex flex-wrap items-start justify-between gap-2">
          <div class="min-w-0 space-y-1">
            <h3 class="text-sm font-extrabold text-[#EAECEF] truncate">${escapeHtml(getPlanDisplayTitle(plan))}</h3>
            <div class="flex flex-wrap items-center gap-1.5">
              <span class="cal-status-badge">${escapeHtml(eventDayTag)}</span>
              <span class="cal-status-badge ${plan.isCalibrated ? 'is-calibrated' : ''}">${escapeHtml(calTag)}</span>
              <span class="text-[11px] text-muted">${escapeHtml(getUnitLabelById(plan.troopClass))} • ${escapeHtml(getCalcModeLabel(plan.calcMode))}</span>
            </div>
          </div>
          <div class="text-end shrink-0 mono-num text-[11px] text-muted">
            ${metaBadges.length ? `<span class="text-[#EAECEF] block">${escapeHtml(metaBadges.join(' • '))}</span>` : ''}
            <span dir="ltr">${escapeHtml(formatPlanDate(plan.createdAt))}</span>
          </div>
        </div>

        <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs pt-2 border-t border-white/[0.07]">
          <div>
            <span class="text-muted block">${escapeHtml(t('plans.metricPoints'))}</span>
            <strong class="mono-num text-accent-2">${escapeHtml(ptsText)}</strong>
          </div>
          <div>
            <span class="text-muted block">${escapeHtml(t('plans.metricEff'))}</span>
            <strong class="mono-num text-[#EAECEF]">${escapeHtml(effText)}</strong>
          </div>
          <div>
            <span class="text-muted block">${escapeHtml(t('plans.metricTime'))}</span>
            <strong class="mono-num text-[#EAECEF]">${escapeHtml(formatDurationCompact(plan.results.totalSec))}</strong>
          </div>
          <div>
            <span class="text-muted block">${escapeHtml(t('plans.metricSaved'))}</span>
            <strong class="mono-num text-[#34D399]">${escapeHtml((plan.results.timeSavedByBuffsSec || 0) > 0 ? formatDurationCompact(plan.results.timeSavedByBuffsSec) : t('duration.zero'))}</strong>
          </div>
        </div>

        <div class="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/[0.07]">
          <div class="flex flex-wrap items-center gap-1.5">
            <button type="button" onclick="loadSavedPlan('${plan.id}')" class="plan-action-btn is-primary">${escapeHtml(t('plans.loadBtn'))}</button>
            <button type="button" onclick="copySavedPlanSummary('${plan.id}')" class="plan-action-btn">${escapeHtml(t('plans.copyBtn'))}</button>
            ${savedPlans.length >= 2 ? `
              <button type="button" onclick="toggleComparePlan('${plan.id}')" class="plan-action-btn ${isCmp ? 'is-active-cmp' : ''}">
                ${escapeHtml(isCmp ? t('plans.comparingBtn') : t('plans.compareBtn'))}
              </button>
            ` : ''}
          </div>
          <button type="button" onclick="deleteSavedPlan('${plan.id}')" class="plan-action-btn is-danger">${escapeHtml(t('plans.deleteBtn'))}</button>
        </div>
      </article>
    `;
  }).join('');
}

function loadSavedPlan(planId) {
  const plan = savedPlans.find(p => p.id === planId);
  if (!plan) return;

  state.calcMode = plan.calcMode || 'by_count';
  state.troopMode = plan.troopMode || 'new';
  state.troopClass = plan.troopClass || 'shielder';
  state.troopTier = plan.troopTier || 'T9';
  state.promoteFromTier = plan.promoteFromTier || 'T8';
  state.promoteToTier = plan.promoteToTier || 'T9';
  state.troopEventPreset = plan.troopEventPreset || 'seasonal';

  if (plan.customEventSnapshot && state.customEventConfig[state.troopEventPreset]) {
    state.customEventConfig[state.troopEventPreset] = { ...plan.customEventSnapshot };
  }

  if (plan.inputs) {
    state.targetTroopCount = plan.inputs.targetTroopCount ?? state.targetTroopCount;
    state.speedDays = plan.inputs.speedDays ?? state.speedDays;
    state.speedHours = plan.inputs.speedHours ?? state.speedHours;
    state.speedMins = plan.inputs.speedMins ?? state.speedMins;
    state.targetPoints = plan.inputs.targetPoints ?? state.targetPoints;
    state.batchSize = Math.max(1, parseInt(plan.inputs.batchSize, 10) || state.batchSize);
    state.batchHours = Math.max(0, parseInt(plan.inputs.batchHours, 10) || 0);
    state.batchMins = Math.max(0, parseInt(plan.inputs.batchMins, 10) || 0);
    if (Number.isFinite(Number(plan.inputs.currentSpeedBuffPct))) {
      state.currentSpeedBuffPct = Math.max(0, Math.min(5000, Number(plan.inputs.currentSpeedBuffPct)));
    }
    if (plan.inputs.tempBuffs) {
      state.tempBuffs = {
        ministry50: Boolean(plan.inputs.tempBuffs.ministry50 || plan.inputs.tempBuffs.speed50),
        speed10: Boolean(plan.inputs.tempBuffs.speed10),
        speed20: Boolean(plan.inputs.tempBuffs.speed20),
        cap200: Boolean(plan.inputs.tempBuffs.cap200)
      };
    }
    if (plan.inputs.calibration) {
      state.calibration = {
        ...createDefaultState().calibration,
        ...plan.inputs.calibration,
        pointsOverrides: { ...(plan.inputs.calibration.pointsOverrides || {}) }
      };
    }
  }

  if (plan.serverNum !== undefined && plan.serverNum !== '') {
    state.stateNum = plan.serverNum;
    markServerOnboardingCompleted();
  }
  if (['G1', 'G2', 'G3'].includes(plan.gen)) {
    state.heroGen = plan.gen;
    markServerOnboardingCompleted();
  }

  state.batchConfigured = true;
  autoSave();
  renderServerTacticalStrip();
  renderStep3All();
  closeModal('modal-plans');
  enterToolFromDiorama('troops');
  goToStep(4, true);
  showToast(t('toasts.planLoaded'), 'success');
}

function copySavedPlanSummary(planId) {
  const plan = savedPlans.find(p => p.id === planId);
  if (!plan) return;

  const opText = plan.troopMode === 'promote'
    ? t('copy.opPromote', { from: plan.promoteFromTier, to: plan.promoteToTier })
    : t('copy.opNew', { tier: plan.troopTier });

  const metaParts = [];
  if (plan.serverNum) metaParts.push(t('copy.stateMeta', { num: plan.serverNum }));
  if (plan.gen) metaParts.push(plan.gen);

  const ptsText = plan.results.pointsReady
    ? t('copy.ptsValue', { pts: fmtNum(plan.results.totalPoints) })
    : t('copy.ptsUnset');
  const summaryHead = metaParts.length > 0
    ? t('copy.summaryTitle', { meta: metaParts.join(' • ') })
    : t('copy.summaryTitleNoMeta');

  const lines = [
    `${getPlanDisplayTitle(plan)} — ${summaryHead}`,
    t('copy.lineOp', { op: opText, unit: getUnitLabelById(plan.troopClass) }),
    t('copy.lineEvent', { event: getEventLabelById(plan.troopEventPreset), mode: getCalcModeLabel(plan.calcMode) }),
    t('copy.lineCount', { troops: fmtNum(plan.results.troops), batches: plan.results.batchesRounded, size: fmtNum(plan.results.effectiveBatchSize) }),
    t('copy.lineTime', { dur: formatDurationAr(plan.results.totalSec), mins: fmtNum(plan.results.totalMins) }),
    t('copy.linePoints', { pts: ptsText }),
    t('copy.linePreStart', { dur: formatDurationAr(plan.results.effectiveBatchSec || 0) }),
    'TactikOps | https://tactikops.pages.dev'
  ];

  copyTextSafe(lines.join('\n'), t('toasts.planCopied'));
}

function deleteSavedPlan(planId) {
  savedPlans = savedPlans.filter(p => p.id !== planId);
  runtime.comparePlanIds = runtime.comparePlanIds.filter(id => id !== planId);
  persistSavedPlans();
  updateHeaderPlansBadge();
  renderPlansModal();
  renderResultsSavedPlansStrip();
  showToast(t('toasts.planDeleted'), 'info');
}

function clearAllSavedPlans() {
  savedPlans = [];
  runtime.comparePlanIds = [];
  persistSavedPlans();
  updateHeaderPlansBadge();
  renderPlansModal();
  renderResultsSavedPlansStrip();
  showToast(t('toasts.plansCleared'), 'info');
}

function submitSuggestion(event) {
  event.preventDefault();
  if (runtime.submittingSuggestion) return;

  const honeypot = String(document.getElementById('c-honey')?.value || '').trim();
  if (honeypot) {
    closeModal('modal-contact');
    return;
  }

  const sender = String(document.getElementById('c-sender')?.value || '').trim();
  const message = String(document.getElementById('c-message')?.value || '').trim();
  if (!message) {
    showToast(t('toasts.needMsg'), 'info');
    return;
  }

  runtime.submittingSuggestion = true;
  const form = document.getElementById('contact-form');
  const submitBtn = form ? form.querySelector('button[type="submit"]') : null;
  if (submitBtn) submitBtn.disabled = true;

  sendPrivatePayload({
    type: 'idea',
    choice: sender || 'Feature Suggestion',
    message,
    honeypot
  }).finally(() => {
    runtime.submittingSuggestion = false;
    if (submitBtn) submitBtn.disabled = false;
  });

  if (form) form.reset();
  closeModal('modal-contact');
  showToast(t('toasts.ideaSent'), 'success');
}

function copySuggestionText() {
  const sender = String(document.getElementById('c-sender')?.value || '').trim();
  const message = String(document.getElementById('c-message')?.value || '').trim();
  if (!message) {
    showToast(t('toasts.needCopyMsg'), 'info');
    return;
  }
  const header = sender ? t('copy.ideaFrom', { sender }) : t('copy.ideaAnon');
  copyTextSafe(`${header}\n${message}\n\nTactikOps | https://tactikops.pages.dev`, t('toasts.ideaCopied'));
}

function openModal(id) {
  const el = document.getElementById(id);
  if (!el) return;
  el.classList.remove('hidden');
  el.classList.add('flex');
}

function closeModal(id) {
  const el = document.getElementById(id);
  if (!el) return;
  el.classList.add('hidden');
  el.classList.remove('flex');
}

function showToast(msg, type = 'info') {
  const stack = document.getElementById('toast-stack');
  if (!stack) return;
  const tEl = document.createElement('div');
  tEl.className = `pointer-events-auto tac-modal ${type === 'success' ? 'border-[#34D399]/60' : 'border-accent'} px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#EAECEF]`;
  tEl.textContent = msg;
  stack.appendChild(tEl);
  setTimeout(() => tEl.remove(), 3200);
}

// ---------------------------------------------------------------------
// 12B. 3-CLICK SMART ONBOARDING (localStorage Only, Skip & Header Edit)
// ---------------------------------------------------------------------
function getSetupCurrencyContext() {
  const isEn = getLang() === 'en';
  if (isEn) {
    return { code: 'USD', symbol: '$', prefix: true, rateFromSar: 1 / 3.75, roundTo: 5 };
  }
  let topupCountryCode = 'SA';
  try {
    const st = window.TACTIKOPS_TOPUP && typeof window.TACTIKOPS_TOPUP.getState === 'function'
      ? window.TACTIKOPS_TOPUP.getState()
      : null;
    if (st && st.country) topupCountryCode = st.country;
  } catch {}
  const map = {
    SA: { code: 'SAR', symbol: 'ر.س', prefix: false, rateFromSar: 1, roundTo: 50 },
    AE: { code: 'AED', symbol: 'د.إ', prefix: false, rateFromSar: 3.6725 / 3.75, roundTo: 50 },
    KW: { code: 'KWD', symbol: 'د.ك', prefix: false, rateFromSar: 0.307 / 3.75, roundTo: 1 },
    US: { code: 'USD', symbol: '$', prefix: true, rateFromSar: 1 / 3.75, roundTo: 5 },
    EU: { code: 'EUR', symbol: '€', prefix: true, rateFromSar: 0.95 / 3.75, roundTo: 5 },
    EG: { code: 'EGP', symbol: 'ج.م', prefix: false, rateFromSar: 53.82 / 3.75, roundTo: 100 }
  };
  return map[topupCountryCode] || map.SA;
}

function formatSpendThreshold(sarAmount, ctx) {
  if (ctx.code === 'SAR') {
    return `${sarAmount.toLocaleString('en-US')} ${ctx.symbol}`;
  }
  const raw = sarAmount * ctx.rateFromSar;
  const rounded = Math.max(ctx.roundTo, Math.round(raw / ctx.roundTo) * ctx.roundTo);
  return ctx.prefix ? `${ctx.symbol}${rounded.toLocaleString('en-US')}` : `${rounded.toLocaleString('en-US')} ${ctx.symbol}`;
}

function getSpendTierOptions() {
  const ctx = getSetupCurrencyContext();
  const v1 = formatSpendThreshold(150, ctx);
  const v2 = formatSpendThreshold(500, ctx);
  const v3 = formatSpendThreshold(2000, ctx);
  return [
    { id: 'f2p', label: t('setup.spendF2p'), sub: t('setup.spendF2pDesc') },
    { id: 'under_150', label: t('setup.spendUnder150', { v1 }), sub: t('setup.spendLowNote') },
    { id: '150_500', label: t('setup.spend150To500', { v1, v2 }), sub: t('setup.spendLowNote') },
    { id: '500_2000', label: t('setup.spend500To2000', { v2, v3 }), sub: t('setup.spendHighNote') },
    { id: '2000_plus', label: t('setup.spend2000Plus', { v3 }), sub: t('setup.spendHighNote') }
  ];
}

function openSmartSetup(isEdit = false, initialTab = 'setup') {
  runtime.setupIsEdit = Boolean(isEdit);
  runtime.setupStep = 1;
  runtime.profileModalTab = initialTab === 'sync' ? 'sync' : 'setup';
  const tracked = getCurrentTrackedDuelDay();
  runtime.setupDraftSpend = profile.spendTier || '';
  runtime.setupDraftGen = state.heroGen || '';
  runtime.setupDraftCycleMode = state.serverStartDate && profile.cycleMode === 'start_date' ? 'start_date' : 'day';
  runtime.setupDraftDuelDay = tracked.configured ? tracked.day : null;
  runtime.setupDraftStartDate = state.serverStartDate || '';
  runtime.setupDraftRole = profile.role || 'player';

  renderSmartSetupModal();
  openModal('modal-smart-setup');
}

function setProfileModalTab(tab) {
  runtime.profileModalTab = tab === 'sync' ? 'sync' : 'setup';
  renderSmartSetupModal();
}

function setSyncPrivacyMode(mode) {
  runtime.syncPrivacyMode = mode === 'alliance' ? 'alliance' : 'personal';
  renderSmartSyncPanel();
}

// ---------------------------------------------------------------------
// 12B-2. CROSS-DEVICE SYNC ENGINE (PC <-> MOBILE • JSON / BASE64URL)
// Strict Privacy: Alliance-Safe Export strips all spend/card fields
// ---------------------------------------------------------------------
const SYNC_FORBIDDEN_RE = /spend|budget|salary|income|money|wallet|card/i;
const SYNC_PREFIX = 'TACTIKSYNC1.';

function deepStripPrivacyKeys(val) {
  if (Array.isArray(val)) return val.map(deepStripPrivacyKeys);
  if (!val || typeof val !== 'object') return val;
  const out = {};
  for (const k of Object.keys(val)) {
    if (SYNC_FORBIDDEN_RE.test(k)) continue;
    out[k] = deepStripPrivacyKeys(val[k]);
  }
  return out;
}

function buildDeviceSyncObject(mode = 'personal') {
  const allianceSafe = mode === 'alliance';
  const safeProfile = allianceSafe
    ? { completed: Boolean(profile.completed), role: profile.role, cycleMode: profile.cycleMode }
    : { ...profile };

  let warClean = null;
  try {
    if (window.TACTIKOPS_WAR && typeof window.TACTIKOPS_WAR.exportCleanState === 'function') {
      warClean = window.TACTIKOPS_WAR.exportCleanState();
    } else {
      const rawWar = localStorage.getItem('tactikops_warroom_v1');
      if (rawWar) warClean = deepStripPrivacyKeys(JSON.parse(rawWar));
    }
  } catch {}

  let topupObj = null;
  if (!allianceSafe) {
    try {
      const rawTopup = localStorage.getItem('tactikops_topup_v2');
      if (rawTopup) topupObj = JSON.parse(rawTopup);
    } catch {}
  }

  const payload = {
    v: 1,
    scope: allianceSafe ? 'alliance' : 'personal',
    exportedAt: new Date().toISOString(),
    lang: getLang(),
    profile: safeProfile,
    state: { ...state },
    savedPlans: savedPlans.slice(0, MAX_SAVED_PLANS),
    weeklyPlanPrefs: { ...weeklyPlanPrefs },
    warroom: warClean
  };
  if (!allianceSafe && topupObj) {
    payload.topup = topupObj;
  }

  return allianceSafe ? deepStripPrivacyKeys(payload) : payload;
}

function encodeSyncPayload(obj) {
  const jsonStr = JSON.stringify(obj);
  const bytes = new TextEncoder().encode(jsonStr);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i]);
  }
  const b64 = btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return `${SYNC_PREFIX}${b64}`;
}

function decodeSyncPayload(rawInput) {
  const str = String(rawInput || '').trim();
  if (!str) return null;
  if (str.startsWith('{')) {
    const parsed = JSON.parse(str);
    return (parsed && typeof parsed === 'object') ? parsed : null;
  }
  const body = str.startsWith(SYNC_PREFIX) ? str.slice(SYNC_PREFIX.length) : str;
  const padded = body.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((body.length + 3) % 4);
  const bin = atob(padded);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  const jsonStr = new TextDecoder().decode(bytes);
  const parsed = JSON.parse(jsonStr);
  return (parsed && typeof parsed === 'object') ? parsed : null;
}

function applyDeviceSyncObject(parsed) {
  if (!parsed || typeof parsed !== 'object') return false;
  const hasAny = Boolean(parsed.state || parsed.profile || parsed.savedPlans || parsed.warroom || parsed.topup || parsed.weeklyPlanPrefs);
  if (!hasAny) return false;

  if (parsed.profile && typeof parsed.profile === 'object') {
    const mergedProf = {
      ...profile,
      ...parsed.profile
    };
    if (parsed.scope === 'alliance') {
      mergedProf.spendTier = profile.spendTier || '';
    }
    try { localStorage.setItem(STORAGE_PROFILE, JSON.stringify(mergedProf)); } catch {}
    profile = loadProfile();
  }

  if (parsed.state && typeof parsed.state === 'object') {
    try { localStorage.setItem(STORAGE_STATE, JSON.stringify(parsed.state)); } catch {}
    state = loadPersistedState();
  }

  if (Array.isArray(parsed.savedPlans)) {
    try { localStorage.setItem(STORAGE_PLANS, JSON.stringify(parsed.savedPlans.slice(0, MAX_SAVED_PLANS))); } catch {}
    savedPlans = loadSavedPlans();
  }

  if (parsed.weeklyPlanPrefs && typeof parsed.weeklyPlanPrefs === 'object') {
    try { localStorage.setItem(STORAGE_WEEKLY_PLAN, JSON.stringify(parsed.weeklyPlanPrefs)); } catch {}
    weeklyPlanPrefs = loadWeeklyPlanPrefs();
  }

  if (parsed.scope !== 'alliance' && parsed.topup && typeof parsed.topup === 'object') {
    try { localStorage.setItem('tactikops_topup_v2', JSON.stringify(parsed.topup)); } catch {}
  }

  if (parsed.warroom && typeof parsed.warroom === 'object') {
    if (window.TACTIKOPS_WAR && typeof window.TACTIKOPS_WAR.importCleanState === 'function') {
      window.TACTIKOPS_WAR.importCleanState(parsed.warroom);
    } else {
      try { localStorage.setItem('tactikops_warroom_v1', JSON.stringify(deepStripPrivacyKeys(parsed.warroom))); } catch {}
    }
  }

  rerenderAllDynamicViews();
  return true;
}

function copyDeviceSyncCode() {
  const payload = buildDeviceSyncObject(runtime.syncPrivacyMode);
  const code = encodeSyncPayload(payload);
  copyTextSafe(code, t('sync.copiedToast'));
}

function downloadDeviceSyncJson() {
  const payload = buildDeviceSyncObject(runtime.syncPrivacyMode);
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = runtime.syncPrivacyMode === 'alliance'
    ? 'tactikops-alliance-safe-sync.json'
    : 'tactikops-device-sync.json';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  showToast(t('sync.downloadedToast'), 'success');
}

function importDeviceSyncCode() {
  const inp = document.getElementById('sync-import-input');
  const raw = String(inp?.value || '').trim();
  try {
    const parsed = decodeSyncPayload(raw);
    if (!parsed || !applyDeviceSyncObject(parsed)) {
      throw new Error('INVALID_SYNC');
    }
    if (inp) inp.value = '';
    renderSmartSyncPanel();
    showToast(t('sync.importedToast'), 'success');
  } catch {
    showToast(t('sync.invalidToast'), 'info');
  }
}

function triggerSyncJsonImport() {
  const inp = document.getElementById('sync-json-file-input');
  if (inp) inp.click();
}

async function onSyncJsonFileSelected(file) {
  if (!file) return;
  try {
    const text = await file.text();
    const parsed = decodeSyncPayload(text);
    if (!parsed || !applyDeviceSyncObject(parsed)) {
      throw new Error('INVALID_SYNC');
    }
    renderSmartSyncPanel();
    showToast(t('sync.importedToast'), 'success');
  } catch {
    showToast(t('sync.invalidToast'), 'info');
  } finally {
    const inp = document.getElementById('sync-json-file-input');
    if (inp) inp.value = '';
  }
}

function renderSmartSyncPanel() {
  const syncBody = document.getElementById('smart-sync-body');
  if (!syncBody) return;
  const isAlliance = runtime.syncPrivacyMode === 'alliance';
  const payload = buildDeviceSyncObject(runtime.syncPrivacyMode);
  const code = encodeSyncPayload(payload);

  syncBody.innerHTML = `
    <div class="space-y-1">
      <h3 class="text-sm font-extrabold text-[#EAECEF]">${escapeHtml(t('sync.title'))}</h3>
      <p class="text-xs text-muted">${escapeHtml(t('sync.sub'))}</p>
    </div>

    <div class="grid grid-cols-1 gap-2">
      <button type="button" id="btn-sync-mode-personal" onclick="setSyncPrivacyMode('personal')" class="setup-option-btn ${!isAlliance ? 'is-active' : ''}">
        <div class="min-w-0">
          <strong class="text-xs sm:text-sm font-extrabold text-[#EAECEF] block">${escapeHtml(t('sync.modePersonal'))}</strong>
          <span class="text-[11px] text-muted block mt-0.5">${escapeHtml(t('sync.modePersonalSub'))}</span>
        </div>
        <span class="mono-num text-xs font-bold text-accent-2 shrink-0">${!isAlliance ? '✓' : '—'}</span>
      </button>
      <button type="button" id="btn-sync-mode-alliance" onclick="setSyncPrivacyMode('alliance')" class="setup-option-btn ${isAlliance ? 'is-active' : ''}">
        <div class="min-w-0">
          <strong class="text-xs sm:text-sm font-extrabold text-[#EAECEF] block">${escapeHtml(t('sync.modeAlliance'))}</strong>
          <span class="text-[11px] text-muted block mt-0.5">${escapeHtml(t('sync.modeAllianceSub'))}</span>
        </div>
        <span class="mono-num text-xs font-bold text-[#34D399] shrink-0">${isAlliance ? '✓' : '—'}</span>
      </button>
    </div>

    <div id="sync-code-preview" class="sync-code-box ltr-num" dir="ltr">${escapeHtml(code)}</div>

    <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
      <button type="button" id="btn-sync-copy-code" onclick="copyDeviceSyncCode()" class="btn-molten py-2.5 px-4 text-xs sm:text-sm">${escapeHtml(t('sync.copyCodeBtn'))}</button>
      <button type="button" id="btn-sync-download-json" onclick="downloadDeviceSyncJson()" class="btn-plan-save py-2.5 px-4 text-xs sm:text-sm">${escapeHtml(t('sync.downloadJsonBtn'))}</button>
    </div>

    <div class="tac-section space-y-2">
      <label for="sync-import-input" class="text-xs font-bold text-[#B4BAC5] block">${escapeHtml(t('sync.importLabel'))}</label>
      <textarea id="sync-import-input" rows="3" dir="ltr" placeholder="${escapeHtml(t('sync.importPh'))}" class="tactik-input w-full px-3 py-2 mono-num text-xs resize-y"></textarea>
      <div class="flex flex-wrap items-center gap-2">
        <button type="button" id="btn-sync-apply-code" onclick="importDeviceSyncCode()" class="btn-molten flex-1 py-2 px-4 text-xs sm:text-sm">${escapeHtml(t('sync.applyCodeBtn'))}</button>
        <button type="button" id="btn-sync-import-file" onclick="triggerSyncJsonImport()" class="btn-ghost py-2 px-4 text-xs sm:text-sm font-bold">${escapeHtml(t('sync.importFileBtn'))}</button>
      </div>
    </div>

    <p class="text-[11px] text-muted">${escapeHtml(t('sync.privacyNote'))}</p>
  `;
}

window.TACTIKOPS_SYNC = {
  buildDeviceSyncObject,
  encodeSyncPayload,
  decodeSyncPayload,
  applyDeviceSyncObject
};
window.setProfileModalTab = setProfileModalTab;
window.setSyncPrivacyMode = setSyncPrivacyMode;
window.copyDeviceSyncCode = copyDeviceSyncCode;
window.downloadDeviceSyncJson = downloadDeviceSyncJson;
window.importDeviceSyncCode = importDeviceSyncCode;
window.triggerSyncJsonImport = triggerSyncJsonImport;
window.onSyncJsonFileSelected = onSyncJsonFileSelected;

function setSmartSetupStep(stepNum) {
  runtime.setupStep = Math.max(1, Math.min(3, stepNum));
  renderSmartSetupModal();
}

function selectSetupSpend(tierId) {
  runtime.setupDraftSpend = tierId;
  renderSmartSetupModal();
  setTimeout(() => {
    const modal = document.getElementById('modal-smart-setup');
    if (modal && !modal.classList.contains('hidden')) {
      setSmartSetupStep(2);
    }
  }, runtime.reducedMotion ? 0 : 120);
}

function selectSetupGen(genId) {
  if (!['G1', 'G2', 'G3'].includes(genId)) return;
  runtime.setupDraftGen = genId;
  renderSmartSetupModal();
}

function selectSetupCycleMode(mode) {
  runtime.setupDraftCycleMode = mode === 'start_date' ? 'start_date' : 'day';
  renderSmartSetupModal();
}

function selectSetupDuelDay(dayVal) {
  const d = Number(dayVal);
  if (!Number.isInteger(d) || d < 0 || d > 6) return;
  runtime.setupDraftDuelDay = d;
  runtime.setupDraftCycleMode = 'day';
  renderSmartSetupModal();
}

function onSetupStartDateChange(val) {
  runtime.setupDraftStartDate = /^\d{4}-\d{2}-\d{2}$/.test(String(val || '')) ? String(val) : '';
  if (runtime.setupDraftStartDate) {
    const ep = computeServerEpochFromStartDate(runtime.setupDraftStartDate);
    if (ep) runtime.setupDraftDuelDay = ep.duelDay;
  }
  renderSmartSetupModal();
}

function selectSetupRole(roleId) {
  runtime.setupDraftRole = roleId === 'leader' ? 'leader' : 'player';
  finishSmartSetup();
}

function finishSmartSetup() {
  profile.completed = true;
  profile.skipped = false;
  profile.spendTier = runtime.setupDraftSpend || profile.spendTier || '';
  profile.role = runtime.setupDraftRole === 'leader' ? 'leader' : 'player';
  profile.cycleMode = runtime.setupDraftCycleMode === 'start_date' && runtime.setupDraftStartDate ? 'start_date' : 'day';
  saveProfile();

  if (['G1', 'G2', 'G3'].includes(runtime.setupDraftGen)) {
    state.heroGen = runtime.setupDraftGen;
  }
  if (profile.cycleMode === 'start_date' && runtime.setupDraftStartDate) {
    state.serverStartDate = runtime.setupDraftStartDate;
    const ep = computeServerEpochFromStartDate(state.serverStartDate);
    if (ep) {
      state.duelDayAnchorValue = ep.duelDay;
      state.duelDayAnchorUtc = ep.todayUtcMs;
    }
  } else {
    state.serverStartDate = '';
    if (Number.isInteger(runtime.setupDraftDuelDay) && runtime.setupDraftDuelDay >= 0 && runtime.setupDraftDuelDay <= 6) {
      state.duelDayAnchorValue = runtime.setupDraftDuelDay;
      state.duelDayAnchorUtc = getUtcDayStartMs();
    }
  }
  markServerOnboardingCompleted();

  closeModal('modal-smart-setup');
  renderServerTacticalStrip();
  renderAllianceDuelReminder();
  if (runtime.currentStep === 3) renderStep3All();
  if (runtime.currentStep === 4) renderResultsScreen();
  if (window.TACTIKOPS_TOPUP && typeof window.TACTIKOPS_TOPUP.rerender === 'function') {
    window.TACTIKOPS_TOPUP.rerender();
  }
  showToast(t('setup.savedToast'), 'success');
}

function skipSmartSetup() {
  if (!profile.completed) {
    profile.completed = true;
    profile.skipped = true;
    saveProfile();
  }
  closeModal('modal-smart-setup');
  renderServerTacticalStrip();
}

function renderSmartSetupModal() {
  const prog = document.getElementById('smart-setup-progress');
  const counter = document.getElementById('smart-setup-step-counter');
  const body = document.getElementById('smart-setup-body');
  const syncBody = document.getElementById('smart-sync-body');
  const footer = document.getElementById('smart-setup-footer');
  const tabSetup = document.getElementById('profile-tab-setup');
  const tabSync = document.getElementById('profile-tab-sync');
  if (!body || !footer) return;

  const isSyncTab = runtime.profileModalTab === 'sync';
  if (tabSetup) {
    tabSetup.classList.toggle('is-active', !isSyncTab);
    tabSetup.setAttribute('aria-selected', String(!isSyncTab));
  }
  if (tabSync) {
    tabSync.classList.toggle('is-active', isSyncTab);
    tabSync.setAttribute('aria-selected', String(isSyncTab));
  }
  body.classList.toggle('hidden', isSyncTab);
  if (syncBody) syncBody.classList.toggle('hidden', !isSyncTab);
  footer.classList.toggle('hidden', isSyncTab);
  if (counter) counter.classList.toggle('hidden', isSyncTab);

  if (isSyncTab) {
    if (prog) prog.style.width = '100%';
    renderSmartSyncPanel();
    return;
  }

  const step = runtime.setupStep;
  if (prog) prog.style.width = `${Math.round((step / 3) * 100)}%`;
  if (counter) counter.innerHTML = `<strong>0${step}</strong> / 03`;

  if (step === 1) {
    const opts = getSpendTierOptions();
    body.innerHTML = `
      <div class="space-y-1">
        <h3 class="text-sm font-extrabold text-[#EAECEF]">${escapeHtml(t('setup.step1Title'))}</h3>
        <p class="text-xs text-muted">${escapeHtml(t('setup.step1Sub'))}</p>
      </div>
      <div class="space-y-2">
        ${opts.map(o => `
          <button type="button" data-setup-spend="${o.id}" onclick="selectSetupSpend('${o.id}')" class="setup-option-btn ${runtime.setupDraftSpend === o.id ? 'is-active' : ''}">
            <div class="min-w-0">
              <strong class="text-sm font-extrabold text-[#EAECEF] block leading-tight">${escapeHtml(o.label)}</strong>
              <span class="text-[11.5px] text-muted block mt-0.5">${escapeHtml(o.sub)}</span>
            </div>
            <span class="mono-num text-xs font-bold text-accent-2 shrink-0">${runtime.setupDraftSpend === o.id ? '✓' : '—'}</span>
          </button>
        `).join('')}
      </div>
    `;
    footer.innerHTML = `
      <button type="button" id="btn-setup-skip" onclick="skipSmartSetup()" class="btn-ghost py-2 px-4 text-xs sm:text-sm font-bold">${escapeHtml(t('setup.skipBtn'))}</button>
      <button type="button" onclick="setSmartSetupStep(2)" class="btn-molten py-2 px-5 text-xs sm:text-sm">${escapeHtml(t('setup.nextBtn'))}</button>
    `;
  } else if (step === 2) {
    const isStartDate = runtime.setupDraftCycleMode === 'start_date';
    const ep = isStartDate && runtime.setupDraftStartDate ? computeServerEpochFromStartDate(runtime.setupDraftStartDate) : null;
    body.innerHTML = `
      <div class="space-y-1">
        <h3 class="text-sm font-extrabold text-[#EAECEF]">${escapeHtml(t('setup.step2Title'))}</h3>
        <p class="text-xs text-muted">${escapeHtml(t('setup.step2Sub'))}</p>
      </div>

      <div class="space-y-1.5">
        <span class="text-xs font-bold text-[#B4BAC5] block">${escapeHtml(t('modals.obGenLabel'))}</span>
        <div class="grid grid-cols-3 gap-2">
          ${HERO_GENERATIONS.map(g => `
            <button type="button" data-setup-gen="${g.gen}" onclick="selectSetupGen('${g.gen}')" class="gen-pick-btn mono-num ${runtime.setupDraftGen === g.gen ? 'is-active' : ''}">
              <span class="block">${g.gen}</span>
              ${g.eraTag ? `<span class="gen-era-sub">${escapeHtml(L(g.eraTag))}</span>` : ''}
            </button>
          `).join('')}
        </div>
      </div>

      <div class="space-y-2.5 pt-2 border-t border-white/[0.07]">
        <div class="grid grid-cols-2 gap-1.5">
          <button type="button" onclick="selectSetupCycleMode('day')" class="mode-tab-btn text-xs py-2 ${!isStartDate ? 'is-active' : ''}">${escapeHtml(t('setup.modeDuelDay'))}</button>
          <button type="button" onclick="selectSetupCycleMode('start_date')" class="mode-tab-btn text-xs py-2 ${isStartDate ? 'is-active' : ''}">${escapeHtml(t('setup.modeStartDate'))}</button>
        </div>

        ${!isStartDate ? `
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
            ${DUEL_DAY_OPTIONS.map(opt => {
              const isSelected = runtime.setupDraftDuelDay === opt.day;
              const spanClass = opt.day === 0 ? 'col-span-2 sm:col-span-2' : '';
              return `
                <button type="button" data-setup-day="${opt.day}" onclick="selectSetupDuelDay(${opt.day})" class="day-pick-btn ${spanClass} ${isSelected ? 'is-active' : ''}">
                  <span class="block">${escapeHtml(L(opt.short))}</span>
                  <span class="day-sub">${escapeHtml(L(opt.name))}</span>
                </button>
              `;
            }).join('')}
          </div>
        ` : `
          <div class="p-3 rounded bg-[#080A0D] border border-white/[0.08] space-y-2">
            <label for="setup-start-date" class="text-xs font-bold text-[#B4BAC5] block">${escapeHtml(t('setup.startDateLabel'))}</label>
            <input id="setup-start-date" type="date" dir="ltr" value="${escapeHtml(runtime.setupDraftStartDate)}" onchange="onSetupStartDateChange(this.value)" class="tactik-input w-full px-3 py-2 mono-num text-sm text-center" />
            <p class="text-[11px] text-muted">${escapeHtml(t('setup.startDateHint'))}</p>
            ${ep ? `<p class="mono-num text-xs font-bold text-accent-2">${escapeHtml(t('decision.serverAgeTag', { days: ep.serverAgeDays }))} • ${escapeHtml(getDuelDayShortLabel(ep.duelDay, runtime.setupDraftGen))}</p>` : ''}
          </div>
        `}
      </div>
    `;
    footer.innerHTML = `
      <button type="button" onclick="setSmartSetupStep(1)" class="btn-ghost py-2 px-4 text-xs sm:text-sm font-bold">${escapeHtml(t('setup.backBtn'))}</button>
      <button type="button" id="btn-setup-step2-next" onclick="setSmartSetupStep(3)" class="btn-molten py-2 px-5 text-xs sm:text-sm">${escapeHtml(t('setup.nextBtn'))}</button>
    `;
  } else {
    body.innerHTML = `
      <div class="space-y-1">
        <h3 class="text-sm font-extrabold text-[#EAECEF]">${escapeHtml(t('setup.step3Title'))}</h3>
        <p class="text-xs text-muted">${escapeHtml(t('setup.step3Sub'))}</p>
      </div>
      <div class="space-y-2.5">
        <button type="button" data-setup-role="player" onclick="selectSetupRole('player')" class="setup-option-btn ${runtime.setupDraftRole === 'player' ? 'is-active' : ''}">
          <div class="min-w-0">
            <strong class="text-sm font-extrabold text-[#EAECEF] block">${escapeHtml(t('setup.rolePlayer'))}</strong>
            <span class="text-xs text-muted block mt-0.5">${escapeHtml(t('setup.rolePlayerDesc'))}</span>
          </div>
          <span class="mono-num text-xs font-bold text-accent-2 shrink-0">01</span>
        </button>
        <button type="button" data-setup-role="leader" onclick="selectSetupRole('leader')" class="setup-option-btn ${runtime.setupDraftRole === 'leader' ? 'is-active' : ''}">
          <div class="min-w-0">
            <strong class="text-sm font-extrabold text-[#EAECEF] block">${escapeHtml(t('setup.roleLeader'))}</strong>
            <span class="text-xs text-muted block mt-0.5">${escapeHtml(t('setup.roleLeaderDesc'))}</span>
          </div>
          <span class="mono-num text-xs font-bold text-accent-2 shrink-0">R4/R5</span>
        </button>
      </div>
    `;
    footer.innerHTML = `
      <button type="button" onclick="setSmartSetupStep(2)" class="btn-ghost py-2 px-4 text-xs sm:text-sm font-bold">${escapeHtml(t('setup.backBtn'))}</button>
      <button type="button" id="btn-setup-finish" onclick="finishSmartSetup()" class="btn-molten py-2 px-5 text-xs sm:text-sm">${escapeHtml(t('setup.finishBtn'))}</button>
    `;
  }
}

// ---------------------------------------------------------------------
// 12C. RECURRING ALLIANCE DUEL CALENDAR EXPORT (.ics + OPTIONAL TRAP)
// ---------------------------------------------------------------------
function populateIcsWeekdaySelect() {
  const sel = document.getElementById('ics-trap-day');
  if (!sel) return;
  const days = t('ics.weekdays');
  if (!Array.isArray(days)) return;
  sel.innerHTML = days.map((name, idx) => `<option value="${idx}" ${weeklyPlanPrefs.icsTrapDay === idx ? 'selected' : ''}>${escapeHtml(name)}</option>`).join('');
}

function openIcsModal() {
  populateIcsWeekdaySelect();
  const chk = document.getElementById('ics-trap-enabled');
  const fields = document.getElementById('ics-trap-fields');
  const timeEl = document.getElementById('ics-trap-time');
  const nameEl = document.getElementById('ics-trap-name');

  if (chk) chk.checked = Boolean(weeklyPlanPrefs.icsTrapEnabled);
  if (fields) fields.classList.toggle('hidden', !weeklyPlanPrefs.icsTrapEnabled);
  if (timeEl) timeEl.value = weeklyPlanPrefs.icsTrapTime || '20:00';
  if (nameEl) nameEl.value = weeklyPlanPrefs.icsTrapName || '';
  openModal('modal-ics-export');
}

function onIcsTrapToggle(checked) {
  weeklyPlanPrefs.icsTrapEnabled = Boolean(checked);
  saveWeeklyPlanPrefs();
  const fields = document.getElementById('ics-trap-fields');
  if (fields) fields.classList.toggle('hidden', !weeklyPlanPrefs.icsTrapEnabled);
}

function fmtIcsUtcStamp(dateObj) {
  const y = dateObj.getUTCFullYear();
  const m = String(dateObj.getUTCMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getUTCDate()).padStart(2, '0');
  const hh = String(dateObj.getUTCHours()).padStart(2, '0');
  const mm = String(dateObj.getUTCMinutes()).padStart(2, '0');
  const ss = String(dateObj.getUTCSeconds()).padStart(2, '0');
  return `${y}${m}${d}T${hh}${mm}${ss}Z`;
}

function escapeIcsText(str) {
  return String(str ?? '')
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

function buildDuelCalendarIcs() {
  const prof = getCurrentServerProfile();
  const tracked = getCurrentTrackedDuelDay();
  const stages = getFilteredAllianceDuelStages(prof);
  const now = new Date();
  const dtStamp = fmtIcsUtcStamp(now);
  const todayUtcMs = getUtcDayStartMs(now);

  // Determine UTC start timestamp for Day 1 of the current 7-day cycle
  let currentDayNum = tracked.configured ? tracked.day : 1;
  if (currentDayNum === 0) currentDayNum = 7; // Day 0 = 7th day of cycle
  const day1UtcMs = todayUtcMs - ((currentDayNum - 1) * 86400000);

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//TactikOps//Last Beacon Survival Alliance Duel//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${escapeIcsText(getLang() === 'en' ? 'TactikOps Alliance Duel' : 'TactikOps — مبارزة التحالف')}`
  ];

  stages.forEach(st => {
    const startMs = day1UtcMs + ((st.day - 1) * 86400000);
    const startDt = new Date(startMs);
    const endDt = new Date(startMs + 30 * 60000);
    const dec = getDuelDecisionForDay(st.day);
    const summary = `TactikOps: ${st.title} — ${dec.short}`;
    const desc = `${dec.detail}\n${st.tasks}\nhttps://tactikops.pages.dev`;

    lines.push(
      'BEGIN:VEVENT',
      `UID:tactikops-duel-day${st.day}@tactikops.pages.dev`,
      `DTSTAMP:${dtStamp}`,
      `DTSTART:${fmtIcsUtcStamp(startDt)}`,
      `DTEND:${fmtIcsUtcStamp(endDt)}`,
      'RRULE:FREQ=WEEKLY',
      `SUMMARY:${escapeIcsText(summary)}`,
      `DESCRIPTION:${escapeIcsText(desc)}`,
      'BEGIN:VALARM',
      'TRIGGER:-PT15M',
      'ACTION:DISPLAY',
      `DESCRIPTION:${escapeIcsText(summary)}`,
      'END:VALARM',
      'END:VEVENT'
    );
  });

  // Optional Weekly Trap Event
  const trapEnabled = Boolean(document.getElementById('ics-trap-enabled')?.checked);
  if (trapEnabled) {
    const targetDow = Math.max(0, Math.min(6, parseInt(document.getElementById('ics-trap-day')?.value ?? '3', 10) || 0));
    const timeStr = String(document.getElementById('ics-trap-time')?.value || '20:00');
    const customTrapName = String(document.getElementById('ics-trap-name')?.value || '').trim();
    const trapTitle = customTrapName || t('ics.trapNamePh');

    weeklyPlanPrefs.icsTrapEnabled = true;
    weeklyPlanPrefs.icsTrapDay = targetDow;
    weeklyPlanPrefs.icsTrapTime = /^\d{2}:\d{2}$/.test(timeStr) ? timeStr : '20:00';
    weeklyPlanPrefs.icsTrapName = customTrapName;
    saveWeeklyPlanPrefs();

    const [th, tm] = weeklyPlanPrefs.icsTrapTime.split(':').map(Number);
    const trapLocal = new Date(now.getFullYear(), now.getMonth(), now.getDate(), th || 20, tm || 0, 0, 0);
    const deltaDays = (targetDow - trapLocal.getDay() + 7) % 7;
    trapLocal.setDate(trapLocal.getDate() + deltaDays);
    const trapEnd = new Date(trapLocal.getTime() + 30 * 60000);

    lines.push(
      'BEGIN:VEVENT',
      'UID:tactikops-weekly-trap@tactikops.pages.dev',
      `DTSTAMP:${dtStamp}`,
      `DTSTART:${fmtIcsUtcStamp(trapLocal)}`,
      `DTEND:${fmtIcsUtcStamp(trapEnd)}`,
      'RRULE:FREQ=WEEKLY',
      `SUMMARY:${escapeIcsText(`TactikOps: ${trapTitle}`)}`,
      `DESCRIPTION:${escapeIcsText(`${trapTitle} — https://tactikops.pages.dev`)}`,
      'BEGIN:VALARM',
      'TRIGGER:-PT15M',
      'ACTION:DISPLAY',
      `DESCRIPTION:${escapeIcsText(trapTitle)}`,
      'END:VALARM',
      'END:VEVENT'
    );
  }

  lines.push('END:VCALENDAR', '');
  return lines.join('\r\n');
}

function downloadDuelCalendarIcs() {
  const icsContent = buildDuelCalendarIcs();
  const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'tactikops-alliance-duel.ics';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  closeModal('modal-ics-export');
  showToast(t('ics.downloadedToast'), 'success');
}

// ---------------------------------------------------------------------
// 12D. ALLIANCE WEEKLY PLAN PNG GENERATOR & 1-CLICK BROADCAST COPY
// ---------------------------------------------------------------------
function openWeeklyPlanModal() {
  const nameEl = document.getElementById('wp-alliance-name');
  const trapEl = document.getElementById('wp-trap-text');
  const noteEl = document.getElementById('wp-leader-note');

  if (nameEl) nameEl.value = weeklyPlanPrefs.allianceName || '';
  if (trapEl) trapEl.value = weeklyPlanPrefs.trapText || '';
  if (noteEl) noteEl.value = weeklyPlanPrefs.leaderNote || '';

  openModal('modal-alliance-plan');
  renderWeeklyPlanCanvas();
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      const m = document.getElementById('modal-alliance-plan');
      if (m && !m.classList.contains('hidden')) renderWeeklyPlanCanvas();
    }).catch(() => {});
  }
}

function onWeeklyPlanInput() {
  weeklyPlanPrefs.allianceName = String(document.getElementById('wp-alliance-name')?.value || '').trim().slice(0, 36);
  weeklyPlanPrefs.trapText = String(document.getElementById('wp-trap-text')?.value || '').trim().slice(0, 44);
  weeklyPlanPrefs.leaderNote = String(document.getElementById('wp-leader-note')?.value || '').trim().slice(0, 72);
  saveWeeklyPlanPrefs();
  renderWeeklyPlanCanvas();
}

function truncateCanvasText(ctx, text, maxWidth) {
  const str = String(text || '');
  if (ctx.measureText(str).width <= maxWidth) return str;
  let cut = str;
  while (cut.length > 3 && ctx.measureText(`${cut}...`).width > maxWidth) {
    cut = cut.slice(0, -1);
  }
  return `${cut}...`;
}

function renderWeeklyPlanCanvas() {
  const canvas = document.getElementById('weekly-plan-canvas');
  if (!canvas || typeof canvas.getContext !== 'function') return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const isAr = getLang() === 'ar';
  const prof = getCurrentServerProfile();
  const tracked = getCurrentTrackedDuelDay();
  const stages = getFilteredAllianceDuelStages(prof);

  const W = 1200;
  const H = 1360;
  canvas.width = W;
  canvas.height = H;

  // 1. Matte Charcoal Base + Subtle Hardware Coordinate Grid (Anti-AI Slop)
  ctx.fillStyle = '#050608';
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = 'rgba(255,255,255,0.032)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= W; x += 60) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
  }
  for (let y = 0; y <= H; y += 60) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
  }

  // Outer Frame
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 2;
  ctx.strokeRect(36, 36, W - 72, H - 72);

  // Top 1% Amber Architectural Bar
  ctx.fillStyle = '#FF6B1A';
  ctx.fillRect(36, 36, W - 72, 6);

  // Header Panel
  ctx.fillStyle = '#0B0D10';
  ctx.fillRect(56, 62, W - 112, 160);
  ctx.strokeStyle = 'rgba(255,255,255,0.09)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(56, 62, W - 112, 160);

  // Sharp 45-degree Chamfer Corner Accent
  ctx.fillStyle = '#FF6B1A';
  ctx.beginPath();
  if (isAr) {
    ctx.moveTo(56, 62); ctx.lineTo(94, 62); ctx.lineTo(56, 100);
  } else {
    ctx.moveTo(W - 56, 62); ctx.lineTo(W - 94, 62); ctx.lineTo(W - 56, 100);
  }
  ctx.closePath();
  ctx.fill();

  ctx.direction = isAr ? 'rtl' : 'ltr';
  ctx.textAlign = isAr ? 'right' : 'left';
  const padX = isAr ? W - 92 : 92;
  const oppX = isAr ? 92 : W - 92;

  const allianceTitle = weeklyPlanPrefs.allianceName || (isAr ? 'خطة الأسبوع للتحالف' : 'ALLIANCE WEEKLY PLAN');
  const metaBits = [];
  if (prof.hasDistrict) metaBits.push(isAr ? `مقاطعة #${prof.districtNum}` : `District #${prof.districtNum}`);
  if (prof.hasGen) metaBits.push(prof.stageTitle);
  else metaBits.push(isAr ? 'منارة النجاة' : 'Last Beacon Survival');

  ctx.fillStyle = '#FFB067';
  ctx.font = '700 22px "Cairo", "IBM Plex Sans Arabic", sans-serif';
  ctx.fillText(t('weeklyPlan.canvasHeaderSub'), padX, 108);

  ctx.fillStyle = '#EAECEF';
  ctx.font = '800 44px "Cairo", "IBM Plex Sans Arabic", sans-serif';
  ctx.fillText(truncateCanvasText(ctx, allianceTitle, 760), padX, 162);

  ctx.fillStyle = '#8A919E';
  ctx.font = '600 22px "IBM Plex Sans Arabic", "JetBrains Mono", sans-serif';
  ctx.fillText(truncateCanvasText(ctx, metaBits.join('  •  '), 900), padX, 200);

  // Rule Banner Strip
  ctx.fillStyle = '#12151A';
  ctx.fillRect(56, 238, W - 112, 54);
  ctx.strokeStyle = 'rgba(255,107,26,0.45)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(56, 238, W - 112, 54);

  ctx.fillStyle = '#FFB067';
  ctx.textAlign = 'center';
  ctx.font = '700 21px "IBM Plex Sans Arabic", "Cairo", sans-serif';
  ctx.fillText(truncateCanvasText(ctx, t('weeklyPlan.canvasRuleLine'), W - 140), W / 2, 273);

  // 6 Duel Day Rows
  let y = 314;
  const rowH = 128;
  const gap = 14;

  stages.forEach(st => {
    const isToday = tracked.configured && !tracked.isRestDay && tracked.day === st.day;
    const dec = getDuelDecisionForDay(st.day);

    ctx.fillStyle = isToday ? '#161412' : '#0B0D10';
    ctx.fillRect(56, y, W - 112, rowH);
    ctx.strokeStyle = isToday ? '#FF6B1A' : 'rgba(255,255,255,0.08)';
    ctx.lineWidth = isToday ? 2 : 1.5;
    ctx.strokeRect(56, y, W - 112, rowH);

    // Side Accent Strip by Action Tone
    const toneColor = dec.tone === 'train' ? '#34D399' : (dec.tone === 'spend' ? '#FF6B1A' : '#F59E0B');
    ctx.fillStyle = toneColor;
    if (isAr) {
      ctx.fillRect(W - 62, y, 6, rowH);
    } else {
      ctx.fillRect(56, y, 6, rowH);
    }

    // Day Index Box (01..06)
    const boxX = isAr ? W - 152 : 76;
    ctx.fillStyle = '#12151A';
    ctx.fillRect(boxX, y + 24, 72, 80);
    ctx.strokeStyle = isToday ? '#FF6B1A' : 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(boxX, y + 24, 72, 80);

    ctx.save();
    ctx.direction = 'ltr';
    ctx.textAlign = 'center';
    ctx.fillStyle = isToday ? '#FF6B1A' : '#EAECEF';
    ctx.font = '700 28px "JetBrains Mono", monospace';
    ctx.fillText(`0${st.day}`, boxX + 36, y + 73);
    ctx.restore();

    // Stage Title & Tasks
    ctx.direction = isAr ? 'rtl' : 'ltr';
    ctx.textAlign = isAr ? 'right' : 'left';
    const textX = isAr ? W - 172 : 172;

    ctx.fillStyle = isToday ? '#FFB067' : '#EAECEF';
    ctx.font = '800 26px "Cairo", "IBM Plex Sans Arabic", sans-serif';
    ctx.fillText(truncateCanvasText(ctx, st.title, 600), textX, y + 52);

    ctx.fillStyle = '#B4BAC5';
    ctx.font = '500 20px "IBM Plex Sans Arabic", sans-serif';
    ctx.fillText(truncateCanvasText(ctx, st.tasks, 620), textX, y + 92);

    // Action Pill on Opposite End
    const pillW = 290;
    const pillH = 44;
    const pillX = isAr ? 76 : W - 76 - pillW;
    const pillY = y + 42;
    ctx.fillStyle = '#12151A';
    ctx.fillRect(pillX, pillY, pillW, pillH);
    ctx.strokeStyle = toneColor;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(pillX, pillY, pillW, pillH);

    ctx.textAlign = 'center';
    ctx.fillStyle = toneColor;
    ctx.font = '700 18px "IBM Plex Sans Arabic", "Cairo", sans-serif';
    ctx.fillText(truncateCanvasText(ctx, dec.short, pillW - 18), pillX + pillW / 2, pillY + 29);

    y += rowH + gap;
  });

  // Optional Trap & Commander Note Footer Box
  const footerBoxY = y + 6;
  ctx.fillStyle = '#0B0D10';
  ctx.fillRect(56, footerBoxY, W - 112, 112);
  ctx.strokeStyle = 'rgba(255,255,255,0.09)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(56, footerBoxY, W - 112, 112);

  ctx.direction = isAr ? 'rtl' : 'ltr';
  ctx.textAlign = isAr ? 'right' : 'left';
  const trapVal = weeklyPlanPrefs.trapText || (isAr ? 'حسب إعلان التحالف اليومي' : 'Per alliance chat schedule');
  const noteVal = weeklyPlanPrefs.leaderNote || (isAr ? 'التزم بتوقيت الريسيت وتجنب الياقوت في التسريعات' : 'Sync with 00:00 UTC reset — zero Rubies on training speedups');

  ctx.fillStyle = '#FFB067';
  ctx.font = '700 20px "IBM Plex Sans Arabic", "Cairo", sans-serif';
  ctx.fillText(truncateCanvasText(ctx, `${t('weeklyPlan.canvasTrapPrefix')}  ${trapVal}`, W - 160), padX, footerBoxY + 44);

  ctx.fillStyle = '#EAECEF';
  ctx.font = '600 20px "IBM Plex Sans Arabic", "Cairo", sans-serif';
  ctx.fillText(truncateCanvasText(ctx, `${t('weeklyPlan.canvasNotePrefix')}  ${noteVal}`, W - 160), padX, footerBoxY + 86);

  // Small Subtle Site Signature (MASTER_PLAN Branded Export Watermark)
  ctx.save();
  ctx.direction = 'ltr';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#8A919E';
  ctx.font = '700 18px "JetBrains Mono", monospace';
  ctx.fillText('TACTIKOPS  •  tactikops.pages.dev', 60, H - 52);

  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(255,176,103,0.75)';
  ctx.font = '600 16px "JetBrains Mono", monospace';
  ctx.fillText('ZERO-GUESS UTC • ANTI-SLOP HUD', W - 60, H - 52);
  ctx.restore();
}

async function downloadWeeklyPlanPng() {
  try {
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready;
    }
  } catch {}
  renderWeeklyPlanCanvas();
  const canvas = document.getElementById('weekly-plan-canvas');
  if (!canvas) return;
  const dataUrl = canvas.toDataURL('image/png');
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = 'tactikops-alliance-weekly-plan.png';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  showToast(t('weeklyPlan.pngDownloadedToast'), 'success');
}

function buildWeeklyPlanBroadcastText() {
  const isAr = getLang() === 'ar';
  const prof = getCurrentServerProfile();
  const stages = getFilteredAllianceDuelStages(prof);
  const title = weeklyPlanPrefs.allianceName || (isAr ? 'خطة الأسبوع للتحالف — مبارزة التحالف (VS)' : 'Alliance Weekly Plan — Alliance Duel (VS)');
  const meta = [];
  if (prof.hasDistrict) meta.push(isAr ? `مقاطعة #${prof.districtNum}` : `District #${prof.districtNum}`);
  if (prof.hasGen) meta.push(prof.stageTitle);

  const lines = [
    meta.length ? `${title} (${meta.join(' • ')})` : title,
    '----------------------------------------'
  ];

  stages.forEach(st => {
    const dec = getDuelDecisionForDay(st.day);
    lines.push(`${st.title}: ${st.tasks}  [${dec.short}]`);
  });

  lines.push('----------------------------------------');
  if (weeklyPlanPrefs.trapText) {
    lines.push(`${t('weeklyPlan.canvasTrapPrefix')} ${weeklyPlanPrefs.trapText}`);
  }
  if (weeklyPlanPrefs.leaderNote) {
    lines.push(`${t('weeklyPlan.canvasNotePrefix')} ${weeklyPlanPrefs.leaderNote}`);
  }
  lines.push(t('weeklyPlan.canvasRuleLine'));
  lines.push('TactikOps | https://tactikops.pages.dev');
  return lines.join('\n');
}

function copyWeeklyPlanBroadcast() {
  copyTextSafe(buildWeeklyPlanBroadcastText(), t('weeklyPlan.broadcastCopiedToast'));
}

function hasOpenAppModal() {
  const ids = [
    'modal-onboarding', 'modal-smart-setup', 'modal-decision-drawer',
    'modal-war-lock', 'modal-plans', 'modal-about', 'modal-privacy',
    'modal-contact', 'modal-ics-export', 'modal-alliance-plan'
  ];
  return ids.some(id => {
    const el = document.getElementById(id);
    return Boolean(el && !el.classList.contains('hidden'));
  });
}

window.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    const ob = document.getElementById('modal-onboarding');
    if (ob && !ob.classList.contains('hidden')) skipServerOnboarding();
    const ss = document.getElementById('modal-smart-setup');
    if (ss && !ss.classList.contains('hidden')) skipSmartSetup();
    if (window.TACTIKOPS_WAR && typeof window.TACTIKOPS_WAR.closeWarModal === 'function') {
      window.TACTIKOPS_WAR.closeWarModal();
    }
    ['modal-decision-drawer', 'modal-war-lock', 'modal-plans', 'modal-about', 'modal-privacy', 'modal-contact', 'modal-ics-export', 'modal-alliance-plan'].forEach(closeModal);
    return;
  }

  // PC Quick Tool Switch Shortcuts (1-4), safely ignored inside inputs or open modals
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const tag = String(e.target?.tagName || '').toUpperCase();
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.target?.isContentEditable) return;
  if (hasOpenAppModal()) return;

  if (e.key === '1') {
    enterToolFromDiorama('troops');
  } else if (e.key === '2') {
    enterToolFromDiorama('topup');
  } else if (e.key === '3') {
    const proOk = Boolean(window.TACTIKOPS_PRO && typeof window.TACTIKOPS_PRO.isQaUnlocked === 'function' && window.TACTIKOPS_PRO.isQaUnlocked());
    if (proOk) enterToolFromDiorama('pro');
  } else if (e.key === '4') {
    const warOk = Boolean(window.TACTIKOPS_WAR && typeof window.TACTIKOPS_WAR.isQaUnlocked === 'function' && window.TACTIKOPS_WAR.isQaUnlocked());
    if (warOk) enterToolFromDiorama('war');
  }
});

// PC Clipboard Image Paste (Ctrl+V) inside Pro Vision Scanner
window.addEventListener('paste', e => {
  if (window.TACTIKOPS_PRO && typeof window.TACTIKOPS_PRO.handlePaste === 'function') {
    window.TACTIKOPS_PRO.handlePaste(e);
  }
});

// ---------------------------------------------------------------------
// 13. INITIALIZATION (Spatial Command Table Lobby + Isolated Lab Deep-Links)
// ---------------------------------------------------------------------
window.addEventListener('DOMContentLoaded', () => {
  if (window.TACTIKOPS_MOTION && typeof window.TACTIKOPS_MOTION.init === 'function') {
    window.TACTIKOPS_MOTION.init();
  }
  applyDocumentLanguage();
  initHeroMediaSlot();
  startUtcResetTimer();
  updateHeaderPlansBadge();
  renderServerTacticalStrip();
  renderUpcomingTools();
  renderAllianceDuelReminder();
  goToStep(1);
  syncTopupLockUi();
  syncProLockUi();
  syncWarLockUi();

  if (window.TACTIKOPS_TOPUP && typeof window.TACTIKOPS_TOPUP.render === 'function') {
    window.TACTIKOPS_TOPUP.render();
  }
  if (window.TACTIKOPS_PRO && typeof window.TACTIKOPS_PRO.render === 'function') {
    window.TACTIKOPS_PRO.render();
  }
  if (window.TACTIKOPS_WAR && typeof window.TACTIKOPS_WAR.render === 'function') {
    window.TACTIKOPS_WAR.render();
  }

  initSpatialParallaxAndCanvas();

  const autoOpenWar = Boolean(window.TACTIKOPS_WAR && typeof window.TACTIKOPS_WAR.hasQaUrlParam === 'function' && window.TACTIKOPS_WAR.hasQaUrlParam());
  const autoOpenPro = Boolean(window.TACTIKOPS_PRO && typeof window.TACTIKOPS_PRO.hasQaUrlParam === 'function' && window.TACTIKOPS_PRO.hasQaUrlParam());
  const autoOpenQa = Boolean(window.TACTIKOPS_TOPUP && typeof window.TACTIKOPS_TOPUP.hasQaUrlParam === 'function' && window.TACTIKOPS_TOPUP.hasQaUrlParam());
  if (autoOpenWar) {
    enterToolFromDiorama('war');
  } else if (autoOpenPro) {
    enterToolFromDiorama('pro');
  } else if (autoOpenQa || window.location.hash === '#topup') {
    enterToolFromDiorama('topup');
  } else {
    returnToSpatialLobby();
  }
});
