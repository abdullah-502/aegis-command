/* =====================================================================
   TactikOps — Last Beacon Survival Smart Troop Calculator (js/app.js)
   Bilingual AR / EN (RTL / LTR) • 100% Silent (Zero Web Audio)
   Verified Troop Math • Saved Camp Shortcut • Auto Promote vs Fresh
   Hardened Secret Private Voting (10s AbortController + keepalive)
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
  VERIFIED_SEASONAL_POINTS,
  TIER_BASE_TIME_WEIGHT,
  TROOP_TIERS,
  TROOP_CLASSES,
  CALC_MODES,
  TROOP_EVENT_PRESETS,
  UPCOMING_TOOLS,
  resolveServerProfile,
  getAutoAllianceDuelDay,
  getFilteredAllianceDuelStages
} = window.TACTIKOPS_DATA;

function L(val) {
  if (val === null || val === undefined) return '';
  if (typeof val === 'string') return val;
  const lang = getLang();
  return val[lang] !== undefined ? val[lang] : (val.ar ?? val.en ?? '');
}

// ---------------------------------------------------------------------
// 1. PERSISTED STATE (localStorage — strictly local on user's device)
// ---------------------------------------------------------------------
const STORAGE_STATE = 'tactikops_v1_state';
const STORAGE_VOTES = 'tactikops_private_votes_v1';
const STORAGE_CLIENT_ID = 'tactikops_client_id_v1';
const STORAGE_SERVER_ONBOARDING = 'tactikops_server_onboarding_v1';

function createDefaultState() {
  return {
    campProfileSaved: false,
    termsAccepted: false,
    serverOnboardingDone: false,
    batchSize: 1000,
    batchHours: 8,
    batchMins: 0,
    commanderUid: '',
    stateNum: '',

    tempBuffs: {
      speed10: false,
      speed20: false,
      speed50: false,
      cap200: false
    },

    troopMode: 'new',        // 'new' | 'promote'
    troopClass: 'shielder',  // 'shielder' | 'ranger' | 'rider'
    troopTier: 'T9',
    promoteFromTier: 'T8',
    promoteToTier: 'T9',

    troopEventPreset: 'seasonal',
    customEventConfig: {
      vs: { troopPts: '', speedupPtsPerMin: '' },
      kots: { troopPts: '', speedupPtsPerMin: '' },
      custom: { troopPts: '', speedupPtsPerMin: '' }
    },

    calcMode: 'by_count', // 'by_count' | 'by_speedups' | 'by_target_points'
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
    const merged = {
      ...defaults,
      ...p,
      tempBuffs: {
        ...defaults.tempBuffs,
        ...(p.tempBuffs || {})
      },
      customEventConfig: {
        vs: { ...defaults.customEventConfig.vs, ...(p.customEventConfig?.vs || {}) },
        kots: { ...defaults.customEventConfig.kots, ...(p.customEventConfig?.kots || {}) },
        custom: { ...defaults.customEventConfig.custom, ...(p.customEventConfig?.custom || {}) }
      }
    };

    merged.campProfileSaved = Boolean(merged.campProfileSaved);
    merged.termsAccepted = Boolean(merged.termsAccepted);
    merged.serverOnboardingDone = Boolean(merged.serverOnboardingDone);
    merged.batchSize = Math.max(1, parseInt(merged.batchSize, 10) || defaults.batchSize);
    merged.batchHours = Math.max(0, Math.min(999, parseInt(merged.batchHours, 10) || 0));
    merged.batchMins = Math.max(0, Math.min(59, parseInt(merged.batchMins, 10) || 0));
    if (merged.batchHours === 0 && merged.batchMins === 0) merged.batchMins = 1;

    if (!TROOP_TIERS.includes(merged.troopTier)) merged.troopTier = 'T9';
    if (!TROOP_TIERS.includes(merged.promoteFromTier) || merged.promoteFromTier === 'T10') {
      merged.promoteFromTier = 'T8';
    }
    if (!TROOP_TIERS.includes(merged.promoteToTier) || getTierIndex(merged.promoteToTier) <= getTierIndex(merged.promoteFromTier)) {
      merged.promoteToTier = TROOP_TIERS[Math.min(9, getTierIndex(merged.promoteFromTier) + 1)];
    }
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
let votedTools = loadVotes();

const runtime = {
  currentStep: 1,
  reducedMotion: window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  emberRafId: null,
  utcTimerId: null,
  lastUtcDay: null,
  lastCalcSnapshot: null,
  modalTempBuffs: null,
  onboardingIsEdit: false,
  pendingVotes: new Set(),
  submittingSuggestion: false
};

function autoSave() {
  try {
    localStorage.setItem(STORAGE_STATE, JSON.stringify(state));
  } catch {}
}

function hasSavedCampReady() {
  return Boolean(state.campProfileSaved && state.termsAccepted);
}

function getCurrentServerProfile() {
  return resolveServerProfile(state.stateNum);
}

function getEffectiveGen() {
  return getCurrentServerProfile().gen;
}

// ---------------------------------------------------------------------
// 1B. DYNAMIC BILINGUAL SWITCHER (AR / EN)
// ---------------------------------------------------------------------
function switchLanguage(lang) {
  setLang(lang);
  rerenderAllDynamicViews();
}

function rerenderAllDynamicViews() {
  renderStepper();
  renderServerTacticalStrip();
  renderUpcomingTools();
  renderAllianceDuelReminder();

  if (runtime.currentStep === 1) renderStep1Cards();
  if (runtime.currentStep === 2) renderStep2All();
  if (runtime.currentStep === 3) renderStep3All();
  if (runtime.currentStep === 4) renderResultsScreen();

  const obModal = document.getElementById('modal-onboarding');
  if (obModal && !obModal.classList.contains('hidden')) {
    const rawVal = document.getElementById('ob-stateNum')?.value ?? state.stateNum ?? '';
    renderOnboardingAutoPreview(rawVal);
    const skipBtn = document.getElementById('btn-ob-skip');
    if (skipBtn) {
      skipBtn.textContent = runtime.onboardingIsEdit ? t('modals.obCloseNoEdit') : t('modals.obSkip');
    }
  }

  const campModal = document.getElementById('modal-camp');
  if (campModal && !campModal.classList.contains('hidden')) {
    const rawVal = document.getElementById('m-stateNum')?.value ?? state.stateNum ?? '';
    renderModalServerAutoPreview(rawVal);
    renderModalTempBuffs();
  }
}

// ---------------------------------------------------------------------
// 2. FORMATTING & ESCAPING HELPERS (STANDARD ENGLISH DIGITS ALWAYS)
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
  if (days > 0) parts.push(isEn ? `${days}${t('duration.day')}` : `${days} ${t('duration.day')}`);
  if (hours > 0) parts.push(isEn ? `${hours}${t('duration.hour')}` : `${hours} ${t('duration.hour')}`);
  if (mins > 0) parts.push(isEn ? `${mins}${t('duration.min')}` : `${mins} ${t('duration.min')}`);
  if (parts.length === 0) {
    parts.push(secs > 0 ? (isEn ? `${secs}${t('duration.sec')}` : `${secs} ${t('duration.sec')}`) : t('duration.zero'));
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
// 3. SUBTLE AMBIENT EMBER CANVAS (SILENT, GPU-LIGHT)
// ---------------------------------------------------------------------
const emberCanvas = document.getElementById('ember-canvas');
const emberCtx = emberCanvas ? emberCanvas.getContext('2d') : null;
let embers = [];

function resizeEmberCanvas() {
  if (!emberCanvas) return;
  emberCanvas.width = window.innerWidth;
  emberCanvas.height = window.innerHeight;
  const targetCount = window.innerWidth < 768 ? 12 : 24;
  if (embers.length > targetCount) {
    embers.length = targetCount;
  } else {
    while (embers.length < targetCount) {
      const z = 0.35 + Math.random() * 0.65;
      embers.push({
        x: Math.random() * emberCanvas.width,
        y: Math.random() * emberCanvas.height,
        z,
        r: (Math.random() * 1.4 + 0.5) * z,
        vy: -(Math.random() * 0.18 + 0.05) * z,
        vx: (Math.random() - 0.5) * 0.1 * z,
        alpha: Math.random() * 0.28 + 0.08,
        phase: Math.random() * Math.PI * 2,
        pulseSpeed: 0.0008 + Math.random() * 0.0012
      });
    }
  }
}

function startEmberLoop() {
  if (!emberCanvas || runtime.emberRafId || document.hidden || runtime.reducedMotion) return;
  runtime.emberRafId = requestAnimationFrame(animateEmbers);
}

function stopEmberLoop() {
  if (runtime.emberRafId) {
    cancelAnimationFrame(runtime.emberRafId);
    runtime.emberRafId = null;
  }
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden) stopEmberLoop();
  else startEmberLoop();
});

window.addEventListener('resize', resizeEmberCanvas);

function animateEmbers(now = 0) {
  if (!emberCtx || document.hidden || runtime.reducedMotion) {
    runtime.emberRafId = null;
    return;
  }
  const W = emberCanvas.width;
  const H = emberCanvas.height;
  emberCtx.clearRect(0, 0, W, H);

  for (const p of embers) {
    p.y += p.vy;
    p.x += p.vx + Math.sin(now * 0.0005 + p.phase) * 0.05;
    if (p.y < -12) { p.y = H + 12; p.x = Math.random() * W; }
    if (p.x < -12) p.x = W + 12;
    if (p.x > W + 12) p.x = -12;

    const twinkle = 0.65 + 0.35 * Math.sin(now * p.pulseSpeed + p.phase);
    const a = p.alpha * twinkle;
    emberCtx.beginPath();
    emberCtx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    emberCtx.fillStyle = `rgba(255,107,26,${a.toFixed(3)})`;
    emberCtx.fill();
  }

  runtime.emberRafId = requestAnimationFrame(animateEmbers);
}

// ---------------------------------------------------------------------
// 4. CORE TROOP CALCULATOR MATH ENGINE
// ---------------------------------------------------------------------
function getCampCalibration() {
  const baseBatchSize = Math.max(1, parseInt(state.batchSize, 10) || 1);
  const h = Math.max(0, parseInt(state.batchHours, 10) || 0);
  const m = Math.max(0, parseInt(state.batchMins, 10) || 0);
  const baseBatchSec = Math.max(60, h * 3600 + m * 60);
  const baseSecPerTroop = baseBatchSec / baseBatchSize;

  let speedBuffPct = 0;
  if (state.tempBuffs.speed10) speedBuffPct += 10;
  if (state.tempBuffs.speed20) speedBuffPct += 20;
  if (state.tempBuffs.speed50) speedBuffPct += 50;

  const capMultiplier = state.tempBuffs.cap200 ? 3 : 1;
  const effectiveSecPerTroop = baseSecPerTroop / (1 + speedBuffPct / 100);
  const effectiveBatchSize = baseBatchSize * capMultiplier;
  const effectiveBatchSec = effectiveBatchSize * effectiveSecPerTroop;

  return {
    baseBatchSize,
    baseBatchSec,
    baseSecPerTroop,
    speedBuffPct,
    capMultiplier,
    effectiveSecPerTroop,
    effectiveBatchSize,
    effectiveBatchSec
  };
}

function getEventPointsInfo() {
  const presetId = state.troopEventPreset;
  const preset = TROOP_EVENT_PRESETS.find(p => p.id === presetId) || TROOP_EVENT_PRESETS[0];

  if (preset.verified) {
    if (state.troopMode === 'promote') {
      const fromPts = VERIFIED_SEASONAL_POINTS[state.promoteFromTier] || 0;
      const toPts = VERIFIED_SEASONAL_POINTS[state.promoteToTier] || 0;
      const diffPts = Math.max(0, toPts - fromPts);
      return {
        preset,
        hasTroopPts: true,
        troopPts: diffPts,
        freshTargetPts: toPts,
        fromPts,
        toPts,
        speedupPtsPerMin: 0
      };
    }
    const pts = VERIFIED_SEASONAL_POINTS[state.troopTier] || 0;
    return {
      preset,
      hasTroopPts: true,
      troopPts: pts,
      freshTargetPts: pts,
      fromPts: 0,
      toPts: pts,
      speedupPtsPerMin: 0
    };
  }

  const cfg = state.customEventConfig[presetId] || { troopPts: '', speedupPtsPerMin: '' };
  const rawTroop = String(cfg.troopPts ?? '').trim();
  const rawSpd = String(cfg.speedupPtsPerMin ?? '').trim();
  const troopPts = rawTroop !== '' && Number.isFinite(Number(rawTroop)) ? Math.max(0, Number(rawTroop)) : null;
  const speedupPtsPerMin = rawSpd !== '' && Number.isFinite(Number(rawSpd)) ? Math.max(0, Number(rawSpd)) : 0;

  let freshTargetPts = troopPts;
  if (state.troopMode === 'promote' && troopPts !== null) {
    const vFrom = VERIFIED_SEASONAL_POINTS[state.promoteFromTier] || 0;
    const vTo = VERIFIED_SEASONAL_POINTS[state.promoteToTier] || 1;
    const vDiff = Math.max(1, vTo - vFrom);
    freshTargetPts = troopPts * (vTo / vDiff);
  }

  return {
    preset,
    hasTroopPts: troopPts !== null,
    troopPts: troopPts !== null ? troopPts : 0,
    freshTargetPts: freshTargetPts !== null ? freshTargetPts : 0,
    fromPts: 0,
    toPts: troopPts !== null ? troopPts : 0,
    speedupPtsPerMin
  };
}

function computeCalculation() {
  const cal = getCampCalibration();
  const ev = getEventPointsInfo();
  const mode = state.calcMode;

  let troops = 0;
  let totalSec = 0;
  let batches = 0;
  let troopPointsTotal = 0;
  let speedupPointsTotal = 0;
  let totalPoints = 0;
  let unusedSec = 0;
  const pointsReady = ev.hasTroopPts || ev.speedupPtsPerMin > 0;

  if (mode === 'by_count') {
    troops = Math.max(0, parseInt(state.targetTroopCount, 10) || 0);
    totalSec = troops * cal.effectiveSecPerTroop;
    batches = troops > 0 ? troops / cal.effectiveBatchSize : 0;
    troopPointsTotal = troops * ev.troopPts;
    speedupPointsTotal = Math.floor(totalSec / 60) * ev.speedupPtsPerMin;
    totalPoints = troopPointsTotal + speedupPointsTotal;
  } else if (mode === 'by_speedups') {
    const d = Math.max(0, parseInt(state.speedDays, 10) || 0);
    const h = Math.max(0, parseInt(state.speedHours, 10) || 0);
    const m = Math.max(0, parseInt(state.speedMins, 10) || 0);
    const availSec = d * 86400 + h * 3600 + m * 60;
    troops = availSec > 0 ? Math.floor(availSec / cal.effectiveSecPerTroop) : 0;
    totalSec = troops * cal.effectiveSecPerTroop;
    unusedSec = Math.max(0, availSec - totalSec);
    batches = troops > 0 ? troops / cal.effectiveBatchSize : 0;
    troopPointsTotal = troops * ev.troopPts;
    speedupPointsTotal = Math.floor(availSec / 60) * ev.speedupPtsPerMin;
    totalPoints = troopPointsTotal + speedupPointsTotal;
  } else {
    const goal = Math.max(0, parseInt(state.targetPoints, 10) || 0);
    const ptsPerTroopCombined = ev.troopPts + (cal.effectiveSecPerTroop / 60) * ev.speedupPtsPerMin;
    if (goal > 0 && ptsPerTroopCombined > 0) {
      troops = Math.ceil(goal / ptsPerTroopCombined);
      totalSec = troops * cal.effectiveSecPerTroop;
      batches = troops / cal.effectiveBatchSize;
      troopPointsTotal = troops * ev.troopPts;
      speedupPointsTotal = Math.floor(totalSec / 60) * ev.speedupPtsPerMin;
      totalPoints = troopPointsTotal + speedupPointsTotal;
    }
  }

  let comparison = null;
  if (state.troopMode === 'promote') {
    const compareSec = totalSec > 0 ? totalSec : cal.effectiveBatchSec;
    const wFrom = TIER_BASE_TIME_WEIGHT[state.promoteFromTier] || 114;
    const wTo = TIER_BASE_TIME_WEIGHT[state.promoteToTier] || 146;
    const wPromo = Math.max(1, wTo - wFrom);
    const freshSecPerTroop = cal.effectiveSecPerTroop * (wTo / wPromo);

    const promoTroops = Math.floor(compareSec / cal.effectiveSecPerTroop);
    const freshTroops = Math.floor(compareSec / freshSecPerTroop);

    const speedPtsSame = Math.floor(compareSec / 60) * ev.speedupPtsPerMin;
    const promoTotalPts = promoTroops * ev.troopPts + speedPtsSame;
    const freshTotalPts = freshTroops * ev.freshTargetPts + speedPtsSame;

    const hoursUsed = Math.max(1 / 60, compareSec / 3600);
    const promoPtsPerHour = promoTotalPts / hoursUsed;
    const freshPtsPerHour = freshTotalPts / hoursUsed;
    const pctDiff = freshPtsPerHour > 0 ? ((promoPtsPerHour - freshPtsPerHour) / freshPtsPerHour) * 100 : 0;

    comparison = {
      compareSec,
      promoTroops,
      freshTroops,
      promoTotalPts,
      freshTotalPts,
      promoPtsPerHour,
      freshPtsPerHour,
      pctDiff,
      pointsReady: ev.hasTroopPts
    };
  }

  const snap = {
    cal,
    ev,
    mode,
    troops,
    totalSec,
    batches,
    troopPointsTotal,
    speedupPointsTotal,
    totalPoints,
    unusedSec,
    pointsReady,
    comparison
  };
  runtime.lastCalcSnapshot = snap;
  return snap;
}

// ---------------------------------------------------------------------
// 5. WIZARD NAVIGATION & STEPPER
// ---------------------------------------------------------------------
function goToStep(stepNum, scrollToWizard = false) {
  const s = Math.max(1, Math.min(4, stepNum));
  if (s === 4 && !hasSavedCampReady()) {
    runtime.currentStep = 3;
  } else {
    runtime.currentStep = s;
  }

  for (let i = 1; i <= 4; i++) {
    const panel = document.getElementById(`wizard-step-${i}`);
    if (panel) panel.classList.toggle('hidden', i !== runtime.currentStep);
  }

  renderStepper();

  if (runtime.currentStep === 1) renderStep1Cards();
  if (runtime.currentStep === 2) renderStep2All();
  if (runtime.currentStep === 3) renderStep3All();
  if (runtime.currentStep === 4) renderResultsScreen();

  if (scrollToWizard) {
    const shell = document.getElementById('wizard-shell');
    if (shell) shell.scrollIntoView({ behavior: runtime.reducedMotion ? 'auto' : 'smooth', block: 'start' });
  }
}

function jumpToStep(stepNum) {
  if (stepNum === 4 && !hasSavedCampReady()) {
    showToast(t('toasts.needStep3'), 'info');
    goToStep(3);
    return;
  }
  goToStep(stepNum);
}

function renderStepper() {
  const savedReady = hasSavedCampReady();
  for (let i = 1; i <= 4; i++) {
    const btn = document.getElementById(`stepper-btn-${i}`);
    if (!btn) continue;
    btn.classList.remove('is-current', 'is-done');
    btn.disabled = (i === 4 && !savedReady);

    if (i === runtime.currentStep) {
      btn.classList.add('is-current');
      btn.setAttribute('aria-current', 'step');
    } else {
      btn.removeAttribute('aria-current');
      if (i < runtime.currentStep || (i === 3 && savedReady)) {
        btn.classList.add('is-done');
      }
    }
  }
}

function updateHeaderCampIndicator() {
  const dot = document.getElementById('header-camp-dot');
  if (!dot) return;
  if (hasSavedCampReady()) {
    dot.className = 'w-2 h-2 rounded-full bg-emerald-400 transition-colors';
  } else {
    dot.className = 'w-2 h-2 rounded-full bg-slate-500 transition-colors';
  }
}

// ---------------------------------------------------------------------
// 6. STEP 1 — CHOOSE GOAL
// ---------------------------------------------------------------------
function renderStep1Cards() {
  const grid = document.getElementById('step1-cards-grid');
  if (!grid) return;
  const ctaText = t('step1.cta');
  const arrow = t('step1.arrow');

  grid.innerHTML = CALC_MODES.map(m => {
    const selected = state.calcMode === m.id;
    return `
      <button type="button" onclick="selectStep1Goal('${m.id}')" class="goal-card ${selected ? 'is-selected' : ''}">
        <div class="space-y-2.5">
          <div class="flex items-center justify-between gap-2">
            <span class="mono-num text-sm font-extrabold px-2.5 py-0.5 rounded-lg bg-accent-soft border border-accent/35 text-accent-2">${m.num}</span>
            <span class="text-sm font-bold text-slate-400">${escapeHtml(L(m.tag))}</span>
          </div>
          <h3 class="font-display text-lg font-extrabold text-white leading-snug">${escapeHtml(L(m.title))}</h3>
          <p class="text-sm text-slate-300 leading-relaxed">${escapeHtml(L(m.desc))}</p>
        </div>
        <div class="pt-2 border-t border-white/[0.07] flex items-center justify-between text-sm font-bold text-accent-2">
          <span>${escapeHtml(ctaText)}</span>
          <span aria-hidden="true">${arrow}</span>
        </div>
      </button>
    `;
  }).join('');
}

function selectStep1Goal(modeId) {
  state.calcMode = modeId;
  autoSave();
  goToStep(2);
}

// ---------------------------------------------------------------------
// 7. STEP 2 — OPERATION, TIER, UNIT, EVENT, VALUE & SMART SHORTCUT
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
  if (!nav) return;

  if (hasSavedCampReady()) {
    nav.innerHTML = `
      <div class="flex items-center gap-2">
        <button type="button" onclick="goToStep(1)" class="btn-ghost py-3 px-4 rounded-2xl text-sm font-bold">
          ${escapeHtml(t('step2.back'))}
        </button>
        <button type="button" onclick="goToStep(3)" class="btn-ghost py-3 px-4 rounded-2xl text-sm font-bold">
          ${escapeHtml(t('step2.editCamp'))}
        </button>
      </div>
      <button type="button" id="btn-fast-calc" onclick="goToStep(4, true)" class="btn-molten py-3.5 px-6 rounded-2xl text-base flex items-center justify-center gap-2">
        <span>${escapeHtml(t('step2.fastCalc'))}</span>
      </button>
    `;
  } else {
    nav.innerHTML = `
      <button type="button" onclick="goToStep(1)" class="btn-ghost py-3 px-5 rounded-2xl text-sm font-bold">
        ${escapeHtml(t('step2.back'))}
      </button>
      <button type="button" id="btn-to-step3" onclick="goToStep(3, true)" class="btn-molten py-3.5 px-6 rounded-2xl text-base flex items-center justify-center gap-2">
        <span>${escapeHtml(t('step2.nextCamp'))}</span>
      </button>
    `;
  }
}

function setTroopMode(mode) {
  if (mode !== 'new' && mode !== 'promote') return;
  state.troopMode = mode;
  autoSave();
  renderOperationSwitcher();
  renderTierSelector();
  renderEventPointsPanel();
  renderCalcModeInputs();
}

function setTroopClass(cls) {
  state.troopClass = cls;
  autoSave();
  renderUnitClasses();
}

function setTroopTier(tier) {
  state.troopTier = tier;
  autoSave();
  renderTierSelector();
  renderEventPointsPanel();
}

function setPromoteFrom(tier) {
  const fromIdx = getTierIndex(tier);
  if (fromIdx >= 9) return;
  state.promoteFromTier = tier;
  if (getTierIndex(state.promoteToTier) <= fromIdx) {
    state.promoteToTier = TROOP_TIERS[fromIdx + 1];
  }
  autoSave();
  renderTierSelector();
  renderEventPointsPanel();
}

function setPromoteTo(tier) {
  const toIdx = getTierIndex(tier);
  const fromIdx = getTierIndex(state.promoteFromTier);
  if (toIdx <= fromIdx) return;
  state.promoteToTier = tier;
  autoSave();
  renderTierSelector();
  renderEventPointsPanel();
}

function setTroopEventPreset(presetId) {
  state.troopEventPreset = presetId;
  autoSave();
  renderEventPresets();
  renderEventPointsPanel();
}

function onCustomEventInput(presetId, field, rawVal) {
  if (!state.customEventConfig[presetId]) {
    state.customEventConfig[presetId] = { troopPts: '', speedupPtsPerMin: '' };
  }
  state.customEventConfig[presetId][field] = rawVal;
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
  state.targetTroopCount = Math.max(0, parseInt(val, 10) || 0);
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
  const n = Math.max(0, parseInt(val, 10) || 0);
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
  state.targetPoints = Math.max(0, parseInt(val, 10) || 0);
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
    return `
      <button type="button" onclick="setTroopClass('${c.id}')" class="unit-card text-center ${state.troopClass === c.id ? 'is-selected' : ''}">
        <div class="unit-img-wrap">
          <img src="${c.img}" alt="${escapeHtml(label)}" loading="lazy" />
        </div>
        <div class="py-2.5 px-1.5">
          <strong class="text-sm sm:text-base text-white block leading-tight">${escapeHtml(label)}</strong>
        </div>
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
        <span class="text-sm font-bold text-slate-200">${escapeHtml(t('step2.tierLabel'))}</span>
        <span class="mono-num text-sm font-bold text-accent-2">${escapeHtml(t('step2.tierSelected', { tier: state.troopTier }))}</span>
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
      <div class="p-4 rounded-2xl bg-accent-soft/60 border border-accent/35 space-y-3.5">
        <div class="flex items-center justify-between gap-2">
          <span class="text-sm font-extrabold text-white">${escapeHtml(t('step2.promoPath'))}</span>
          <span class="mono-num text-sm px-3 py-0.5 rounded-full bg-black/50 border border-accent/40 text-accent-2 font-bold">${state.promoteFromTier} ${arrow} ${state.promoteToTier}</span>
        </div>

        <div class="space-y-1.5">
          <span class="text-sm font-bold text-slate-200 block">${escapeHtml(t('step2.promoFrom'))}</span>
          <div class="grid grid-cols-5 sm:grid-cols-9 gap-1.5">
            ${TROOP_TIERS.slice(0, 9).map(tier => `
              <button type="button" onclick="setPromoteFrom('${tier}')" class="tier-btn mono-num ${state.promoteFromTier === tier ? 'is-active' : ''}">${tier}</button>
            `).join('')}
          </div>
        </div>

        <div class="space-y-1.5">
          <span class="text-sm font-bold text-slate-200 block">${escapeHtml(t('step2.promoTo'))}</span>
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
      <button type="button" onclick="setTroopEventPreset('${p.id}')" class="p-3 rounded-xl border text-right rtl-text-right transition-all ${active ? 'pill-amber-active' : 'bg-white/[0.03] border-white/10 text-slate-200 hover:border-accent/50'}">
        <strong class="text-sm block leading-snug">${escapeHtml(L(p.title))}</strong>
        <span class="text-sm block mt-0.5 ${active ? 'text-[#050608]/85 font-bold' : (p.verified ? 'text-emerald-300' : 'text-slate-400')}">${escapeHtml(L(p.badge))}</span>
      </button>
    `;
  }).join('');
}

function renderEventPointsPanel() {
  const box = document.getElementById('event-points-panel');
  if (!box) return;
  const ev = getEventPointsInfo();

  if (ev.preset.verified) {
    const activeDetail = state.troopMode === 'promote'
      ? t('step2.promoDiffDetail', {
          from: state.promoteFromTier,
          to: state.promoteToTier,
          toPts: ev.toPts,
          fromPts: ev.fromPts,
          pts: ev.troopPts
        })
      : t('step2.newPtsDetail', { tier: state.troopTier, pts: ev.troopPts });

    box.innerHTML = `
      <div class="p-3.5 rounded-xl bg-emerald-500/[0.08] border border-emerald-500/30 space-y-1.5">
        <p class="text-sm text-emerald-200">${activeDetail}</p>
        <p class="mono-num text-sm text-emerald-300/90 leading-relaxed">
          T1=5 • T2=7 • T3=10 • T4=15 • T5=22 • T6=32 • T7=46 • T8=64 • T9=88 • T10=118
        </p>
      </div>
    `;
  } else {
    const cfg = state.customEventConfig[ev.preset.id] || { troopPts: '', speedupPtsPerMin: '' };
    const troopLabel = state.troopMode === 'promote'
      ? t('step2.customPromoLabel', { from: state.promoteFromTier, to: state.promoteToTier })
      : t('step2.customNewLabel', { tier: state.troopTier });

    box.innerHTML = `
      <div class="p-3.5 rounded-xl bg-amber-500/[0.08] border border-amber-500/35 space-y-3">
        <p class="text-sm text-amber-200">
          ${t('step2.customEventWarn', { title: escapeHtml(L(ev.preset.title)) })}
        </p>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label for="inp-custom-troopPts" class="text-sm font-bold text-slate-200 block mb-1">${escapeHtml(troopLabel)}</label>
            <input id="inp-custom-troopPts" type="number" inputmode="decimal" min="0" placeholder="${escapeHtml(t('step2.customTroopPh'))}" value="${escapeHtml(cfg.troopPts)}" oninput="onCustomEventInput('${ev.preset.id}', 'troopPts', this.value)" class="tactik-input w-full rounded-xl px-3 py-2.5 mono-num text-center" />
          </div>
          <div>
            <label for="inp-custom-speedupPts" class="text-sm font-bold text-slate-200 block mb-1">${escapeHtml(t('step2.customSpeedLabel'))}</label>
            <input id="inp-custom-speedupPts" type="number" inputmode="decimal" min="0" placeholder="${escapeHtml(t('step2.customSpeedPh'))}" value="${escapeHtml(cfg.speedupPtsPerMin)}" oninput="onCustomEventInput('${ev.preset.id}', 'speedupPtsPerMin', this.value)" class="tactik-input w-full rounded-xl px-3 py-2.5 mono-num text-center" />
          </div>
        </div>
      </div>
    `;
  }
}

function renderCalcModeInputs() {
  const box = document.getElementById('calc-mode-input-area');
  if (!box) return;

  if (state.calcMode === 'by_count') {
    const q = state.troopMode === 'promote' ? t('step2.askTroopsPromote') : t('step2.askTroopsNew');
    box.innerHTML = `
      <div class="space-y-3">
        <label for="inp-targetTroopCount" class="text-sm sm:text-base font-bold text-white block">${escapeHtml(q)}</label>
        <input id="inp-targetTroopCount" type="number" inputmode="numeric" min="0" value="${state.targetTroopCount}" oninput="onTroopCountInput(this.value)" class="tactik-input w-full rounded-xl px-4 py-3 mono-num text-xl font-extrabold text-center" />
        <div class="flex flex-wrap gap-2">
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
      <div class="space-y-3">
        <span class="text-sm sm:text-base font-bold text-white block">${escapeHtml(t('step2.askSpeedups'))}</span>
        <div class="grid grid-cols-3 gap-2.5">
          <div>
            <label for="inp-speedDays" class="text-sm text-slate-300 block mb-1">${escapeHtml(t('step2.days'))}</label>
            <input id="inp-speedDays" type="number" inputmode="numeric" min="0" max="999" value="${state.speedDays}" oninput="onSpeedupInput('speedDays', this.value)" class="tactik-input w-full rounded-xl px-2 py-2.5 mono-num text-lg font-extrabold text-center" />
          </div>
          <div>
            <label for="inp-speedHours" class="text-sm text-slate-300 block mb-1">${escapeHtml(t('step2.hours'))}</label>
            <input id="inp-speedHours" type="number" inputmode="numeric" min="0" max="23" value="${state.speedHours}" oninput="onSpeedupInput('speedHours', this.value)" class="tactik-input w-full rounded-xl px-2 py-2.5 mono-num text-lg font-extrabold text-center" />
          </div>
          <div>
            <label for="inp-speedMins" class="text-sm text-slate-300 block mb-1">${escapeHtml(t('step2.mins'))}</label>
            <input id="inp-speedMins" type="number" inputmode="numeric" min="0" max="59" value="${state.speedMins}" oninput="onSpeedupInput('speedMins', this.value)" class="tactik-input w-full rounded-xl px-2 py-2.5 mono-num text-lg font-extrabold text-center" />
          </div>
        </div>
        <div class="flex flex-wrap gap-2">
          <button type="button" onclick="setSpeedupPreset(1)" class="quick-chip">${escapeHtml(t('step2.day1'))}</button>
          <button type="button" onclick="setSpeedupPreset(3)" class="quick-chip">${escapeHtml(t('step2.day3'))}</button>
          <button type="button" onclick="setSpeedupPreset(7)" class="quick-chip">${escapeHtml(t('step2.day7'))}</button>
          <button type="button" onclick="setSpeedupPreset(14)" class="quick-chip">${escapeHtml(t('step2.day14'))}</button>
          <button type="button" onclick="setSpeedupPreset(0)" class="quick-chip quick-chip-clear mr-auto rtl-mr-auto">${escapeHtml(t('step2.clear'))}</button>
        </div>
      </div>
    `;
  } else {
    box.innerHTML = `
      <div class="space-y-3">
        <label for="inp-targetPoints" class="text-sm sm:text-base font-bold text-white block">${escapeHtml(t('step2.askPoints'))}</label>
        <input id="inp-targetPoints" type="number" inputmode="numeric" min="0" value="${state.targetPoints}" oninput="onTargetPointsInput(this.value)" class="tactik-input w-full rounded-xl px-4 py-3 mono-num text-xl font-extrabold text-center" />
        <div class="flex flex-wrap gap-2">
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
// 8. STEP 3 — CAMP & COMMANDER PROFILE + CONSENT
// ---------------------------------------------------------------------
function renderStep3All() {
  const sEl = document.getElementById('inp-batchSize');
  const hEl = document.getElementById('inp-batchHours');
  const mEl = document.getElementById('inp-batchMins');
  const uidEl = document.getElementById('inp-commanderUid');
  const distEl = document.getElementById('inp-stateNum');
  const termsEl = document.getElementById('inp-termsAccepted');

  if (sEl) sEl.value = state.batchSize;
  if (hEl) hEl.value = state.batchHours;
  if (mEl) mEl.value = state.batchMins;
  if (uidEl) uidEl.value = state.commanderUid || '';
  if (distEl) distEl.value = state.stateNum || '';
  if (termsEl) termsEl.checked = Boolean(state.termsAccepted);

  renderTempBuffs();
  renderStep3AutoGenBadge();
  updateCalibrationReadout();
}

function onBatchInput(field, rawVal) {
  const n = parseInt(rawVal, 10);
  if (field === 'batchSize') {
    state.batchSize = Number.isFinite(n) && n > 0 ? n : 1;
  } else if (field === 'batchHours') {
    state.batchHours = Number.isFinite(n) && n >= 0 ? Math.min(999, n) : 0;
  } else if (field === 'batchMins') {
    state.batchMins = Number.isFinite(n) && n >= 0 ? Math.min(59, n) : 0;
  }
  autoSave();
  updateCalibrationReadout();
}

function setCampField(field, val) {
  state[field] = val;
  const el = document.getElementById(`inp-${field}`);
  if (el) el.value = val;
  autoSave();
  updateCalibrationReadout();
}

function onProfileField(field, val) {
  state[field] = String(val || '').trim();
  autoSave();
  renderStep3AutoGenBadge();
  renderServerTacticalStrip();
  renderAllianceDuelReminder();
}

function renderStep3AutoGenBadge() {
  const badge = document.getElementById('step3-auto-gen-badge');
  if (!badge) return;
  const prof = getCurrentServerProfile();
  badge.textContent = prof.hasServer
    ? t('step3.genAutoDays', { gen: prof.gen, days: prof.ageDays })
    : t('step3.genAutoDefault', { gen: prof.gen });
}

function toggleTempBuff(key) {
  state.tempBuffs[key] = !state.tempBuffs[key];
  autoSave();
  renderTempBuffs();
  updateCalibrationReadout();
}

function getTempBuffItems() {
  return [
    { key: 'speed10', label: t('buffs.speed10') },
    { key: 'speed20', label: t('buffs.speed20') },
    { key: 'speed50', label: t('buffs.speed50') },
    { key: 'cap200', label: t('buffs.cap200') }
  ];
}

function renderTempBuffs() {
  const box = document.getElementById('temp-buffs-bar');
  const badge = document.getElementById('active-buffs-badge');
  if (!box) return;
  const items = getTempBuffItems();
  box.innerHTML = items.map(it => `
    <button type="button" onclick="toggleTempBuff('${it.key}')" class="buff-pill ${state.tempBuffs[it.key] ? 'is-on' : ''}">
      ${state.tempBuffs[it.key] ? '✓ ' : ''}${escapeHtml(it.label)}
    </button>
  `).join('');

  if (badge) {
    const cal = getCampCalibration();
    const parts = [];
    if (cal.speedBuffPct > 0) parts.push(t('buffs.speedSum', { pct: cal.speedBuffPct }));
    if (cal.capMultiplier > 1) parts.push(t('buffs.capSum'));
    badge.textContent = parts.length ? t('step3.activeBuffs', { list: parts.join(' • ') }) : t('step3.noBuffs');
    badge.className = parts.length ? 'text-sm font-bold text-accent-2' : 'text-sm text-slate-400';
  }
}

function updateCalibrationReadout() {
  const cal = getCampCalibration();
  const pill = document.getElementById('calibrated-speed-pill');
  const sum = document.getElementById('calibrated-batch-summary');
  if (pill) {
    pill.textContent = t('step3.speedPill', { sec: cal.effectiveSecPerTroop.toFixed(1) });
  }
  if (sum) {
    sum.textContent = t('step3.batchSummary', {
      size: fmtNum(cal.effectiveBatchSize),
      dur: formatDurationCompact(cal.effectiveBatchSec)
    });
  }
}

function onTermsToggle(checked) {
  state.termsAccepted = Boolean(checked);
  autoSave();
  updateHeaderCampIndicator();
}

function completeStep3AndCalculate() {
  if (!state.termsAccepted) {
    const box = document.getElementById('consent-box');
    if (box) {
      box.classList.remove('consent-attention');
      void box.offsetWidth;
      box.classList.add('consent-attention');
    }
    showToast(t('toasts.needConsent'), 'info');
    return;
  }

  if (state.batchHours === 0 && state.batchMins === 0) {
    state.batchMins = 1;
  }
  state.campProfileSaved = true;
  autoSave();
  updateHeaderCampIndicator();
  showToast(t('toasts.campSaved'), 'success');
  goToStep(4, true);
}

// ---------------------------------------------------------------------
// 9. STEP 4 — CLEAN RESULTS SCREEN & AUTO COMPARISON
// ---------------------------------------------------------------------
function renderResultsScreen() {
  const r = computeCalculation();
  const resBox = document.getElementById('calc-results-area');
  const cmpBox = document.getElementById('auto-compare-card');
  const ctxLine = document.getElementById('result-context-line');
  if (!resBox) return;

  const unitObj = TROOP_CLASSES.find(u => u.id === state.troopClass) || TROOP_CLASSES[0];
  const eventTitle = L(r.ev.preset.title);
  const opLabel = state.troopMode === 'promote'
    ? t('step4.opPromote', { from: state.promoteFromTier, to: state.promoteToTier })
    : t('step4.opNew', { tier: state.troopTier });

  if (ctxLine) {
    ctxLine.textContent = `${opLabel} • ${L(unitObj.label)} • ${eventTitle}`;
  }

  const batchesRounded = Math.ceil(r.batches);
  const batchesExact = r.batches.toFixed(1);

  const missingPtsBanner = !r.pointsReady
    ? `<div class="p-3.5 rounded-2xl bg-amber-500/12 border border-amber-500/40 text-sm text-amber-200">
         ${t('step4.missingPts', { title: escapeHtml(eventTitle) })}
       </div>`
    : '';

  const ptsBreakdown = (r.pointsReady && r.ev.speedupPtsPerMin > 0)
    ? `<p class="text-sm text-slate-300 mt-1.5">${t('step4.ptsBreakdown', { troopPts: fmtNum(r.troopPointsTotal), speedPts: fmtNum(r.speedupPointsTotal) })}</p>`
    : '';

  let primaryTitle = t('step4.priPointsTitle');
  let primaryValue = r.pointsReady ? t('step4.priPointsVal', { pts: fmtNum(r.totalPoints) }) : '—';
  let primarySub = t('step4.priPointsSub', { troops: fmtNum(r.troops), event: eventTitle });

  if (r.mode === 'by_speedups') {
    primaryTitle = state.troopMode === 'promote' ? t('step4.priSpeedTitlePromote') : t('step4.priSpeedTitleNew');
    primaryValue = t('step4.priTroopsVal', { troops: fmtNum(r.troops) });
    primarySub = r.pointsReady
      ? t('step4.priSpeedSubPts', { pts: fmtNum(r.totalPoints) })
      : t('step4.priSpeedSubNeed');
  } else if (r.mode === 'by_target_points') {
    primaryTitle = t('step4.priGoalTitle');
    primaryValue = r.pointsReady ? t('step4.priTroopsVal', { troops: fmtNum(r.troops) }) : '—';
    primarySub = r.pointsReady
      ? t('step4.priGoalSubOk', { pts: fmtNum(r.totalPoints) })
      : t('step4.priGoalSubNeed');
  }

  resBox.innerHTML = `
    ${missingPtsBanner}
    <div class="kpi-tile kpi-tile-accent">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <span class="text-sm font-bold text-accent-2">${escapeHtml(primaryTitle)}</span>
        <span class="mono-num text-sm px-2.5 py-0.5 rounded-lg bg-black/45 text-slate-200">${escapeHtml(opLabel)}</span>
      </div>
      <p class="mono-num text-3xl sm:text-4xl font-extrabold text-white mt-2 tracking-tight">${escapeHtml(primaryValue)}</p>
      <p class="text-sm text-slate-200 mt-1">${escapeHtml(primarySub)}</p>
      ${ptsBreakdown}
    </div>

    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
      <div class="kpi-tile">
        <span class="text-sm text-slate-400 block">${escapeHtml(r.mode === 'by_speedups' ? t('step4.secPointsTitle') : t('step4.secTimeTitle'))}</span>
        <strong class="mono-num text-xl font-extrabold text-white mt-1 block">
          ${escapeHtml(r.mode === 'by_speedups' ? (r.pointsReady ? t('step4.priPointsVal', { pts: fmtNum(r.totalPoints) }) : '—') : formatDurationAr(r.totalSec))}
        </strong>
        <span class="text-sm text-slate-400 mono-num block mt-1">
          ${escapeHtml(r.mode === 'by_speedups' ? t('step4.secUnused', { dur: formatDurationCompact(r.unusedSec) }) : t('step4.secMins', { mins: fmtNum(Math.ceil(r.totalSec / 60)) }))}
        </span>
      </div>

      <div class="kpi-tile">
        <span class="text-sm text-slate-400 block">${escapeHtml(t('step4.secBatchesTitle'))}</span>
        <strong class="mono-num text-xl font-extrabold text-white mt-1 block">${escapeHtml(t('step4.secBatchesVal', { count: fmtNum(batchesRounded) }))}</strong>
        <span class="text-sm text-slate-400 mono-num block mt-1">${escapeHtml(t('step4.secBatchesSub', { exact: batchesExact, size: fmtNum(r.cal.effectiveBatchSize) }))}</span>
      </div>
    </div>

    <!-- Pre-Start Timing Card -->
    <div class="p-4 rounded-2xl bg-white/[0.03] border border-white/[0.1] flex items-start gap-3">
      <div class="w-10 h-10 rounded-xl bg-accent-soft border border-accent/35 flex items-center justify-center shrink-0 text-accent-2 font-bold text-base" aria-hidden="true">⏱</div>
      <div class="text-sm leading-relaxed text-slate-200">
        <strong class="text-white block">${escapeHtml(t('step4.preStartTitle'))}</strong>
        ${t('step4.preStartBody', { size: fmtNum(r.cal.effectiveBatchSize), dur: formatDurationAr(r.cal.effectiveBatchSec) })}
      </div>
    </div>
  `;

  if (cmpBox) {
    if (r.comparison) {
      const c = r.comparison;
      const pctText = c.pointsReady ? `${c.pctDiff >= 0 ? '+' : ''}${c.pctDiff.toFixed(0)}%` : '—';
      const verdict = !c.pointsReady
        ? t('step4.cmpVerdictNoPts', { fresh: fmtNum(c.freshTroops) })
        : c.pctDiff >= 0
          ? t('step4.cmpVerdictPromo', { from: state.promoteFromTier, to: state.promoteToTier, pct: pctText, fresh: fmtNum(c.freshTroops) })
          : t('step4.cmpVerdictFresh', { to: state.promoteToTier, fresh: fmtNum(c.freshTroops) });

      cmpBox.classList.remove('hidden');
      cmpBox.innerHTML = `
        <div class="p-4 sm:p-5 rounded-2xl bg-gradient-to-b from-orange-500/[0.11] to-black/60 border border-accent/40 space-y-3.5">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <h3 class="text-base font-extrabold text-white">${escapeHtml(t('step4.cmpTitle'))}</h3>
            <span class="mono-num text-sm px-2.5 py-0.5 rounded-full bg-black/50 text-accent-2 border border-accent/30">${escapeHtml(t('step4.cmpTimeBadge', { dur: formatDurationCompact(c.compareSec) }))}</span>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            <div class="p-3.5 rounded-xl bg-black/45 border border-accent/45 space-y-1">
              <strong class="text-accent-2 block">${escapeHtml(t('step4.cmpPromoHead', { from: state.promoteFromTier, to: state.promoteToTier }))}</strong>
              <p class="text-slate-300">${escapeHtml(t('step4.cmpPtsPerHr'))} <strong class="mono-num text-white">${c.pointsReady ? fmtNum(c.promoPtsPerHour) : '—'}</strong></p>
              <p class="text-slate-300">${escapeHtml(t('step4.cmpTotalPts'))} <strong class="mono-num text-white">${c.pointsReady ? fmtNum(c.promoTotalPts) : '—'}</strong></p>
              <p class="text-slate-300">${escapeHtml(t('step4.cmpPromoCount'))} <strong class="mono-num text-white">${fmtNum(c.promoTroops)}</strong></p>
              <p class="text-slate-300">${escapeHtml(t('step4.cmpArmyGain'))} <strong class="mono-num text-amber-200">${escapeHtml(t('step4.cmpPromoGain'))}</strong> ${escapeHtml(t('step4.cmpPromoGainNote'))}</p>
            </div>

            <div class="p-3.5 rounded-xl bg-black/45 border border-white/15 space-y-1">
              <strong class="text-white block">${escapeHtml(t('step4.cmpFreshHead', { to: state.promoteToTier }))}</strong>
              <p class="text-slate-300">${escapeHtml(t('step4.cmpPtsPerHr'))} <strong class="mono-num text-white">${c.pointsReady ? fmtNum(c.freshPtsPerHour) : '—'}</strong></p>
              <p class="text-slate-300">${escapeHtml(t('step4.cmpTotalPts'))} <strong class="mono-num text-white">${c.pointsReady ? fmtNum(c.freshTotalPts) : '—'}</strong></p>
              <p class="text-slate-300">${escapeHtml(t('step4.cmpFreshCount'))} <strong class="mono-num text-white">${fmtNum(c.freshTroops)}</strong></p>
              <p class="text-emerald-300">${escapeHtml(t('step4.cmpArmyGain'))} <strong class="mono-num">+${fmtNum(c.freshTroops)}</strong></p>
            </div>
          </div>

          <p class="text-sm text-slate-100 bg-black/45 rounded-xl px-3.5 py-2.5 border border-white/[0.08] leading-relaxed">
            <strong class="text-accent-2">${escapeHtml(t('step4.cmpVerdictLabel'))}</strong> ${escapeHtml(verdict)}
          </p>
        </div>
      `;
    } else {
      cmpBox.classList.add('hidden');
      cmpBox.innerHTML = '';
    }
  }

  renderAllianceDuelReminder();
}

function renderAllianceDuelReminder() {
  const box = document.getElementById('alliance-duel-reminder-body');
  if (!box) return;
  const prof = getCurrentServerProfile();
  const autoDay = getAutoAllianceDuelDay(prof);
  const stages = getFilteredAllianceDuelStages(prof);
  const seasonalLine = TROOP_TIERS.map(tier => `${tier}=${VERIFIED_SEASONAL_POINTS[tier]}`).join(' • ');

  const serverScopeLabel = prof.hasServer
    ? t('duel.scopeServer', { num: prof.serverNum, gen: prof.gen, days: prof.ageDays })
    : t('duel.scopeDefault', { gen: prof.gen });

  const svsNote = prof.features.svsRaid ? t('duel.svsYes') : t('duel.svsNo');

  box.innerHTML = `
    <div class="space-y-2">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <span class="text-sm font-extrabold text-white">${escapeHtml(t('duel.heading'))}</span>
        <span class="text-xs font-bold px-2.5 py-0.5 rounded-full bg-accent-soft border border-accent/45 text-accent-2">${escapeHtml(autoDay.shortLabel)} • ${escapeHtml(serverScopeLabel)}</span>
      </div>
      ${autoDay.isRestDay ? `<div class="duel-stage-row is-today text-xs sm:text-sm text-amber-100 font-bold">${escapeHtml(autoDay.detailLabel)}</div>` : ''}
      <div class="grid grid-cols-1 gap-1.5">
        ${stages.map(st => {
          const isToday = !autoDay.isRestDay && autoDay.day === st.day;
          return `
            <div class="duel-stage-row ${isToday ? 'is-today' : ''}">
              <div class="flex flex-wrap items-center justify-between gap-1.5">
                <strong class="text-sm ${isToday ? 'text-accent-2' : 'text-white'}">${escapeHtml(st.title)}</strong>
                ${isToday ? `<span class="text-xs font-extrabold px-2 py-0.5 rounded-full bg-accent text-[#050608]">${escapeHtml(t('duel.todayBadge'))}</span>` : ''}
              </div>
              <p class="text-xs sm:text-sm text-slate-300 mt-0.5 leading-relaxed">${escapeHtml(st.tasks)}</p>
            </div>
          `;
        }).join('')}
      </div>
    </div>
    <p class="text-xs sm:text-sm text-amber-100 bg-accent-soft/60 border border-accent/30 rounded-xl px-3.5 py-2.5 leading-relaxed">
      ${escapeHtml(t('duel.reminderPrefix') + svsNote)}
    </p>
    <div class="text-xs text-slate-300 bg-black/35 border border-white/[0.07] rounded-xl px-3 py-2 space-y-0.5">
      <span class="font-bold text-emerald-300 block">${escapeHtml(t('duel.seasonalRef'))}</span>
      <span class="mono-num text-slate-200 block leading-relaxed">${seasonalLine}</span>
    </div>
  `;
}

function startNewCalculation() {
  goToStep(1, true);
}

// ---------------------------------------------------------------------
// 10. ONE-CLICK ALLIANCE SUMMARY COPY (ACTIVE LANGUAGE + CLEAN SIGNATURE)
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
  metaParts.push(getEffectiveGen());
  if (state.commanderUid) metaParts.push(`UID: ${state.commanderUid}`);

  const ptsText = r.pointsReady ? t('copy.ptsValue', { pts: fmtNum(r.totalPoints) }) : t('copy.ptsUnset');

  const lines = [
    t('copy.summaryTitle', { meta: metaParts.join(' • ') }),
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
// 11. SECRET PRIVATE VOTING & FORMSUBMIT AJAX DISPATCH (ZERO COUNTERS)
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
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify({
        _subject: type === 'vote' ? '[TACTIKOPS-VOTE] New Vote' : '[TACTIKOPS-IDEA] New Suggestion',
        _captcha: 'false',
        _template: 'table',
        _honey: '',
        type,
        choice,
        message,
        lang: getLang(),
        state: state.stateNum || '',
        gen: getEffectiveGen(),
        clientId: getClientId()
      })
    })
      .then(res => ({ ok: res.ok, status: res.status }))
      .catch(() => ({ ok: false, aborted: Boolean(controller && controller.signal.aborted) }))
      .finally(() => {
        if (timeoutId !== null) clearTimeout(timeoutId);
      });
  } catch {
    if (timeoutId !== null) clearTimeout(timeoutId);
    return Promise.resolve({ ok: false });
  }
}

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
      <article class="upcoming-card p-4 sm:p-5 flex flex-col justify-between gap-4">
        <div class="space-y-3">
          <img src="${tool.thumb}" alt="${escapeHtml(title)}" loading="lazy" class="upcoming-thumb" />
          <div class="space-y-1">
            <h3 class="font-display text-base sm:text-lg font-extrabold text-white">${escapeHtml(title)}</h3>
            <p class="text-sm text-slate-300 leading-relaxed">${escapeHtml(subtitle)}</p>
          </div>
        </div>
        <button type="button" id="vote-btn-${tool.id}" onclick="voteUpcomingTool('${tool.id}')" ${voted ? 'disabled' : ''} class="vote-btn ${voted ? 'is-voted' : ''}">
          ${escapeHtml(voted ? t('upcoming.votedBtn') : t('upcoming.voteBtn'))}
        </button>
      </article>
    `;
  }).join('');
}

// ---------------------------------------------------------------------
// 11B. FULLY AUTOMATIC SERVER TIMELINE, ONBOARDING PREVIEW & UTC STRIP
// ---------------------------------------------------------------------
function hasServerOnboardingCompleted() {
  try {
    if (localStorage.getItem(STORAGE_SERVER_ONBOARDING) === '1') return true;
  } catch {}
  return Boolean(state.serverOnboardingDone || state.stateNum);
}

function markServerOnboardingCompleted() {
  state.serverOnboardingDone = true;
  try { localStorage.setItem(STORAGE_SERVER_ONBOARDING, '1'); } catch {}
  autoSave();
}

function buildAutoServerPreviewHtml(rawServerNum) {
  const prof = resolveServerProfile(rawServerNum);
  const autoDay = getAutoAllianceDuelDay(prof);

  if (!prof.hasServer) {
    return `
      <div class="space-y-2">
        <div class="flex items-center justify-between gap-2">
          <span class="text-xs font-bold text-slate-300">${escapeHtml(t('preview.emptyTitle'))}</span>
          <span class="mono-num text-xs font-bold px-2 py-0.5 rounded-full bg-white/[0.06] text-slate-300">${escapeHtml(t('preview.emptyDefault', { gen: prof.gen }))}</span>
        </div>
        <p class="text-xs sm:text-sm text-slate-300 leading-relaxed">
          ${t('preview.emptyDesc')}
        </p>
      </div>
    `;
  }

  return `
    <div class="space-y-2.5">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex items-center gap-2">
          <span class="mono-num text-sm font-extrabold px-2.5 py-0.5 rounded-full bg-accent text-[#050608]">${prof.gen}</span>
          <strong class="text-sm text-white">${escapeHtml(t('preview.stateLabel', { num: prof.serverNum }))}</strong>
        </div>
        <span class="mono-num text-xs font-bold px-2.5 py-0.5 rounded-full bg-black/50 border border-accent/35 text-accent-2">${escapeHtml(t('preview.ageLabel', { days: prof.ageDays, range: prof.ageRangeLabel }))}</span>
      </div>
      <div class="space-y-1.5">
        <span class="text-xs font-bold text-slate-300 block">${escapeHtml(t('preview.unlocksTitle'))}</span>
        <div class="flex flex-wrap gap-1.5">
          ${prof.unlocks.map((u, idx) => `<span class="unlock-chip ${idx === 0 ? 'is-accent' : ''}">✓ ${escapeHtml(u)}</span>`).join('')}
        </div>
      </div>
      <p class="text-xs text-slate-300 pt-1.5 border-t border-white/[0.08]">
        <strong class="text-accent-2">${escapeHtml(t('preview.todayUtc'))}</strong> ${escapeHtml(autoDay.stageLabel || autoDay.detailLabel)}
      </p>
      <p class="text-[11px] text-slate-400 leading-relaxed">
        ${t('preview.note')}
      </p>
    </div>
  `;
}

function openServerOnboarding(isEdit = false) {
  runtime.onboardingIsEdit = Boolean(isEdit);
  const inp = document.getElementById('ob-stateNum');
  if (inp) inp.value = state.stateNum || '';

  const skipBtn = document.getElementById('btn-ob-skip');
  if (skipBtn) {
    skipBtn.textContent = isEdit ? t('modals.obCloseNoEdit') : t('modals.obSkip');
  }

  renderOnboardingAutoPreview(state.stateNum || '');
  openModal('modal-onboarding');
}

function onOnboardingStateInput(val) {
  renderOnboardingAutoPreview(val);
}

function renderOnboardingAutoPreview(rawVal) {
  const box = document.getElementById('ob-auto-preview');
  if (!box) return;
  box.innerHTML = buildAutoServerPreviewHtml(rawVal);
}

function saveServerOnboarding() {
  const rawState = String(document.getElementById('ob-stateNum')?.value || '').trim();
  state.stateNum = rawState;
  markServerOnboardingCompleted();

  closeModal('modal-onboarding');
  renderServerTacticalStrip();
  renderAllianceDuelReminder();
  if (runtime.currentStep === 3) renderStep3All();
  showToast(t('toasts.serverSaved'), 'success');
}

function skipServerOnboarding() {
  markServerOnboardingCompleted();
  closeModal('modal-onboarding');
  renderServerTacticalStrip();
}

function renderServerTacticalStrip() {
  const wrap = document.getElementById('server-tactical-strip-wrap');
  if (!wrap) return;

  if (!hasServerOnboardingCompleted()) {
    wrap.classList.add('hidden');
    return;
  }

  wrap.classList.remove('hidden');

  const stateBadge = document.getElementById('strip-state-badge');
  const genBadge = document.getElementById('strip-gen-badge');
  const dayBadge = document.getElementById('strip-day-badge');
  const tipEl = document.getElementById('strip-gen-tip');

  const prof = getCurrentServerProfile();
  const autoDay = getAutoAllianceDuelDay(prof);

  if (stateBadge) {
    if (prof.hasServer) {
      stateBadge.textContent = `${t('strip.statePrefix')}${prof.serverNum}`;
      stateBadge.classList.remove('hidden');
    } else {
      stateBadge.textContent = '';
      stateBadge.classList.add('hidden');
    }
  }
  if (genBadge) {
    const daySuffix = t('duration.cDay');
    genBadge.textContent = prof.hasServer ? `${prof.gen} • ~${prof.ageDays}${daySuffix}` : prof.gen;
  }
  if (dayBadge) {
    dayBadge.textContent = autoDay.shortLabel;
  }
  if (tipEl) tipEl.textContent = prof.tip;

  updateUtcResetCountdown();
}

function updateUtcResetCountdown() {
  const el = document.getElementById('utc-reset-countdown');
  if (!el) return;
  const now = new Date();
  const utcDay = now.getUTCDay();
  if (runtime.lastUtcDay !== null && runtime.lastUtcDay !== utcDay) {
    runtime.lastUtcDay = utcDay;
    renderServerTacticalStrip();
    renderAllianceDuelReminder();
  } else {
    runtime.lastUtcDay = utcDay;
  }
  const nextUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1, 0, 0, 0);
  const diffSec = Math.max(0, Math.floor((nextUtc - now.getTime()) / 1000));
  const hh = String(Math.floor(diffSec / 3600)).padStart(2, '0');
  const mm = String(Math.floor((diffSec % 3600) / 60)).padStart(2, '0');
  const ss = String(diffSec % 60).padStart(2, '0');
  el.textContent = `${hh}:${mm}:${ss}`;
}

function startUtcResetTimer() {
  updateUtcResetCountdown();
  if (runtime.utcTimerId) clearInterval(runtime.utcTimerId);
  runtime.utcTimerId = setInterval(updateUtcResetCountdown, 1000);
}

// ---------------------------------------------------------------------
// 12. CAMP PROFILE MODAL & FOOTER MODALS
// ---------------------------------------------------------------------
function openCampModal() {
  runtime.modalTempBuffs = { ...state.tempBuffs };

  const setVal = (id, v) => { const el = document.getElementById(id); if (el) el.value = v; };
  setVal('m-batchSize', state.batchSize);
  setVal('m-batchHours', state.batchHours);
  setVal('m-batchMins', state.batchMins);
  setVal('m-commanderUid', state.commanderUid || '');
  setVal('m-stateNum', state.stateNum || '');
  const termsEl = document.getElementById('m-termsAccepted');
  if (termsEl) termsEl.checked = Boolean(state.termsAccepted);

  renderModalServerAutoPreview(state.stateNum || '');
  renderModalTempBuffs();
  openModal('modal-camp');
}

function onModalStateNumInput(val) {
  renderModalServerAutoPreview(val);
}

function renderModalServerAutoPreview(rawVal) {
  const box = document.getElementById('m-server-auto-preview');
  if (!box) return;
  box.innerHTML = buildAutoServerPreviewHtml(rawVal);
}

function renderModalTempBuffs() {
  const box = document.getElementById('m-temp-buffs');
  if (!box) return;
  const items = getTempBuffItems();
  box.innerHTML = items.map(it => `
    <button type="button" onclick="toggleModalBuff('${it.key}')" class="buff-pill ${runtime.modalTempBuffs[it.key] ? 'is-on' : ''}">
      ${runtime.modalTempBuffs[it.key] ? '✓ ' : ''}${escapeHtml(it.label)}
    </button>
  `).join('');
}

function toggleModalBuff(key) {
  runtime.modalTempBuffs[key] = !runtime.modalTempBuffs[key];
  renderModalTempBuffs();
}

function saveCampModal() {
  const getVal = id => document.getElementById(id)?.value ?? '';
  const size = Math.max(1, parseInt(getVal('m-batchSize'), 10) || 1);
  const hours = Math.max(0, Math.min(999, parseInt(getVal('m-batchHours'), 10) || 0));
  const mins = Math.max(0, Math.min(59, parseInt(getVal('m-batchMins'), 10) || 0));
  const terms = Boolean(document.getElementById('m-termsAccepted')?.checked);

  if (!terms) {
    showToast(t('toasts.needModalTerms'), 'info');
    return;
  }

  state.batchSize = size;
  state.batchHours = hours;
  state.batchMins = (hours === 0 && mins === 0) ? 1 : mins;
  state.commanderUid = String(getVal('m-commanderUid')).trim();
  state.stateNum = String(getVal('m-stateNum')).trim();
  state.tempBuffs = { ...runtime.modalTempBuffs };
  state.termsAccepted = true;
  state.campProfileSaved = true;
  markServerOnboardingCompleted();

  updateHeaderCampIndicator();
  renderServerTacticalStrip();
  renderAllianceDuelReminder();
  renderStepper();
  if (runtime.currentStep === 2) renderStep2NavBar();
  if (runtime.currentStep === 3) renderStep3All();
  if (runtime.currentStep === 4) renderResultsScreen();

  closeModal('modal-camp');
  showToast(t('toasts.campUpdated'), 'success');
}

function resetCampProfile() {
  try {
    localStorage.removeItem(STORAGE_STATE);
    localStorage.removeItem(STORAGE_SERVER_ONBOARDING);
  } catch {}
  state = createDefaultState();
  autoSave();
  updateHeaderCampIndicator();
  renderServerTacticalStrip();
  renderAllianceDuelReminder();
  closeModal('modal-camp');
  goToStep(1);
  showToast(t('toasts.campReset'), 'info');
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
  const header = sender
    ? t('copy.ideaFrom', { sender })
    : t('copy.ideaAnon');
  const text = `${header}\n${message}\n\nTactikOps | https://tactikops.pages.dev`;
  copyTextSafe(text, t('toasts.ideaCopied'));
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
  tEl.className = `pointer-events-auto glass-modal ${type === 'success' ? 'border-emerald-500/50' : 'border-accent/50'} rounded-2xl px-4 py-3 text-sm font-semibold text-white shadow-2xl`;
  tEl.textContent = msg;
  stack.appendChild(tEl);
  setTimeout(() => tEl.remove(), 3400);
}

window.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    const ob = document.getElementById('modal-onboarding');
    if (ob && !ob.classList.contains('hidden')) {
      skipServerOnboarding();
    }
    ['modal-camp', 'modal-about', 'modal-privacy', 'modal-contact'].forEach(closeModal);
  }
});

// ---------------------------------------------------------------------
// 13. INITIALIZATION
// ---------------------------------------------------------------------
window.addEventListener('DOMContentLoaded', () => {
  applyDocumentLanguage();
  resizeEmberCanvas();
  startEmberLoop();
  startUtcResetTimer();
  updateHeaderCampIndicator();
  renderUpcomingTools();
  renderAllianceDuelReminder();
  goToStep(1);

  if (!hasServerOnboardingCompleted()) {
    openServerOnboarding(false);
  } else {
    renderServerTacticalStrip();
  }
});
