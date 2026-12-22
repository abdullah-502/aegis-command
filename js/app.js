/* =====================================================================
   AEGIS COMMAND OS — FOCUSED TROOP CALCULATOR ENGINE (js/app.js)
   100% Verified Troop Calc • 5-Sec Camp Calibration • 3 Smart Modes
   Auto Upgrade vs Fresh Comparison • Locked Upcoming Modules
   ===================================================================== */
'use strict';

const {
  VERIFIED_SEASONAL_POINTS,
  TIER_BASE_TIME_WEIGHT,
  TROOP_TIERS,
  TROOP_EVENT_PRESETS,
  GAMES_CONFIG,
  LOCKED_MODULES,
  inferGenFromDistrict
} = window.AEGIS_DATA;

// ---------------------------------------------------------------------
// 1. PERSISTED STATE (localStorage with safe rehydration)
// ---------------------------------------------------------------------
const STORAGE_STATE = 'aegis_troop_v1_state';
const STORAGE_LEGACY = 'aegis_v8_state';

function createDefaultState() {
  return {
    stateNum: '402',
    allianceTag: 'KSA',
    manualGen: null,
    blurIndex: 1,

    // Operation & Unit Selection
    troopMode: 'new',        // 'new' | 'promote'
    troopClass: 'shielder',  // 'shielder' | 'ranger' | 'rider'
    troopTier: 'T9',         // 'T1'..'T10'
    promoteFromTier: 'T8',   // 'T1'..'T9'
    promoteToTier: 'T9',     // 'T2'..'T10'

    // 5-Second Camp Calibration (only 2 inputs from player's camp screen)
    batchSize: 1000,
    batchHours: 8,
    batchMins: 0,

    // Optional Temp Buff Toggles (ALL OFF by default)
    tempBuffs: {
      speed10: false,
      speed20: false,
      speed50: false,
      cap200: false
    },

    // Event Points (Verified Seasonal + Custom/VS/KOTS saved per event)
    troopEventPreset: 'seasonal',
    customEventConfig: {
      vs: { troopPts: '', speedupPtsPerMin: '' },
      kots: { troopPts: '', speedupPtsPerMin: '' },
      custom: { troopPts: '', speedupPtsPerMin: '' }
    },

    // 3 Smart Calculation Modes
    calcMode: 'by_count', // 'by_count' | 'by_speedups' | 'by_target_points'
    targetTroopCount: 10000,
    speedDays: 7,
    speedHours: 0,
    speedMins: 0,
    targetPoints: 500000
  };
}

function loadPersistedState() {
  const defaults = createDefaultState();
  try {
    const raw = localStorage.getItem(STORAGE_STATE);
    if (!raw) {
      // Optionally import district/alliance/batch from legacy state if present
      const legacyRaw = localStorage.getItem(STORAGE_LEGACY);
      if (legacyRaw) {
        const leg = JSON.parse(legacyRaw);
        return {
          ...defaults,
          stateNum: leg.stateNum ? String(leg.stateNum) : defaults.stateNum,
          allianceTag: leg.allianceTag ? String(leg.allianceTag) : defaults.allianceTag,
          manualGen: leg.manualGen || null
        };
      }
      return defaults;
    }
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
    // Sanitize critical numeric fields
    merged.batchSize = Math.max(1, parseInt(merged.batchSize, 10) || defaults.batchSize);
    merged.batchHours = Math.max(0, parseInt(merged.batchHours, 10) || 0);
    merged.batchMins = Math.max(0, Math.min(59, parseInt(merged.batchMins, 10) || 0));
    if (merged.batchHours === 0 && merged.batchMins === 0) merged.batchMins = 1;
    if (!TROOP_TIERS.includes(merged.troopTier)) merged.troopTier = 'T9';
    if (!TROOP_TIERS.includes(merged.promoteFromTier) || merged.promoteFromTier === 'T10') merged.promoteFromTier = 'T8';
    if (!TROOP_TIERS.includes(merged.promoteToTier) || getTierIndex(merged.promoteToTier) <= getTierIndex(merged.promoteFromTier)) {
      merged.promoteToTier = TROOP_TIERS[Math.min(9, getTierIndex(merged.promoteFromTier) + 1)];
    }
    if (!['by_count', 'by_speedups', 'by_target_points'].includes(merged.calcMode)) {
      merged.calcMode = 'by_count';
    }
    return merged;
  } catch {
    return defaults;
  }
}

const runtime = {
  blurModes: ['light', 'cinematic', 'deep'],
  blurLabels: { light: 'بلور: خفيف', cinematic: 'بلور: سينمائي', deep: 'بلور: عمق عالٍ' },
  soundOn: false,
  reducedMotion: window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  emberRafId: null,
  mouseTargetX: 0,
  mouseTargetY: 0,
  mouseX: 0,
  mouseY: 0,
  lastCalcSnapshot: null
};

let state = loadPersistedState();

function getTierIndex(tierId) {
  const idx = TROOP_TIERS.indexOf(tierId);
  return idx >= 0 ? idx : 0;
}

function autoSave() {
  try {
    localStorage.setItem(STORAGE_STATE, JSON.stringify(state));
    const dot = document.getElementById('autosave-dot');
    if (dot && window.gsap) {
      gsap.fromTo(dot, { scale: 1.65 }, { scale: 1, duration: 0.4, ease: 'power2.out' });
    }
  } catch {}
}

function resetAllSavedSession() {
  try { localStorage.removeItem(STORAGE_STATE); } catch {}
  state = createDefaultState();
  autoSave();
  applyBlurMode();
  syncQuickProfileInputs();
  renderAllCalculatorSections();
  playSfx('tick');
  showToast('تمت إعادة ضبط إعدادات الحاسبة للافتراضي.', 'info');
}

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
  if (days > 0) parts.push(`${days} يوم`);
  if (hours > 0) parts.push(`${hours} س`);
  if (mins > 0) parts.push(`${mins} د`);
  if (parts.length === 0) parts.push(secs > 0 ? `${secs} ث` : '0 د');
  return parts.join(' و ');
}

function formatDurationCompact(totalSeconds) {
  const s = Math.max(0, Math.round(Number(totalSeconds) || 0));
  const days = Math.floor(s / 86400);
  const hours = Math.floor((s % 86400) / 3600);
  const mins = Math.floor((s % 3600) / 60);
  if (days > 0) return `${days}ي ${hours}س ${mins}د`;
  if (hours > 0) return `${hours}س ${mins}د`;
  return `${mins}د`;
}

// ---------------------------------------------------------------------
// 2. WEB AUDIO TACTICAL MICRO-SFX (MUTED BY DEFAULT)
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
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);

    if (type === 'chime') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(587, t);
      osc.frequency.setValueAtTime(880, t + 0.08);
      gain.gain.setValueAtTime(0.04, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
      osc.start(t);
      osc.stop(t + 0.25);
    } else {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(540, t);
      osc.frequency.exponentialRampToValueAtTime(240, t + 0.04);
      gain.gain.setValueAtTime(0.032, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.045);
      osc.start(t);
      osc.stop(t + 0.05);
    }
  } catch {}
}

function toggleSound() {
  runtime.soundOn = !runtime.soundOn;
  document.getElementById('sound-svg-off')?.classList.toggle('hidden', runtime.soundOn);
  document.getElementById('sound-svg-on')?.classList.toggle('hidden', !runtime.soundOn);
  const btn = document.getElementById('sound-btn');
  if (btn) btn.setAttribute('aria-pressed', runtime.soundOn ? 'true' : 'false');
  if (runtime.soundOn) playSfx('chime');
  showToast(runtime.soundOn ? 'تم تفعيل المؤثرات الصوتية' : 'تم كتم المؤثرات الصوتية', 'info');
}

// ---------------------------------------------------------------------
// 3. AMBIENT EMBER CANVAS (COMMIT 024da2b AMBER/OBSIDIAN ATMOSPHERE)
// ---------------------------------------------------------------------
const emberCanvas = document.getElementById('ember-canvas');
const emberCtx = emberCanvas ? emberCanvas.getContext('2d') : null;
const studioWallEl = document.querySelector('.studio-wall');
let embers = [];

function resizeEmberCanvas() {
  if (!emberCanvas) return;
  emberCanvas.width = window.innerWidth;
  emberCanvas.height = window.innerHeight;
  const targetCount = window.innerWidth < 768 ? 14 : 30;
  if (embers.length > targetCount) {
    embers.length = targetCount;
  } else {
    while (embers.length < targetCount) {
      const z = 0.35 + Math.random() * 0.65;
      embers.push({
        x: Math.random() * emberCanvas.width,
        y: Math.random() * emberCanvas.height,
        z,
        r: (Math.random() * 1.5 + 0.55) * z,
        vy: -(Math.random() * 0.22 + 0.06) * z,
        vx: (Math.random() - 0.5) * 0.12 * z,
        alpha: Math.random() * 0.34 + 0.09,
        phase: Math.random() * Math.PI * 2,
        pulseSpeed: 0.0008 + Math.random() * 0.0014
      });
    }
  }
}

function startEmberLoop() {
  if (!emberCanvas || runtime.emberRafId || document.hidden) return;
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

window.addEventListener('pointermove', e => {
  if (e.pointerType !== 'mouse' || runtime.reducedMotion) return;
  runtime.mouseTargetX = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
  runtime.mouseTargetY = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
}, { passive: true });

window.addEventListener('resize', resizeEmberCanvas);

function animateEmbers(now = 0) {
  if (!emberCtx || document.hidden) { runtime.emberRafId = null; return; }
  const W = emberCanvas.width, H = emberCanvas.height;
  emberCtx.clearRect(0, 0, W, H);

  runtime.mouseX += (runtime.mouseTargetX - runtime.mouseX) * 0.045;
  runtime.mouseY += (runtime.mouseTargetY - runtime.mouseY) * 0.045;

  if (studioWallEl && !runtime.reducedMotion) {
    studioWallEl.style.transform = `translate3d(${(-runtime.mouseX * 12).toFixed(2)}px, ${(-runtime.mouseY * 9).toFixed(2)}px, 0)`;
  }

  for (const p of embers) {
    if (!runtime.reducedMotion) {
      p.y += p.vy;
      p.x += p.vx + Math.sin(now * 0.0005 + p.phase) * 0.06;
    }
    if (p.y < -12) { p.y = H + 12; p.x = Math.random() * W; }
    if (p.x < -12) p.x = W + 12;
    if (p.x > W + 12) p.x = -12;

    const px = p.x - runtime.mouseX * 22 * p.z;
    const py = p.y - runtime.mouseY * 15 * p.z;
    const twinkle = 0.65 + 0.35 * Math.sin(now * p.pulseSpeed + p.phase);
    const a = p.alpha * twinkle;

    emberCtx.beginPath();
    emberCtx.arc(px, py, p.r, 0, Math.PI * 2);
    emberCtx.fillStyle = `rgba(255,107,26,${a.toFixed(3)})`;
    emberCtx.fill();
  }

  if (!runtime.reducedMotion && !document.hidden) {
    runtime.emberRafId = requestAnimationFrame(animateEmbers);
  } else {
    runtime.emberRafId = null;
  }
}

// ---------------------------------------------------------------------
// 4. COMPACT QUICK SETUP BAR (DISTRICT + GEN + ALLIANCE)
// ---------------------------------------------------------------------
function getEffectiveGen() {
  return state.manualGen || inferGenFromDistrict(state.stateNum);
}

function syncQuickProfileInputs() {
  const distEl = document.getElementById('quick-district');
  const allEl = document.getElementById('quick-alliance');
  if (distEl) distEl.value = state.stateNum || '';
  if (allEl) allEl.value = state.allianceTag || '';
  renderGenPills();
}

function onQuickProfileChange(field, val) {
  state[field] = String(val || '').trim();
  if (field === 'stateNum') state.manualGen = null;
  autoSave();
  renderGenPills();
}

function setManualGen(gen) {
  state.manualGen = gen;
  autoSave();
  playSfx('tick');
  renderGenPills();
}

function renderGenPills() {
  const box = document.getElementById('gen-override-pills');
  if (!box) return;
  const gen = getEffectiveGen();
  box.innerHTML = ['G1', 'G2', 'G3', 'G4'].map(g => `
    <button type="button" onclick="setManualGen('${g}')" class="px-2.5 py-1 rounded-lg mono-num text-xs font-bold transition-all ${gen === g ? 'pill-amber-active' : 'bg-white/[0.05] text-slate-300 hover:text-white border border-white/10'}">${g}</button>
  `).join('');
}

// ---------------------------------------------------------------------
// 5. CORE TROOP CALCULATOR MATH ENGINE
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

  const capMultiplier = state.tempBuffs.cap200 ? 3 : 1; // +200% capacity => 3x batch size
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

  // VS / King of the Seas / Custom: zero guessed numbers
  const cfg = state.customEventConfig[presetId] || { troopPts: '', speedupPtsPerMin: '' };
  const rawTroop = String(cfg.troopPts ?? '').trim();
  const rawSpd = String(cfg.speedupPtsPerMin ?? '').trim();
  const troopPts = rawTroop !== '' && Number.isFinite(Number(rawTroop)) ? Math.max(0, Number(rawTroop)) : null;
  const speedupPtsPerMin = rawSpd !== '' && Number.isFinite(Number(rawSpd)) ? Math.max(0, Number(rawSpd)) : 0;

  // For auto-comparison in custom promote mode, if user entered net promote pts, estimate fresh pts via verified tier ratio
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
  let pointsReady = ev.hasTroopPts || ev.speedupPtsPerMin > 0;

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
    // by_target_points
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

  // Automatic Upgrade vs Fresh Training Comparison (for Promote Mode)
  let comparison = null;
  if (state.troopMode === 'promote') {
    const compareSec = totalSec > 0 ? totalSec : cal.effectiveBatchSec;
    const wFrom = TIER_BASE_TIME_WEIGHT[state.promoteFromTier] || 114;
    const wTo = TIER_BASE_TIME_WEIGHT[state.promoteToTier] || 146;
    const wPromo = Math.max(1, wTo - wFrom);
    // Relative fresh training time per troop scaled directly to player's calibrated promotion speed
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
// 6. UI RENDERERS & INTERACTIONS
// ---------------------------------------------------------------------
function setTroopMode(mode) {
  if (mode !== 'new' && mode !== 'promote') return;
  state.troopMode = mode;
  autoSave();
  playSfx('tick');
  renderOperationSwitcher();
  renderTierSelector();
  renderEventPointsPanel();
  updateResultsAndComparison();
}

function setTroopClass(cls) {
  state.troopClass = cls;
  autoSave();
  playSfx('tick');
  renderUnitClasses();
}

function setTroopTier(tier) {
  state.troopTier = tier;
  autoSave();
  playSfx('tick');
  renderTierSelector();
  renderEventPointsPanel();
  updateResultsAndComparison();
}

function setPromoteFrom(tier) {
  const fromIdx = getTierIndex(tier);
  if (fromIdx >= 9) return; // T10 cannot be promoted further here
  state.promoteFromTier = tier;
  if (getTierIndex(state.promoteToTier) <= fromIdx) {
    state.promoteToTier = TROOP_TIERS[fromIdx + 1];
  }
  autoSave();
  playSfx('tick');
  renderTierSelector();
  renderEventPointsPanel();
  updateResultsAndComparison();
}

function setPromoteTo(tier) {
  const toIdx = getTierIndex(tier);
  const fromIdx = getTierIndex(state.promoteFromTier);
  if (toIdx <= fromIdx) return;
  state.promoteToTier = tier;
  autoSave();
  playSfx('tick');
  renderTierSelector();
  renderEventPointsPanel();
  updateResultsAndComparison();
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
  updateResultsAndComparison();
}

function setCampField(field, val) {
  state[field] = val;
  const el = document.getElementById(`inp-${field}`);
  if (el) el.value = val;
  autoSave();
  playSfx('tick');
  updateCalibrationReadout();
  updateResultsAndComparison();
}

function toggleTempBuff(key) {
  state.tempBuffs[key] = !state.tempBuffs[key];
  autoSave();
  playSfx('tick');
  renderTempBuffs();
  updateCalibrationReadout();
  updateResultsAndComparison();
}

function setTroopEventPreset(presetId) {
  state.troopEventPreset = presetId;
  autoSave();
  playSfx('tick');
  renderEventPresets();
  renderEventPointsPanel();
  updateResultsAndComparison();
}

function onCustomEventInput(presetId, field, rawVal) {
  if (!state.customEventConfig[presetId]) {
    state.customEventConfig[presetId] = { troopPts: '', speedupPtsPerMin: '' };
  }
  state.customEventConfig[presetId][field] = rawVal;
  autoSave();
  updateResultsAndComparison();
}

function setCalcMode(mode) {
  state.calcMode = mode;
  autoSave();
  playSfx('tick');
  renderCalcModeTabs();
  renderCalcModeInputs();
  updateResultsAndComparison();
}

function addTroopCount(delta) {
  state.targetTroopCount = Math.max(0, (parseInt(state.targetTroopCount, 10) || 0) + delta);
  const el = document.getElementById('inp-targetTroopCount');
  if (el) el.value = state.targetTroopCount;
  autoSave();
  playSfx('tick');
  updateResultsAndComparison();
}

function clearTroopCount() {
  state.targetTroopCount = 0;
  const el = document.getElementById('inp-targetTroopCount');
  if (el) el.value = 0;
  autoSave();
  playSfx('tick');
  updateResultsAndComparison();
}

function onTroopCountInput(val) {
  state.targetTroopCount = Math.max(0, parseInt(val, 10) || 0);
  autoSave();
  updateResultsAndComparison();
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
  playSfx('tick');
  updateResultsAndComparison();
}

function onSpeedupInput(field, val) {
  const n = Math.max(0, parseInt(val, 10) || 0);
  state[field] = field === 'speedMins' ? Math.min(59, n) : field === 'speedHours' ? Math.min(23, n) : Math.min(999, n);
  autoSave();
  updateResultsAndComparison();
}

function addTargetPoints(delta) {
  state.targetPoints = Math.max(0, (parseInt(state.targetPoints, 10) || 0) + delta);
  const el = document.getElementById('inp-targetPoints');
  if (el) el.value = state.targetPoints;
  autoSave();
  playSfx('tick');
  updateResultsAndComparison();
}

function clearTargetPoints() {
  state.targetPoints = 0;
  const el = document.getElementById('inp-targetPoints');
  if (el) el.value = 0;
  autoSave();
  playSfx('tick');
  updateResultsAndComparison();
}

function onTargetPointsInput(val) {
  state.targetPoints = Math.max(0, parseInt(val, 10) || 0);
  autoSave();
  updateResultsAndComparison();
}

// --- Section Renderers ---

function renderOperationSwitcher() {
  const btnNew = document.getElementById('op-btn-new');
  const btnPro = document.getElementById('op-btn-promote');
  if (btnNew) btnNew.classList.toggle('is-active', state.troopMode === 'new');
  if (btnPro) btnPro.classList.toggle('is-active', state.troopMode === 'promote');
}

function renderUnitClasses() {
  const box = document.getElementById('unit-class-grid');
  if (!box) return;
  const classes = GAMES_CONFIG.beacon.troopClasses;
  box.innerHTML = classes.map(c => `
    <button type="button" onclick="setTroopClass('${c.id}')" class="unit-card text-center ${state.troopClass === c.id ? 'is-selected' : ''}">
      <div class="unit-img-wrap">
        <img src="${c.img}" alt="${escapeHtml(c.label)}" />
      </div>
      <div class="py-2 px-1.5">
        <strong class="text-sm text-white block leading-tight">${c.label}</strong>
        <span class="mono-num text-[11px] text-accent-2">${c.en}</span>
      </div>
    </button>
  `).join('');
}

function renderTierSelector() {
  const box = document.getElementById('tier-selector-container');
  if (!box) return;

  if (state.troopMode === 'new') {
    box.innerHTML = `
      <div class="flex items-center justify-between gap-2">
        <span class="text-sm font-bold text-slate-200">2) مستوى الجندي (T1 – T10)</span>
        <span class="mono-num text-xs font-bold text-accent-2">المختار: ${state.troopTier}</span>
      </div>
      <div class="grid grid-cols-5 sm:grid-cols-10 gap-1.5">
        ${TROOP_TIERS.map(t => `
          <button type="button" onclick="setTroopTier('${t}')" class="tier-btn mono-num ${state.troopTier === t ? 'is-active' : ''}">${t}</button>
        `).join('')}
      </div>
    `;
  } else {
    const fromIdx = getTierIndex(state.promoteFromTier);
    box.innerHTML = `
      <div class="p-3.5 rounded-2xl bg-accent-soft/60 border border-accent/35 space-y-3">
        <div class="flex items-center justify-between gap-2">
          <span class="text-sm font-extrabold text-white">2) اختر مسار الترقية</span>
          <span class="mono-num text-xs px-2.5 py-0.5 rounded-full bg-black/50 border border-accent/40 text-accent-2 font-bold">${state.promoteFromTier} ← ${state.promoteToTier}</span>
        </div>

        <div class="space-y-1.5">
          <span class="text-xs font-bold text-slate-300 block">من المستوى الحالي:</span>
          <div class="grid grid-cols-5 sm:grid-cols-9 gap-1.5">
            ${TROOP_TIERS.slice(0, 9).map(t => `
              <button type="button" onclick="setPromoteFrom('${t}')" class="tier-btn mono-num ${state.promoteFromTier === t ? 'is-active' : ''}">${t}</button>
            `).join('')}
          </div>
        </div>

        <div class="space-y-1.5">
          <span class="text-xs font-bold text-slate-300 block">إلى المستوى الهدف:</span>
          <div class="grid grid-cols-5 sm:grid-cols-9 gap-1.5">
            ${TROOP_TIERS.slice(1).map(t => {
              const disabled = getTierIndex(t) <= fromIdx;
              return `
                <button type="button" ${disabled ? 'disabled' : ''} onclick="setPromoteTo('${t}')" class="tier-btn mono-num ${state.promoteToTier === t ? 'is-active' : ''}">${t}</button>
              `;
            }).join('')}
          </div>
        </div>
      </div>
    `;
  }
}

function syncCampInputs() {
  const sEl = document.getElementById('inp-batchSize');
  const hEl = document.getElementById('inp-batchHours');
  const mEl = document.getElementById('inp-batchMins');
  if (sEl) sEl.value = state.batchSize;
  if (hEl) hEl.value = state.batchHours;
  if (mEl) mEl.value = state.batchMins;
  updateCalibrationReadout();
}

function renderTempBuffs() {
  const box = document.getElementById('temp-buffs-bar');
  const badge = document.getElementById('active-buffs-badge');
  if (!box) return;
  const items = [
    { key: 'speed10', label: 'سرعة +10%' },
    { key: 'speed20', label: 'سرعة +20%' },
    { key: 'speed50', label: 'سرعة +50%' },
    { key: 'cap200', label: 'سعة تدريب +200%' }
  ];
  box.innerHTML = items.map(it => `
    <button type="button" onclick="toggleTempBuff('${it.key}')" class="buff-pill ${state.tempBuffs[it.key] ? 'is-on' : ''}">
      ${state.tempBuffs[it.key] ? '✓ ' : ''}${it.label}
    </button>
  `).join('');

  if (badge) {
    const cal = getCampCalibration();
    const parts = [];
    if (cal.speedBuffPct > 0) parts.push(`سرعة +${cal.speedBuffPct}%`);
    if (cal.capMultiplier > 1) parts.push('سعة +200%');
    badge.textContent = parts.length ? `مفعّل: ${parts.join(' • ')}` : 'بدون بوفات مؤقتة';
    badge.className = parts.length ? 'text-xs font-bold text-accent-2' : 'text-xs text-slate-400';
  }
}

function updateCalibrationReadout() {
  const cal = getCampCalibration();
  const pill = document.getElementById('calibrated-speed-pill');
  const sum = document.getElementById('calibrated-batch-summary');
  if (pill) {
    pill.textContent = `السرعة: ${cal.effectiveSecPerTroop.toFixed(1)} ث/جندي`;
  }
  if (sum) {
    sum.textContent = `الدفعة الفعلية: ${fmtNum(cal.effectiveBatchSize)} جندي خلال ${formatDurationCompact(cal.effectiveBatchSec)}`;
  }
}

function renderEventPresets() {
  const box = document.getElementById('event-presets-grid');
  if (!box) return;
  box.innerHTML = TROOP_EVENT_PRESETS.map(p => {
    const active = state.troopEventPreset === p.id;
    return `
      <button type="button" onclick="setTroopEventPreset('${p.id}')" class="p-2.5 rounded-xl border text-right transition-all ${active ? 'pill-amber-active' : 'bg-white/[0.03] border-white/10 text-slate-200 hover:border-accent/50'}">
        <strong class="text-xs sm:text-sm block leading-snug">${p.title}</strong>
        <span class="text-[11px] block mt-0.5 ${active ? 'text-[#050608]/85 font-bold' : (p.verified ? 'text-emerald-300' : 'text-slate-400')}">${p.badge}</span>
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
      ? `فارق الترقية (${state.promoteFromTier} ← ${state.promoteToTier}): <strong class="mono-num text-white">${ev.toPts} − ${ev.fromPts} = ${ev.troopPts} نقطة/جندي</strong>`
      : `نقاط ${state.troopTier}: <strong class="mono-num text-white">${ev.troopPts} نقطة/جندي</strong>`;

    box.innerHTML = `
      <div class="p-3 rounded-xl bg-emerald-500/[0.08] border border-emerald-500/30 space-y-1.5">
        <p class="text-xs sm:text-sm text-emerald-200">${activeDetail}</p>
        <p class="mono-num text-[11px] text-emerald-300/85 leading-relaxed">
          T1=5 • T2=7 • T3=10 • T4=15 • T5=22 • T6=32 • T7=46 • T8=64 • T9=88 • T10=118
        </p>
      </div>
    `;
  } else {
    const cfg = state.customEventConfig[ev.preset.id] || { troopPts: '', speedupPtsPerMin: '' };
    const troopLabel = state.troopMode === 'promote'
      ? `نقاط الترقية الصافية للجندي (${state.promoteFromTier} ← ${state.promoteToTier})`
      : `نقاط الجندي الواحد (${state.troopTier})`;

    box.innerHTML = `
      <div class="p-3.5 rounded-xl bg-amber-500/[0.08] border border-amber-500/35 space-y-3">
        <p class="text-xs text-amber-200">
          لا نضع أرقاماً تخمينية لـ <strong>${ev.preset.title}</strong> — أدخل القيم من شاشة الفعالية في سيرفرك وسيتم حفظها تلقائياً.
        </p>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label for="inp-custom-troopPts" class="text-xs font-bold text-slate-200 block mb-1">${troopLabel}</label>
            <input id="inp-custom-troopPts" type="number" inputmode="decimal" min="0" placeholder="مثلاً: 118" value="${escapeHtml(cfg.troopPts)}" oninput="onCustomEventInput('${ev.preset.id}', 'troopPts', this.value)" class="aegis-input w-full rounded-xl px-3 py-2 mono-num text-center" />
          </div>
          <div>
            <label for="inp-custom-speedupPts" class="text-xs font-bold text-slate-200 block mb-1">نقاط دقيقة التسريع (اختياري)</label>
            <input id="inp-custom-speedupPts" type="number" inputmode="decimal" min="0" placeholder="0 (لأيام تسريع التدريب)" value="${escapeHtml(cfg.speedupPtsPerMin)}" oninput="onCustomEventInput('${ev.preset.id}', 'speedupPtsPerMin', this.value)" class="aegis-input w-full rounded-xl px-3 py-2 mono-num text-center" />
          </div>
        </div>
      </div>
    `;
  }
}

function renderCalcModeTabs() {
  ['by_count', 'by_speedups', 'by_target_points'].forEach(m => {
    const el = document.getElementById(`cmode-${m}`);
    if (el) el.classList.toggle('is-active', state.calcMode === m);
  });
}

function renderCalcModeInputs() {
  const box = document.getElementById('calc-mode-input-area');
  if (!box) return;

  if (state.calcMode === 'by_count') {
    box.innerHTML = `
      <div class="space-y-3">
        <label for="inp-targetTroopCount" class="text-sm font-bold text-white block">كم جندياً تريد ${state.troopMode === 'promote' ? 'ترقيته' : 'تدريبه'}؟</label>
        <input id="inp-targetTroopCount" type="number" inputmode="numeric" min="0" value="${state.targetTroopCount}" oninput="onTroopCountInput(this.value)" class="aegis-input w-full rounded-xl px-4 py-3 mono-num text-xl font-extrabold text-center" />
        <div class="flex flex-wrap gap-1.5">
          <button type="button" onclick="addTroopCount(1000)" class="quick-chip mono-num">+1K</button>
          <button type="button" onclick="addTroopCount(5000)" class="quick-chip mono-num">+5K</button>
          <button type="button" onclick="addTroopCount(10000)" class="quick-chip mono-num">+10K</button>
          <button type="button" onclick="addTroopCount(50000)" class="quick-chip mono-num">+50K</button>
          <button type="button" onclick="clearTroopCount()" class="quick-chip quick-chip-clear mr-auto">مسح</button>
        </div>
      </div>
    `;
  } else if (state.calcMode === 'by_speedups') {
    box.innerHTML = `
      <div class="space-y-3">
        <span class="text-sm font-bold text-white block">كم رصيد التسريعات المتاح لديك؟</span>
        <div class="grid grid-cols-3 gap-2">
          <div>
            <label for="inp-speedDays" class="text-xs text-slate-300 block mb-1">أيام</label>
            <input id="inp-speedDays" type="number" inputmode="numeric" min="0" max="999" value="${state.speedDays}" oninput="onSpeedupInput('speedDays', this.value)" class="aegis-input w-full rounded-xl px-2 py-2.5 mono-num text-lg font-extrabold text-center" />
          </div>
          <div>
            <label for="inp-speedHours" class="text-xs text-slate-300 block mb-1">ساعات</label>
            <input id="inp-speedHours" type="number" inputmode="numeric" min="0" max="23" value="${state.speedHours}" oninput="onSpeedupInput('speedHours', this.value)" class="aegis-input w-full rounded-xl px-2 py-2.5 mono-num text-lg font-extrabold text-center" />
          </div>
          <div>
            <label for="inp-speedMins" class="text-xs text-slate-300 block mb-1">دقائق</label>
            <input id="inp-speedMins" type="number" inputmode="numeric" min="0" max="59" value="${state.speedMins}" oninput="onSpeedupInput('speedMins', this.value)" class="aegis-input w-full rounded-xl px-2 py-2.5 mono-num text-lg font-extrabold text-center" />
          </div>
        </div>
        <div class="flex flex-wrap gap-1.5">
          <button type="button" onclick="setSpeedupPreset(1)" class="quick-chip">1 يوم</button>
          <button type="button" onclick="setSpeedupPreset(3)" class="quick-chip">3 أيام</button>
          <button type="button" onclick="setSpeedupPreset(7)" class="quick-chip">7 أيام</button>
          <button type="button" onclick="setSpeedupPreset(14)" class="quick-chip">14 يوم</button>
          <button type="button" onclick="setSpeedupPreset(0)" class="quick-chip quick-chip-clear mr-auto">مسح</button>
        </div>
      </div>
    `;
  } else {
    box.innerHTML = `
      <div class="space-y-3">
        <label for="inp-targetPoints" class="text-sm font-bold text-white block">ما هو هدف نقاط الصندوق المطلوب؟</label>
        <input id="inp-targetPoints" type="number" inputmode="numeric" min="0" value="${state.targetPoints}" oninput="onTargetPointsInput(this.value)" class="aegis-input w-full rounded-xl px-4 py-3 mono-num text-xl font-extrabold text-center" />
        <div class="flex flex-wrap gap-1.5">
          <button type="button" onclick="addTargetPoints(50000)" class="quick-chip mono-num">+50K</button>
          <button type="button" onclick="addTargetPoints(100000)" class="quick-chip mono-num">+100K</button>
          <button type="button" onclick="addTargetPoints(250000)" class="quick-chip mono-num">+250K</button>
          <button type="button" onclick="addTargetPoints(500000)" class="quick-chip mono-num">+500K</button>
          <button type="button" onclick="clearTargetPoints()" class="quick-chip quick-chip-clear mr-auto">مسح</button>
        </div>
      </div>
    `;
  }
}

function updateResultsAndComparison() {
  const r = computeCalculation();
  const resBox = document.getElementById('calc-results-area');
  const cmpBox = document.getElementById('auto-compare-card');
  if (!resBox) return;

  const opLabel = state.troopMode === 'promote'
    ? `ترقية ${state.promoteFromTier} ← ${state.promoteToTier}`
    : `تدريب ${state.troopTier} جديد`;

  const batchesRounded = Math.ceil(r.batches);
  const batchesExact = r.batches.toFixed(1);

  const missingPtsBanner = !r.pointsReady
    ? `<div class="p-3 rounded-xl bg-amber-500/12 border border-amber-500/40 text-xs sm:text-sm text-amber-200">
         أدخل <strong>نقاط الجندي</strong> في خانة «${r.ev.preset.title}» أعلاه لحساب النقاط بدقة 100% بدون تخمين.
       </div>`
    : '';

  const ptsBreakdown = (r.pointsReady && r.ev.speedupPtsPerMin > 0)
    ? `<p class="text-xs text-slate-300 mt-1">نقاط الجنود: <span class="mono-num text-white">${fmtNum(r.troopPointsTotal)}</span> + تسريعات: <span class="mono-num text-accent-2">${fmtNum(r.speedupPointsTotal)}</span></p>`
    : '';

  // Primary KPI adapts cleanly to the active mode
  let primaryTitle = 'إجمالي النقاط المتوقعة';
  let primaryValue = r.pointsReady ? fmtNum(r.totalPoints) : '—';
  let primarySub = `${opLabel} • ${r.ev.preset.title}`;

  if (r.mode === 'by_speedups') {
    primaryTitle = state.troopMode === 'promote' ? 'الجنود الذين ستتم ترقيتهم' : 'الجنود الناتجون بالضبط';
    primaryValue = `${fmtNum(r.troops)} جندي`;
    primarySub = r.pointsReady
      ? `إجمالي النقاط: ${fmtNum(r.totalPoints)} نقطة`
      : 'أدخل نقاط الفعالية لحساب النقاط';
  } else if (r.mode === 'by_target_points') {
    primaryTitle = 'أقل عدد جنود مطلوب للهدف';
    primaryValue = r.pointsReady ? `${fmtNum(r.troops)} جندي` : '—';
    primarySub = r.pointsReady
      ? `يحقق ${fmtNum(r.totalPoints)} نقطة بدون هدر دقيقة واحدة`
      : 'أدخل نقاط الفعالية لحساب أقل عدد مطلوب';
  }

  resBox.innerHTML = `
    ${missingPtsBanner}
    <div class="kpi-tile kpi-tile-accent">
      <div class="flex items-center justify-between gap-2">
        <span class="text-xs sm:text-sm font-bold text-accent-2">${primaryTitle}</span>
        <span class="mono-num text-xs px-2 py-0.5 rounded-md bg-black/45 text-slate-200">${opLabel}</span>
      </div>
      <p class="mono-num text-3xl sm:text-4xl font-extrabold text-white mt-1.5 tracking-tight">${primaryValue}</p>
      <p class="text-xs sm:text-sm text-slate-200 mt-1">${primarySub}</p>
      ${ptsBreakdown}
    </div>

    <div class="grid grid-cols-2 gap-3">
      <div class="kpi-tile">
        <span class="text-xs text-slate-400 block">${r.mode === 'by_speedups' ? 'النقاط المحصودة' : 'الوقت / التسريعات المطلوبة'}</span>
        <strong class="mono-num text-base sm:text-lg font-extrabold text-white mt-1 block">
          ${r.mode === 'by_speedups' ? (r.pointsReady ? fmtNum(r.totalPoints) : '—') : formatDurationAr(r.totalSec)}
        </strong>
        <span class="text-[11px] text-slate-400 mono-num block mt-0.5">
          ${r.mode === 'by_speedups' ? `متبقي غير مستخدم: ${formatDurationCompact(r.unusedSec)}` : `${fmtNum(Math.ceil(r.totalSec / 60))} دقيقة تسريع`}
        </span>
      </div>

      <div class="kpi-tile">
        <span class="text-xs text-slate-400 block">عدد الدفعات</span>
        <strong class="mono-num text-base sm:text-lg font-extrabold text-white mt-1 block">${fmtNum(batchesRounded)} دفعة</strong>
        <span class="text-[11px] text-slate-400 mono-num block mt-0.5">دقيق: ${batchesExact} × ${fmtNum(r.cal.effectiveBatchSize)} جندي</span>
      </div>
    </div>

    <!-- Pre-Start Timing Card -->
    <div class="p-3.5 rounded-2xl bg-white/[0.03] border border-white/[0.09] flex items-start gap-3">
      <div class="w-9 h-9 rounded-xl bg-accent-soft border border-accent/35 flex items-center justify-center shrink-0 text-accent-2 font-bold">⏱</div>
      <div class="text-xs sm:text-sm leading-relaxed text-slate-200">
        <strong class="text-white block">توقيت البدء المسبق للدفعة الواحدة:</strong>
        ابدأ دفعة واحدة (<span class="mono-num text-accent-2 font-bold">${fmtNum(r.cal.effectiveBatchSize)}</span> جندي) قبل دخول يوم الفعالية بـ
        <strong class="mono-num text-white">${formatDurationAr(r.cal.effectiveBatchSec)}</strong>
        لتنتهي جاهزة للاستلام فور التصفير بدون صرف أي تسريع عليها.
      </div>
    </div>
  `;

  // Auto-Comparison Card (Promote vs Fresh Training — Zero Extra Clicks)
  if (cmpBox) {
    if (r.comparison) {
      const c = r.comparison;
      const pctText = c.pointsReady
        ? `${c.pctDiff >= 0 ? '+' : ''}${c.pctDiff.toFixed(0)}%`
        : '—';
      const verdict = !c.pointsReady
        ? `أدخل نقاط الفعالية لمقارنة النقاط/ساعة؛ التدريب الجديد يضيف +${fmtNum(c.freshTroops)} جندي جديد لجيشك.`
        : c.pctDiff >= 0
          ? `ترقية ${state.promoteFromTier} ← ${state.promoteToTier} تمنحك نقاطاً أعلى لكل ساعة تسريع (${pctText})، بينما تدريب ${state.promoteToTier} الجديد يزيد حجم جيشك بـ +${fmtNum(c.freshTroops)} جندي.`
          : `تدريب ${state.promoteToTier} الجديد يتفوق في النقاط وحجم الجيش معاً (+${fmtNum(c.freshTroops)} جندي).`;

      cmpBox.classList.remove('hidden');
      cmpBox.innerHTML = `
        <div class="p-4 rounded-2xl bg-gradient-to-b from-orange-500/[0.11] to-black/60 border border-accent/40 space-y-3">
          <div class="flex items-center justify-between gap-2">
            <h3 class="text-sm font-extrabold text-white">مقارنة تلقائية: الترقية مقابل التدريب الجديد</h3>
            <span class="mono-num text-[11px] px-2 py-0.5 rounded-full bg-black/50 text-accent-2 border border-accent/30">بنفس الوقت (${formatDurationCompact(c.compareSec)})</span>
          </div>

          <div class="grid grid-cols-2 gap-2.5 text-xs">
            <div class="p-3 rounded-xl bg-black/45 border border-accent/45 space-y-1">
              <strong class="text-accent-2 block">ترقية ${state.promoteFromTier} ← ${state.promoteToTier}</strong>
              <p class="text-slate-300">نقاط/ساعة: <strong class="mono-num text-white">${c.pointsReady ? fmtNum(c.promoPtsPerHour) : '—'}</strong></p>
              <p class="text-slate-300">إجمالي النقاط: <strong class="mono-num text-white">${c.pointsReady ? fmtNum(c.promoTotalPts) : '—'}</strong></p>
              <p class="text-slate-300">العدد المُرقّى: <strong class="mono-num text-white">${fmtNum(c.promoTroops)}</strong></p>
              <p class="text-slate-400">زيادة حجم الجيش: <strong class="mono-num text-amber-200">+0</strong> (ترقية قوة)</p>
            </div>

            <div class="p-3 rounded-xl bg-black/45 border border-white/15 space-y-1">
              <strong class="text-white block">تدريب ${state.promoteToTier} جديد</strong>
              <p class="text-slate-300">نقاط/ساعة: <strong class="mono-num text-white">${c.pointsReady ? fmtNum(c.freshPtsPerHour) : '—'}</strong></p>
              <p class="text-slate-300">إجمالي النقاط: <strong class="mono-num text-white">${c.pointsReady ? fmtNum(c.freshTotalPts) : '—'}</strong></p>
              <p class="text-slate-300">العدد الجديد: <strong class="mono-num text-white">${fmtNum(c.freshTroops)}</strong></p>
              <p class="text-emerald-300">زيادة حجم الجيش: <strong class="mono-num">+${fmtNum(c.freshTroops)}</strong></p>
            </div>
          </div>

          <p class="text-xs sm:text-sm text-slate-100 bg-black/45 rounded-xl px-3 py-2 border border-white/[0.08] leading-relaxed">
            <strong class="text-accent-2">الخلاصة:</strong> ${verdict}
          </p>
        </div>
      `;
    } else {
      cmpBox.classList.add('hidden');
      cmpBox.innerHTML = '';
    }
  }
}

// ---------------------------------------------------------------------
// 7. ONE-CLICK DISCORD / ALLIANCE COPY SUMMARY
// ---------------------------------------------------------------------
function copyTroopSummary() {
  const r = runtime.lastCalcSnapshot || computeCalculation();
  const unitObj = GAMES_CONFIG.beacon.troopClasses.find(u => u.id === state.troopClass) || GAMES_CONFIG.beacon.troopClasses[0];
  const opText = state.troopMode === 'promote'
    ? `ترقية (${state.promoteFromTier} → ${state.promoteToTier})`
    : `تدريب جديد (${state.troopTier})`;
  const modeNames = {
    by_count: 'حسب عدد الجنود',
    by_speedups: 'حسب رصيد التسريعات',
    by_target_points: 'حسب هدف نقاط الصندوق'
  };
  const headerTag = state.allianceTag ? `[${state.allianceTag}] ` : '';
  const distTag = state.stateNum ? `مقاطعة #${state.stateNum} • ${getEffectiveGen()}` : getEffectiveGen();

  const lines = [
    `🔥 ملخص حاسبة الجنود — ${headerTag}منارة النجاة (${distTag})`,
    `• العملية: ${opText} | النوع: ${unitObj.label}`,
    `• الفعالية: ${r.ev.preset.title} | الوضع: ${modeNames[r.mode]}`,
    `• العدد: ${fmtNum(r.troops)} جندي (${Math.ceil(r.batches)} دفعة × ${fmtNum(r.cal.effectiveBatchSize)})`,
    `• الوقت / التسريعات: ${formatDurationAr(r.totalSec)} (${fmtNum(Math.ceil(r.totalSec / 60))} دقيقة)`,
    `• إجمالي النقاط: ${r.pointsReady ? fmtNum(r.totalPoints) + ' نقطة' : 'غير محددة'}`,
    `• البدء المسبق لدفعة واحدة: قبل ${formatDurationAr(r.cal.effectiveBatchSec)}`,
    '— AEGIS COMMAND'
  ];

  copyTextSafe(lines.join('\n'), 'تم نسخ ملخص الحسبة جاهزاً للصق في ديسكورد أو شات التحالف!');
}

function copyTextSafe(text, msg) {
  if (navigator.clipboard && window.isSecureContext) {
    navigator.clipboard.writeText(text)
      .then(() => { playSfx('chime'); showToast(msg, 'success'); })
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
  playSfx('chime');
  showToast(msg, 'success');
}

// ---------------------------------------------------------------------
// 8. LOCKED UPCOMING MODULES ("قريباً")
// ---------------------------------------------------------------------
function notifyComingSoon(name) {
  playSfx('tick');
  showToast(`قريباً — «${name}» قيد التدقيق لضمان دقة 100%`, 'info');
}

function renderLockedModules() {
  const grid = document.getElementById('locked-modules-grid');
  if (!grid) return;
  grid.innerHTML = LOCKED_MODULES.map(m => `
    <article role="button" tabindex="0" aria-disabled="true" onclick="notifyComingSoon('${escapeHtml(m.title)}')" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();notifyComingSoon('${escapeHtml(m.title)}');}" class="locked-card p-4 flex flex-col justify-between gap-3">
      <div class="flex items-center justify-between gap-2">
        <span class="mono-num text-[11px] text-slate-400">${m.tag}</span>
        <span class="soon-badge">🔒 قريباً</span>
      </div>
      ${m.thumb
        ? `<img src="${m.thumb}" alt="${escapeHtml(m.title)}" class="locked-thumb" />`
        : `<div class="h-[104px] rounded-xl bg-black/45 border border-white/[0.06] flex items-center justify-center text-accent-2/70 text-sm font-bold">قيد التدقيق 100%</div>`
      }
      <div>
        <h3 class="font-display text-sm sm:text-base font-bold text-slate-100">${m.title}</h3>
        <p class="text-xs text-slate-400 mt-1 leading-relaxed">${m.subtitle}</p>
      </div>
    </article>
  `).join('');
}

// ---------------------------------------------------------------------
// 9. MODALS, BLUR, TOAST & INIT
// ---------------------------------------------------------------------
function applyBlurMode() {
  const mode = runtime.blurModes[state.blurIndex] || 'cinematic';
  document.body.setAttribute('data-blur', mode);
  const lbl = document.getElementById('blur-mode-label');
  if (lbl) lbl.textContent = runtime.blurLabels[mode];
}

function cycleBlurMode() {
  state.blurIndex = (state.blurIndex + 1) % runtime.blurModes.length;
  autoSave();
  applyBlurMode();
  playSfx('tick');
}

function openModal(id) {
  const el = document.getElementById(id);
  if (!el) return;
  el.classList.remove('hidden');
  el.classList.add('flex');
  const box = el.querySelector('.glass-modal');
  if (box && window.gsap && !runtime.reducedMotion) {
    gsap.fromTo(box, { opacity: 0, scale: 0.95, y: 12 }, { opacity: 1, scale: 1, y: 0, duration: 0.35, ease: 'back.out(1.4)' });
  }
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
  const t = document.createElement('div');
  t.className = `pointer-events-auto glass-modal ${type === 'success' ? 'border-emerald-500/50' : 'border-accent/50'} rounded-2xl px-4 py-3 text-xs sm:text-sm font-semibold text-white shadow-2xl`;
  t.textContent = msg;
  stack.appendChild(t);
  if (window.gsap) gsap.fromTo(t, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.28 });
  setTimeout(() => t.remove(), 3600);
}

window.addEventListener('keydown', e => {
  if (e.key === 'Escape') closeModal('pricing-modal');
});

function renderAllCalculatorSections() {
  renderOperationSwitcher();
  renderUnitClasses();
  renderTierSelector();
  syncCampInputs();
  renderTempBuffs();
  renderEventPresets();
  renderEventPointsPanel();
  renderCalcModeTabs();
  renderCalcModeInputs();
  updateResultsAndComparison();
  renderLockedModules();
}

window.addEventListener('DOMContentLoaded', () => {
  resizeEmberCanvas();
  startEmberLoop();
  applyBlurMode();
  syncQuickProfileInputs();
  renderAllCalculatorSections();
});
