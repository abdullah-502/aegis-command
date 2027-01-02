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
  STUDIO_AUDIO_CONFIG,
  STUDIO_UNITS,
  STUDIO_CHAPTERS,
  OFFICIAL_EVENTS,
  GLOBAL_EVENT_RULES,
  SERVER_COHORT_PRESETS,
  ALLIANCE_TIMERS,
  DEFAULT_DUEL_START_WEEKDAY,
  EVENT_SCORING_PROFILES,
  NON_WEEKLY_EVENTS,
  SPEED_PRESETS,
  HERO_COMBAT_TIERS,
  WEEKDAYS_AR,
  WEEKDAYS_EN,
  MINISTRY_BUFF_PCT,
  HERO_GENERATIONS,
  DUEL_DAY_OPTIONS,
  TACTICAL_SVGS,
  VERIFIED_SEASONAL_POINTS,
  T9_VERIFIED_BASE_TIME_SEC,
  TIER_BASE_TIME_WEIGHT,
  TROOP_TIERS,
  TROOP_CLASSES,
  CALC_MODES,
  TROOP_EVENT_PRESETS,
  UPCOMING_TOOLS,
  sanitizePromotionTiers,
  deduceTrainingSpeed,
  computeAdditiveTime,
  computeTrainingPlan,
  resolveCalibrationAndSpeed,
  resolveEventPoints,
  getUtcDayStartMs,
  resolveDistrictProfile,
  resolveGenFromServerAge,
  getTrackedAllianceDuelDay,
  getFilteredAllianceDuelStages,
  computeServerEpochFromStartDate,
  getVerificationBadge,
  formatOffsetLabel,
  getServerClockInfo,
  computeAllianceLeviathanTrap,
  computeNextPirateSiege,
  resolveCohortDuelSchedule,
  getDuelRealStatus,
  getSafeDuelDecision,
  getDuelDecisionForDay,
  computeT9Breakeven,
  evaluateLeviathanJoiners,
  compareGarrisonDefenders,
  parseQuickCommand,
  computeNextLeviathanTrap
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
const STORAGE_QUICK_MODE = 'tactikops_quick_mode_v1';
const STORAGE_LAST_TOOL = 'tactikops_last_tool_v1';
const MAX_SAVED_PLANS = 5;

function isQuickModeEnabled() {
  try {
    return localStorage.getItem(STORAGE_QUICK_MODE) === '1';
  } catch {
    return false;
  }
}

function saveLastTool(tool) {
  if (!['troops', 'topup', 'pro', 'war'].includes(tool)) return;
  try {
    localStorage.setItem(STORAGE_LAST_TOOL, tool);
  } catch {}
}

function getSafeLastTool() {
  let saved = 'troops';
  try {
    const raw = localStorage.getItem(STORAGE_LAST_TOOL);
    if (['troops', 'topup', 'pro', 'war'].includes(raw)) saved = raw;
  } catch {}
  // Strictly respect ?lab=topup/war/pro QA locks when Quick Mode opens last tool
  if (saved === 'war') {
    const ok = Boolean(window.TACTIKOPS_WAR && typeof window.TACTIKOPS_WAR.isQaUnlocked === 'function' && window.TACTIKOPS_WAR.isQaUnlocked());
    return ok ? 'war' : 'troops';
  }
  if (saved === 'pro') {
    const ok = Boolean(window.TACTIKOPS_PRO && typeof window.TACTIKOPS_PRO.isQaUnlocked === 'function' && window.TACTIKOPS_PRO.isQaUnlocked());
    return ok ? 'pro' : 'troops';
  }
  if (saved === 'topup') {
    const ok = Boolean(window.TACTIKOPS_TOPUP && typeof window.TACTIKOPS_TOPUP.isQaUnlocked === 'function' && window.TACTIKOPS_TOPUP.isQaUnlocked());
    return ok ? 'topup' : 'troops';
  }
  return 'troops';
}

function isShowcaseUrlParam() {
  try {
    return new URLSearchParams(window.location.search).get('view') === 'showcase';
  } catch {
    return false;
  }
}

function updateShowcaseUrlParam(isShowcase) {
  try {
    const url = new URL(window.location.href);
    if (isShowcase) {
      if (url.searchParams.get('view') === 'showcase') return;
      url.searchParams.set('view', 'showcase');
    } else {
      if (!url.searchParams.has('view')) return;
      url.searchParams.delete('view');
    }
    const qs = url.searchParams.toString();
    const clean = url.pathname + (qs ? `?${qs}` : '') + url.hash;
    window.history.replaceState(null, '', clean);
  } catch {}
}

function syncQuickModeBtnUi() {
  const isShowcase = runtime.viewMode === 'lobby';
  const btn = document.getElementById('header-quick-mode-btn');
  const lbl = document.getElementById('header-showcase-label');
  if (btn) {
    btn.classList.toggle('is-active', isShowcase);
    btn.setAttribute('aria-pressed', String(isShowcase));
  }
  if (lbl) {
    lbl.textContent = isShowcase ? t('header.backToHubBtn') : t('header.showcaseBtn');
  }
}

function toggleShowcaseView() {
  playUiCue('click');
  if (runtime.viewMode === 'lobby') {
    returnToCommandHub();
  } else {
    openShowcaseView(true);
  }
}

function toggleQuickMode() {
  toggleShowcaseView();
}

function exitBentoQuickHud() {
  openShowcaseView(true);
}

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
    currentSpeedBuffPct: 120,
    trainingSpeedupHours: 24,
    generalSpeedupHours: 0,
    stateNum: '41',
    heroGen: '',
    serverAgeDays: '',
    serverStartDate: '',
    serverCohortId: 'cohort_41',
    serverOffsetHours: ALLIANCE_TIMERS ? ALLIANCE_TIMERS.serverOffsetHours : 0,
    confirmedEvents: {},
    allianceTimers: {
      allianceTag: ALLIANCE_TIMERS ? ALLIANCE_TIMERS.allianceTag : '[RIP]',
      serverLabel: ALLIANCE_TIMERS ? ALLIANCE_TIMERS.serverLabel : '#41',
      leviathanTrap: {
        anchorDate: ALLIANCE_TIMERS ? ALLIANCE_TIMERS.leviathanTrap.anchorDate : '2027-01-02',
        serverTime: ALLIANCE_TIMERS ? ALLIANCE_TIMERS.leviathanTrap.serverTime : '19:00:00',
        cadenceCalendarDays: 2,
        durationMin: 30,
        verification: 'verified'
      },
      pirateSiege: {
        weekday: ALLIANCE_TIMERS ? ALLIANCE_TIMERS.pirateSiege.weekday : 3,
        serverTime: ALLIANCE_TIMERS ? ALLIANCE_TIMERS.pirateSiege.serverTime : '20:00:00',
        waves: 20,
        verification: 'needs_confirm'
      }
    },
    duelStartWeekday: DEFAULT_DUEL_START_WEEKDAY,
    duelDayAnchorValue: null,
    duelDayAnchorUtc: null,
    activeNonWeeklyEvent: 'supreme_sea_king',
    seaKingDay: 4,
    combatCheckerMode: 'trap',
    trapJoinerSelection: ['Noah', 'Adrian', 'Edith', 'Aoi'],
    garrisonA: { battleTech: 120, hero: 145, heroGear: 95 },
    garrisonB: { battleTech: 110, hero: 138, heroGear: 88 },
    bentoTankHours: 24,
    bentoTankMode: 'speedups',
    bentoTrapAnchorUtc: null,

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

    calcMode: 'by_speedups',
    targetTroopCount: 10000,
    speedDays: 1,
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
    merged.stateNum = String(merged.stateNum ?? '').replace(/\D/g, '').slice(0, 8);
    if (!['', 'G1', 'G2', 'G3', 'G4'].includes(merged.heroGen)) merged.heroGen = '';
    merged.serverAgeDays = String(merged.serverAgeDays || '').replace(/\D/g, '').slice(0, 4);
    const validCohorts = (SERVER_COHORT_PRESETS || []).map(c => c.id);
    if (!validCohorts.includes(merged.serverCohortId)) merged.serverCohortId = 'cohort_41';
    const parsedOffset = Number(merged.serverOffsetHours);
    merged.serverOffsetHours = Number.isFinite(parsedOffset)
      ? Math.max(-12, Math.min(14, Math.round(parsedOffset * 2) / 2))
      : 0;
    const cleanConfirmed = {};
    if (p.confirmedEvents && typeof p.confirmedEvents === 'object') {
      for (const k of Object.keys(p.confirmedEvents)) {
        if (/^[a-z0-9_]{2,40}$/i.test(k) && p.confirmedEvents[k]) {
          cleanConfirmed[k] = String(p.confirmedEvents[k]).slice(0, 40);
        }
      }
    }
    merged.confirmedEvents = cleanConfirmed;
    const rawAt = (p.allianceTimers && typeof p.allianceTimers === 'object') ? p.allianceTimers : {};
    const defAt = defaults.allianceTimers;
    const rawLt = (rawAt.leviathanTrap && typeof rawAt.leviathanTrap === 'object') ? rawAt.leviathanTrap : {};
    const rawPs = (rawAt.pirateSiege && typeof rawAt.pirateSiege === 'object') ? rawAt.pirateSiege : {};
    merged.allianceTimers = {
      allianceTag: String(rawAt.allianceTag ?? defAt.allianceTag).trim().slice(0, 16) || defAt.allianceTag,
      serverLabel: String(rawAt.serverLabel ?? defAt.serverLabel).trim().slice(0, 12) || defAt.serverLabel,
      leviathanTrap: {
        anchorDate: /^\d{4}-\d{2}-\d{2}$/.test(String(rawLt.anchorDate || '')) ? String(rawLt.anchorDate) : defAt.leviathanTrap.anchorDate,
        serverTime: /^\d{1,2}:\d{2}(?::\d{2})?$/.test(String(rawLt.serverTime || '')) ? String(rawLt.serverTime) : defAt.leviathanTrap.serverTime,
        cadenceCalendarDays: Math.max(1, Math.min(7, parseInt(rawLt.cadenceCalendarDays, 10) || 2)),
        durationMin: Math.max(5, Math.min(180, parseInt(rawLt.durationMin, 10) || 30)),
        verification: ['verified', 'expected', 'needs_confirm'].includes(rawLt.verification) ? rawLt.verification : 'verified'
      },
      pirateSiege: {
        weekday: Number.isInteger(Number(rawPs.weekday)) ? (((Number(rawPs.weekday) % 7) + 7) % 7) : defAt.pirateSiege.weekday,
        serverTime: /^\d{1,2}:\d{2}(?::\d{2})?$/.test(String(rawPs.serverTime || '')) ? String(rawPs.serverTime) : defAt.pirateSiege.serverTime,
        waves: 20,
        verification: ['verified', 'expected', 'needs_confirm'].includes(rawPs.verification) ? rawPs.verification : 'needs_confirm'
      }
    };
    const parsedStartDow = Number(merged.duelStartWeekday);
    merged.duelStartWeekday = Number.isInteger(parsedStartDow) && parsedStartDow >= 0 && parsedStartDow <= 6
      ? parsedStartDow
      : DEFAULT_DUEL_START_WEEKDAY;
    const validNonWeekly = (NON_WEEKLY_EVENTS || []).map(e => e.id);
    if (!validNonWeekly.includes(merged.activeNonWeeklyEvent)) merged.activeNonWeeklyEvent = 'supreme_sea_king';
    const parsedSkDay = parseInt(merged.seaKingDay, 10);
    merged.seaKingDay = Number.isInteger(parsedSkDay) && parsedSkDay >= 1 && parsedSkDay <= 7 ? parsedSkDay : 4;
    if (!['trap', 'defense'].includes(merged.combatCheckerMode)) merged.combatCheckerMode = 'trap';
    if (!Array.isArray(merged.trapJoinerSelection)) merged.trapJoinerSelection = ['Noah', 'Adrian', 'Edith', 'Aoi'];
    const sanitizeGar = (g, defG) => ({
      battleTech: Math.max(0, Math.min(99999, Number(g?.battleTech ?? defG.battleTech) || 0)),
      hero: Math.max(0, Math.min(99999, Number(g?.hero ?? defG.hero) || 0)),
      heroGear: Math.max(0, Math.min(99999, Number(g?.heroGear ?? defG.heroGear) || 0))
    });
    merged.garrisonA = sanitizeGar(p.garrisonA, defaults.garrisonA);
    merged.garrisonB = sanitizeGar(p.garrisonB, defaults.garrisonB);
    const parsedTrainH = Number(merged.trainingSpeedupHours);
    merged.trainingSpeedupHours = Number.isFinite(parsedTrainH) ? Math.max(0, Math.min(8760, parsedTrainH)) : 24;
    const parsedGenH = Number(merged.generalSpeedupHours);
    merged.generalSpeedupHours = Number.isFinite(parsedGenH) ? Math.max(0, Math.min(8760, parsedGenH)) : 0;
    const parsedTankH = Number(merged.bentoTankHours);
    merged.bentoTankHours = Number.isFinite(parsedTankH) ? Math.max(0, Math.min(8760, parsedTankH)) : 24;
    if (!['speedups', 'troops'].includes(merged.bentoTankMode)) merged.bentoTankMode = 'speedups';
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
  viewMode: 'bento', // 'bento' (default /) | 'lobby' (?view=showcase) | 'workspace'
  bentoTimersEditOpen: false,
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
  confirmTimerId: null,
  unitFilter: 'all',
  inspectUnitId: null,
  inspectTier: 'T9',
  megaMenuOpen: false,
  megaPreviewIndex: 0,
  audioPopoverOpen: false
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
  renderLiveStudioCalc();
  renderUnitGallery();
  renderOpsChapter();
  if (runtime.viewMode === 'bento') {
    renderBentoHud();
  }
  syncQuickModeBtnUi();
  syncAudioStudioUi();
  if (runtime.megaMenuOpen) {
    renderMegaMenu();
  }
  const inspModal = document.getElementById('modal-unit-inspector');
  if (inspModal && !inspModal.classList.contains('hidden') && runtime.inspectUnitId) {
    renderUnitInspectorModal();
  }

  if (runtime.currentStep === 1) renderStep1Cards();
  if (runtime.currentStep === 2) renderStep2All();
  if (runtime.currentStep >= 3) renderResultsScreen();
  renderStep3All();
  renderAdvancedUnitsGrid();
  renderDecisionServerControls();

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
  saveLastTool(activeTool);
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
  if (window.TACTIKOPS_STAGE && typeof window.TACTIKOPS_STAGE.setLockedChapter === 'function') {
    const toolVistaMap = { troops: 1, topup: 2, pro: 3, war: 3 };
    window.TACTIKOPS_STAGE.setLockedChapter(toolVistaMap[activeTool] ?? 1);
  }
  if (window.TACTIKOPS_MOTION) {
    requestAnimationFrame(() => window.TACTIKOPS_MOTION.updateSlidingPill());
  }

  window.scrollTo({ top: 0, behavior: runtime.reducedMotion ? 'auto' : 'smooth' });
}

// ---------------------------------------------------------------------
// 1C. v20 STUDIO EDITION: WEBGL STAGE, SPLIT-PANEL CHAPTERS,
//     UNIT INSPECTOR SIMULATOR, EDITORIAL MEGAMENU & AUDIO STUDIO
// ---------------------------------------------------------------------
function playUiCue(kind) {
  const aud = window.TACTIKOPS_AUDIO;
  if (!aud) return;
  if (kind === 'whoosh') aud.playWhoosh();
  else if (kind === 'hover') aud.playHover();
  else aud.playClick();
}

function getCohortDuelContext(nowDate = new Date()) {
  const tracked = getCurrentTrackedDuelDay();
  const realStatus = resolveCohortDuelSchedule(
    state.serverCohortId || 'cohort_41',
    {
      tracked,
      startWeekday: state.duelStartWeekday,
      serverOffsetHours: state.serverOffsetHours,
      confirmedEvents: state.confirmedEvents
    },
    nowDate,
    getLang()
  );
  const effectiveDay = tracked.configured
    ? tracked.day
    : (realStatus.isActive && realStatus.day !== null ? realStatus.day : 0);
  const decision = getSafeDuelDecision(effectiveDay, realStatus.verification, getLang());
  return { tracked, realStatus, decision };
}

function getEffectiveEventVerification(eventId, baseVerification) {
  if (state.confirmedEvents && state.confirmedEvents[eventId]) {
    return 'verified';
  }
  return baseVerification || 'needs_confirm';
}

function confirmEventLocal(eventId) {
  if (!eventId) return;
  playUiCue('click');
  if (!state.confirmedEvents || typeof state.confirmedEvents !== 'object') {
    state.confirmedEvents = {};
  }
  state.confirmedEvents[eventId] = new Date().toISOString();
  autoSave();
  renderServerTacticalStrip();
  renderOpsChapter();
  if (runtime.viewMode === 'bento') renderBentoHud();
  showToast(t('v24.confirmToast'), 'success');
}

function unconfirmEventLocal(eventId) {
  if (!eventId || !state.confirmedEvents) return;
  playUiCue('click');
  delete state.confirmedEvents[eventId];
  autoSave();
  renderServerTacticalStrip();
  renderOpsChapter();
  if (runtime.viewMode === 'bento') renderBentoHud();
  showToast(t('v24.unconfirmToast'), 'info');
}

function setServerCohort(cohortId) {
  const preset = (SERVER_COHORT_PRESETS || []).find(p => p.id === cohortId);
  if (!preset) return;
  playUiCue('click');
  state.serverCohortId = preset.id;
  if (preset.id === 'cohort_41') {
    if (!state.stateNum) state.stateNum = '41';
    if (state.allianceTimers && !state.allianceTimers.serverLabel) {
      state.allianceTimers.serverLabel = '#41';
    }
  }
  autoSave();
  renderServerTacticalStrip();
  renderOpsChapter();
  if (runtime.viewMode === 'bento') renderBentoHud();
}

function setServerOffsetHours(rawVal) {
  const n = Number(rawVal);
  if (!Number.isFinite(n)) return;
  state.serverOffsetHours = Math.max(-12, Math.min(14, Math.round(n * 2) / 2));
  autoSave();
  updateUtcResetCountdown();
  renderServerTacticalStrip();
  if (runtime.viewMode === 'bento') renderBentoHud();
}

function toggleBentoTimerEditor() {
  playUiCue('click');
  runtime.bentoTimersEditOpen = !runtime.bentoTimersEditOpen;
  if (runtime.viewMode === 'bento') renderBentoHud();
}

function updateAllianceTimerField(section, field, rawVal) {
  if (!state.allianceTimers) state.allianceTimers = createDefaultState().allianceTimers;
  if (section === 'meta') {
    if (field === 'allianceTag') {
      state.allianceTimers.allianceTag = String(rawVal || '').trim().slice(0, 16) || '[RIP]';
    } else if (field === 'serverLabel') {
      state.allianceTimers.serverLabel = String(rawVal || '').trim().slice(0, 12) || '#41';
      const digits = state.allianceTimers.serverLabel.replace(/\D/g, '').slice(0, 8);
      if (digits) state.stateNum = digits;
    }
  } else if (section === 'trap') {
    if (field === 'anchorDate' && /^\d{4}-\d{2}-\d{2}$/.test(String(rawVal || ''))) {
      state.allianceTimers.leviathanTrap.anchorDate = String(rawVal);
    } else if (field === 'serverTime') {
      const clean = String(rawVal || '').trim();
      if (/^\d{1,2}:\d{2}(?::\d{2})?$/.test(clean)) {
        state.allianceTimers.leviathanTrap.serverTime = clean.length === 5 ? `${clean}:00` : clean;
      }
    }
  } else if (section === 'pirates') {
    if (field === 'weekday') {
      const d = parseInt(rawVal, 10);
      if (Number.isInteger(d) && d >= 0 && d <= 6) {
        state.allianceTimers.pirateSiege.weekday = d;
      }
    } else if (field === 'serverTime') {
      const clean = String(rawVal || '').trim();
      if (/^\d{1,2}:\d{2}(?::\d{2})?$/.test(clean)) {
        state.allianceTimers.pirateSiege.serverTime = clean.length === 5 ? `${clean}:00` : clean;
      }
    }
  }
  autoSave();
  updateUtcResetCountdown();
}

function initHeroMediaSlot() {
  if (window.TACTIKOPS_STAGE && typeof window.TACTIKOPS_STAGE.onChapterChange === 'function') {
    window.TACTIKOPS_STAGE.onChapterChange(idx => {
      syncChapterRail(idx);
    });
  }
}

function initSpatialParallaxAndCanvas() {
  // Handled cleanly by js/stage.js (Vanilla WebGL + CSS WebP Fallback)
  syncChapterRail(0);
}

function syncChapterRail(activeIdx) {
  const buttons = document.querySelectorAll('#studio-chapter-rail .rail-dot-btn');
  buttons.forEach(btn => {
    const idx = Number(btn.getAttribute('data-rail-ch'));
    btn.classList.toggle('is-active', idx === activeIdx);
  });
}

function scrollToStudioChapter(idx) {
  const chapters = STUDIO_CHAPTERS || [];
  const target = chapters[idx] || chapters[0];
  if (!target) return;
  playUiCue('whoosh');

  if (runtime.viewMode !== 'lobby') {
    openShowcaseView(false, true);
  }

  if (window.TACTIKOPS_STAGE && typeof window.TACTIKOPS_STAGE.setChapter === 'function') {
    window.TACTIKOPS_STAGE.setChapter(target.index);
  }
  syncChapterRail(target.index);

  const el = document.getElementById(target.id);
  if (el) {
    const y = Math.max(0, el.getBoundingClientRect().top + window.scrollY - 56);
    window.scrollTo({ top: y, behavior: runtime.reducedMotion ? 'auto' : 'smooth' });
  }
}

function openBentoQuickHud(updateUrl = true) {
  toggleMegaMenu(false);
  runtime.viewMode = 'bento';
  const chaptersView = document.getElementById('studio-chapters-view');
  const rail = document.getElementById('studio-chapter-rail');
  const ws = document.getElementById('workspace-view');
  const bento = document.getElementById('bento-hud-view');
  if (chaptersView) chaptersView.classList.add('hidden');
  if (rail) rail.classList.add('hidden');
  if (ws) ws.classList.add('hidden');
  if (bento) bento.classList.remove('hidden');
  if (window.TACTIKOPS_WAR && typeof window.TACTIKOPS_WAR.setActive === 'function') {
    window.TACTIKOPS_WAR.setActive(false);
  }
  if (window.TACTIKOPS_STAGE && typeof window.TACTIKOPS_STAGE.setCalmDashboardMode === 'function') {
    window.TACTIKOPS_STAGE.setCalmDashboardMode();
  }
  if (updateUrl) {
    updateShowcaseUrlParam(false);
  }
  syncQuickModeBtnUi();
  renderBentoHud();
  updateUtcResetCountdown();
  window.scrollTo({ top: 0, behavior: runtime.reducedMotion ? 'auto' : 'smooth' });
}

function returnToCommandHub(updateUrl = true) {
  playUiCue('click');
  openBentoQuickHud(updateUrl);
}

function enterToolFromDiorama(tool) {
  playUiCue('whoosh');
  toggleMegaMenu(false);
  runtime.viewMode = 'workspace';
  const chaptersView = document.getElementById('studio-chapters-view');
  const rail = document.getElementById('studio-chapter-rail');
  const ws = document.getElementById('workspace-view');
  const bento = document.getElementById('bento-hud-view');
  if (chaptersView) chaptersView.classList.add('hidden');
  if (rail) rail.classList.add('hidden');
  if (bento) bento.classList.add('hidden');
  if (ws) ws.classList.remove('hidden');
  if (window.TACTIKOPS_STAGE && typeof window.TACTIKOPS_STAGE.setCalmDashboardMode === 'function') {
    window.TACTIKOPS_STAGE.setCalmDashboardMode();
  }
  syncQuickModeBtnUi();
  switchActiveTool(tool || 'troops');
}

function openShowcaseView(scrollTop = true, updateUrl = true) {
  playUiCue('whoosh');
  toggleMegaMenu(false);
  runtime.viewMode = 'lobby';
  const chaptersView = document.getElementById('studio-chapters-view');
  const rail = document.getElementById('studio-chapter-rail');
  const ws = document.getElementById('workspace-view');
  const bento = document.getElementById('bento-hud-view');
  if (ws) ws.classList.add('hidden');
  if (bento) bento.classList.add('hidden');
  if (chaptersView) chaptersView.classList.remove('hidden');
  if (rail) rail.classList.remove('hidden');
  if (window.TACTIKOPS_WAR && typeof window.TACTIKOPS_WAR.setActive === 'function') {
    window.TACTIKOPS_WAR.setActive(false);
  }
  if (window.TACTIKOPS_STAGE && typeof window.TACTIKOPS_STAGE.enableShowcaseStage === 'function') {
    window.TACTIKOPS_STAGE.enableShowcaseStage();
    window.TACTIKOPS_STAGE.setLockedChapter(null);
  }
  if (updateUrl) {
    updateShowcaseUrlParam(true);
  }
  syncQuickModeBtnUi();
  syncSpatialHotspotsStatus();
  renderServerTacticalStrip();
  renderLiveStudioCalc();
  renderUnitGallery();
  renderOpsChapter();
  if (scrollTop) {
    window.scrollTo({ top: 0, behavior: runtime.reducedMotion ? 'auto' : 'smooth' });
  }
}

function returnToSpatialLobby(scrollTop = true) {
  openShowcaseView(scrollTop, true);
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
  playUiCue('click');
  renderDecisionServerControls();
  renderServerTacticalStrip();
  openModal('modal-decision-drawer');
}

function syncSpatialHotspotsStatus() {
  const warUnlocked = Boolean(window.TACTIKOPS_WAR && typeof window.TACTIKOPS_WAR.isQaUnlocked === 'function' && window.TACTIKOPS_WAR.isQaUnlocked());
  const proUnlocked = Boolean(window.TACTIKOPS_PRO && typeof window.TACTIKOPS_PRO.isQaUnlocked === 'function' && window.TACTIKOPS_PRO.isQaUnlocked());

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
  renderOpsChapter();
  if (runtime.megaMenuOpen) renderMegaMenu();
}

// --- CHAPTER 02: LIVE SPLIT-PANEL TRAINING CALCULATOR ---
function renderLiveStudioCalc() {
  const shell = document.getElementById('studio-live-calc');
  if (!shell) return;

  const isPromo = state.troopMode === 'promote';
  const btnNew = document.getElementById('live-op-new');
  const btnPromo = document.getElementById('live-op-promote');
  if (btnNew) btnNew.classList.toggle('is-active', !isPromo);
  if (btnPromo) btnPromo.classList.toggle('is-active', isPromo);

  // Unit class pills
  const unitHost = document.getElementById('live-unit-pills');
  if (unitHost) {
    unitHost.innerHTML = TROOP_CLASSES.map(u => {
      const active = state.troopClass === u.id;
      return `
        <button type="button" onclick="setLiveCalcUnit('${u.id}')" class="mode-tab-btn text-xs py-2 ${active ? 'is-active' : ''}">
          ${escapeHtml(L(u.label))}
        </button>
      `;
    }).join('');
  }

  // Tier pills T5..T10
  const simTiers = ['T5', 'T6', 'T7', 'T8', 'T9', 'T10'];
  const activeTier = isPromo ? state.promoteToTier : state.troopTier;
  const tierGrid = document.getElementById('live-tier-grid');
  if (tierGrid) {
    tierGrid.innerHTML = simTiers.map(tr => {
      const active = activeTier === tr;
      return `<button type="button" onclick="setLiveCalcTier('${tr}')" class="studio-tier-btn ${active ? 'is-active' : ''}">${tr}</button>`;
    }).join('');
  }

  // Sync slider & input
  const speedSlider = document.getElementById('live-speed-slider');
  if (speedSlider) {
    speedSlider.value = String(Math.max(0, Math.min(400, Math.round(state.currentSpeedBuffPct || 0))));
  }
  const countInp = document.getElementById('live-troops-input');
  if (countInp && document.activeElement !== countInp) {
    countInp.value = String(Math.max(0, Math.floor(Number(state.targetTroopCount) || 0)));
  }

  // Compute exact math using shared pure engine (by_count mode on live console)
  // On the live split console, when user hasn't enabled a custom barracks override, derive time directly
  // from verified tier base time (T9=131s) via Additive Denominator Law so tier & speed slider respond live!
  const snap = computeTrainingPlan({ ...state, calcMode: 'by_count' });
  const cal = snap.cal;
  const ev = snap.ev;

  let liveTotalSec = snap.totalSec;
  if (!cal.isBarracksCalibrated) {
    const wTarget = TIER_BASE_TIME_WEIGHT[cal.targetTier] || T9_VERIFIED_BASE_TIME_SEC;
    const wFrom = TIER_BASE_TIME_WEIGHT[cal.fromTier] || 103;
    const liveBaseSec = isPromo ? Math.max(1, wTarget - wFrom) : wTarget;
    const liveEffSecPerTroop = computeAdditiveTime(
      liveBaseSec,
      cal.currentSpeedBuffPct,
      cal.ministryBuffPct,
      cal.tempOrderBuffPct
    );
    liveTotalSec = snap.troops * liveEffSecPerTroop;
  }

  const denomBadge = document.getElementById('live-calc-denom-badge');
  if (denomBadge) {
    const tierLabel = isPromo ? `${cal.fromTier}→${cal.toTier}` : cal.targetTier;
    denomBadge.textContent = `${cal.actualDenom.toFixed(2)}x • ${tierLabel}`;
  }
  const tierPtsPill = document.getElementById('live-tier-pts-pill');
  if (tierPtsPill) {
    const tierLabel = isPromo ? `${cal.fromTier}→${cal.toTier}` : cal.targetTier;
    tierPtsPill.innerHTML = `<span dir="ltr">${escapeHtml(tierLabel)} = ${ev.troopPts}</span> ${getLang() === 'en' ? 'pts' : 'نقطة'}`;
  }
  const speedReadout = document.getElementById('live-speed-readout');
  if (speedReadout) {
    speedReadout.textContent = `+${Math.round(cal.currentSpeedBuffPct)}% (${cal.baseDenom.toFixed(2)}x)`;
  }

  // Zero-Typing Speed Presets (+50% / +120% / +200% / +280%)
  const presetsHost = document.getElementById('live-speed-presets');
  if (presetsHost && Array.isArray(SPEED_PRESETS)) {
    const curRound = Math.round(cal.currentSpeedBuffPct);
    presetsHost.innerHTML = SPEED_PRESETS.map(p => `
      <button type="button" onclick="onLiveSpeedSlider(${p.pct})" class="quick-chip mono-num text-center ${curRound === p.pct ? 'is-active' : ''}">
        ${escapeHtml(getLang() === 'en' ? p.en : p.ar)}
      </button>
    `).join('');
  }

  // Live T9 (131s) Breakeven 1-line Verdict
  const beLine = document.getElementById('live-t9-breakeven-line');
  if (beLine && typeof computeT9Breakeven === 'function') {
    const be = computeT9Breakeven(cal.currentSpeedBuffPct);
    beLine.textContent = `${be.verdictLine} (${be.exampleLine})`;
  }

  // Sync Server Age Auto-Gen badge
  const ageInp = document.getElementById('live-server-age');
  if (ageInp && document.activeElement !== ageInp) {
    ageInp.value = state.serverAgeDays || '';
  }
  const ageGenBadge = document.getElementById('live-server-age-gen');
  if (ageGenBadge) {
    const effGen = state.heroGen || (state.serverAgeDays ? resolveGenFromServerAge(Number(state.serverAgeDays)) : 'G1–G4');
    ageGenBadge.textContent = effGen;
  }

  const outPts = document.getElementById('live-out-points');
  const outTime = document.getElementById('live-out-time');
  const outTroops = document.getElementById('live-out-troops');
  const outBatches = document.getElementById('live-out-batches');

  if (outPts) outPts.textContent = snap.pointsReady ? fmtNum(snap.totalPoints) : '--';
  if (outTime) {
    outTime.textContent = formatDurationCompact(liveTotalSec);
    outTime.setAttribute('dir', getLang() === 'en' ? 'ltr' : 'rtl');
  }
  if (outTroops) outTroops.textContent = fmtNum(snap.troops);
  if (outBatches) outBatches.textContent = `${Math.ceil(snap.batches)}`;

  const minBtn = document.getElementById('live-ministry-btn');
  if (minBtn) {
    minBtn.classList.toggle('is-active', Boolean(state.tempBuffs.ministry50));
    minBtn.style.borderColor = state.tempBuffs.ministry50 ? 'var(--accent)' : '';
    minBtn.style.color = state.tempBuffs.ministry50 ? 'var(--accent-hi)' : '';
  }
  const minLine = document.getElementById('live-ministry-save-line');
  if (minLine && snap.ministryComparison) {
    const mc = snap.ministryComparison;
    minLine.textContent = `${mc.withoutDenom.toFixed(2)}x → ${mc.withDenom.toFixed(2)}x (-${mc.realTimeSavedPct.toFixed(1)}%)`;
  }
}

function setLiveCalcOp(op) {
  playUiCue('click');
  state.troopMode = op === 'promote' ? 'promote' : 'new';
  autoSave();
  renderLiveStudioCalc();
}

function setLiveCalcUnit(unitId) {
  playUiCue('click');
  state.troopClass = unitId;
  autoSave();
  renderLiveStudioCalc();
}

function setLiveCalcTier(tier) {
  playUiCue('click');
  if (state.troopMode === 'promote') {
    const idx = getTierIndex(tier);
    state.promoteToTier = tier;
    state.promoteFromTier = TROOP_TIERS[Math.max(0, idx - 1)];
  } else {
    state.troopTier = tier;
  }
  autoSave();
  renderLiveStudioCalc();
}

function onLiveSpeedSlider(val) {
  const n = Math.max(0, Math.min(5000, Number(val) || 0));
  state.currentSpeedBuffPct = n;
  autoSave();
  renderLiveStudioCalc();
}

function setLiveTroopCount(count) {
  playUiCue('click');
  state.targetTroopCount = Math.max(0, Math.floor(Number(count) || 0));
  const inp = document.getElementById('live-troops-input');
  if (inp) inp.value = String(state.targetTroopCount);
  autoSave();
  renderLiveStudioCalc();
}

function onLiveTroopCountInput(raw) {
  const cleaned = String(raw || '').replace(/[^\d]/g, '').slice(0, 8);
  state.targetTroopCount = Math.max(0, parseInt(cleaned, 10) || 0);
  autoSave();
  renderLiveStudioCalc();
}

function toggleLiveMinistryBuff() {
  playUiCue('click');
  state.tempBuffs.ministry50 = !state.tempBuffs.ministry50;
  autoSave();
  renderLiveStudioCalc();
  if (runtime.viewMode === 'bento') renderBentoHud();
}

function applyLiveBarracksDeduction() {
  const defVal = parseFloat(normalizeDigits(document.getElementById('live-barracks-def')?.value || ''));
  const actVal = parseFloat(normalizeDigits(document.getElementById('live-barracks-act')?.value || ''));
  if (!Number.isFinite(defVal) || !Number.isFinite(actVal) || defVal <= 0 || actVal <= 0 || actVal > defVal) {
    showToast(getLang() === 'en' ? 'Enter valid default & actual seconds (default >= actual).' : 'أدخل وقتي الثكنة بالثواني (الافتراضي ≥ الفعلي).', 'info');
    return;
  }
  const res = deduceTrainingSpeed(defVal, actVal);
  state.currentSpeedBuffPct = res.speedPct;
  state.batchConfigured = true;
  autoSave();
  renderLiveStudioCalc();
  if (runtime.viewMode === 'bento') renderBentoHud();
  showToast(
    getLang() === 'en'
      ? `Deduced training speed: +${res.speedPct}%`
      : `تم استنتاج سرعة التدريب: +${res.speedPct}%`,
    'success'
  );
}

function onServerAgeAutoGenInput(rawVal) {
  const cleaned = normalizeDigits(rawVal).replace(/[^\d]/g, '').slice(0, 4);
  state.serverAgeDays = cleaned;
  if (cleaned) {
    state.heroGen = resolveGenFromServerAge(parseInt(cleaned, 10));
  }
  autoSave();
  renderLiveStudioCalc();
  renderServerTacticalStrip();
  renderOpsChapter();
  if (runtime.viewMode === 'bento') renderBentoHud();
}

function setDuelStartWeekday(rawVal) {
  const d = parseInt(rawVal, 10);
  if (!Number.isInteger(d) || d < 0 || d > 6) return;
  state.duelStartWeekday = d;
  autoSave();
  renderServerTacticalStrip();
  renderOpsChapter();
  if (runtime.viewMode === 'bento') renderBentoHud();
}

function setActiveNonWeeklyEvent(eventId) {
  playUiCue('click');
  state.activeNonWeeklyEvent = eventId;
  if (eventId === 'supreme_sea_king') {
    state.troopEventPreset = 'kots';
  }
  autoSave();
  renderOpsNonWeeklyAndCombat();
  if (runtime.viewMode === 'bento') renderBentoHud();
}

function setSeaKingDay(dayNum) {
  playUiCue('click');
  const d = Math.max(1, Math.min(7, parseInt(dayNum, 10) || 4));
  state.seaKingDay = d;
  state.activeNonWeeklyEvent = 'supreme_sea_king';
  state.troopEventPreset = 'kots';
  autoSave();
  renderOpsNonWeeklyAndCombat();
  renderLiveStudioCalc();
  if (runtime.viewMode === 'bento') renderBentoHud();
}

function setCombatCheckerMode(mode) {
  playUiCue('click');
  state.combatCheckerMode = mode === 'defense' ? 'defense' : 'trap';
  autoSave();
  renderOpsNonWeeklyAndCombat();
}

function toggleTrapJoinerHero(heroName) {
  playUiCue('click');
  const list = Array.isArray(state.trapJoinerSelection) ? [...state.trapJoinerSelection] : [];
  const idx = list.indexOf(heroName);
  if (idx >= 0) list.splice(idx, 1);
  else list.push(heroName);
  state.trapJoinerSelection = list;
  autoSave();
  renderOpsNonWeeklyAndCombat();
}

function onGarrisonInput(side, field, rawVal) {
  const target = side === 'B' ? 'garrisonB' : 'garrisonA';
  if (!state[target]) state[target] = { battleTech: 0, hero: 0, heroGear: 0 };
  const n = parseFloat(normalizeDigits(rawVal).replace(/[^0-9.]/g, ''));
  state[target][field] = Number.isFinite(n) ? Math.max(0, Math.min(99999, n)) : 0;
  autoSave();
  renderOpsNonWeeklyAndCombat();
}

function renderOpsNonWeeklyAndCombat() {
  const bar = document.getElementById('ops-nonweekly-bar');
  const detail = document.getElementById('ops-nonweekly-detail');
  const combatHost = document.getElementById('ops-combat-checker-panel');
  const tabTrap = document.getElementById('combat-tab-trap');
  const tabDef = document.getElementById('combat-tab-defense');
  const isEn = getLang() === 'en';

  if (bar && Array.isArray(NON_WEEKLY_EVENTS)) {
    bar.innerHTML = NON_WEEKLY_EVENTS.map(ev => {
      const active = state.activeNonWeeklyEvent === ev.id;
      return `
        <button type="button" onclick="setActiveNonWeeklyEvent('${ev.id}')" class="war-chip ${active ? 'is-active' : ''}">
          ${escapeHtml(L(ev.name))}
        </button>
      `;
    }).join('');
  }

  if (detail && Array.isArray(NON_WEEKLY_EVENTS)) {
    const cur = NON_WEEKLY_EVENTS.find(e => e.id === state.activeNonWeeklyEvent) || NON_WEEKLY_EVENTS[0];
    const effVer = getEffectiveEventVerification(cur.id, cur.verification);
    const badge = getVerificationBadge(effVer);
    const isLocallyConfirmed = Boolean(state.confirmedEvents && state.confirmedEvents[cur.id]);
    const confirmChipHtml = effVer === 'needs_confirm'
      ? `<button type="button" onclick="confirmEventLocal('${cur.id}')" class="bento-confirm-chip">${escapeHtml(t('v24.confirmNowChip'))}</button>`
      : (isLocallyConfirmed
          ? `<button type="button" onclick="unconfirmEventLocal('${cur.id}')" class="bento-confirm-chip is-confirmed">${escapeHtml(t('v24.confirmedChip'))}</button>`
          : '');
    const be = computeT9Breakeven(state.currentSpeedBuffPct);

    if (cur.id === 'supreme_sea_king') {
      const sk = EVENT_SCORING_PROFILES.supreme_sea_king;
      const curDayObj = sk.days.find(d => d.day === state.seaKingDay) || sk.days[3];
      const tierStrip = ['T1', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'T8', 'T9', 'T10']
        .map(k => `<span class="mono-num text-[10.5px] px-1.5 py-0.5 rounded bg-[#12151A] border border-white/[0.07]">${k}=${sk.troopPoints[k]}</span>`)
        .join('');
      const matRows = sk.materials.map(m => `
        <div class="flex items-center justify-between gap-2 text-[11px] px-2 py-1 rounded bg-[#12151A] border border-white/[0.06]">
          <span class="text-[#C7CDD8] truncate">${escapeHtml(isEn ? m.en : m.ar)}</span>
          <strong class="mono-num text-accent-2 ltr-num shrink-0" dir="ltr">${fmtNum(m.pts)}</strong>
        </div>
      `).join('');

      detail.innerHTML = `
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="flex items-center gap-2 flex-wrap">
            <strong class="text-xs sm:text-sm font-extrabold text-[#EAECEF]">${escapeHtml(L(cur.name))}</strong>
            <span class="mono-num text-[10.5px] text-accent-2">${escapeHtml(L(cur.tag))}</span>
          </div>
          <div class="flex items-center gap-1.5 flex-wrap">
            <span class="verify-chip ${badge.cls}">${escapeHtml(badge.label)}</span>
            ${confirmChipHtml}
          </div>
        </div>

        <div class="flex flex-wrap items-center gap-1.5">
          <span class="text-[11px] font-bold text-muted">${escapeHtml(t('v23.seaKingDayLabel'))}</span>
          ${sk.days.map(d => `
            <button type="button" onclick="setSeaKingDay(${d.day})" class="quick-chip mono-num ${state.seaKingDay === d.day ? 'is-active' : ''}" dir="ltr">D${d.day}</button>
          `).join('')}
        </div>

        <p class="text-xs font-bold text-[#EAECEF]">${escapeHtml(isEn ? curDayObj.en : curDayObj.ar)}</p>
        <p class="text-[11px] text-accent-2 font-semibold">${escapeHtml(be.verdictLine)} <span class="mono-num text-muted">(${escapeHtml(be.exampleLine)})</span></p>
        <div class="flex flex-wrap gap-1" dir="ltr">${tierStrip}</div>

        <details class="adv-drawer controls-drawer">
          <summary>
            <span class="text-[11px] font-bold text-[#EAECEF]">${escapeHtml(t('v23.materialsTitle'))}</span>
            <span class="mono-num text-[10.5px] text-accent-2 ltr-num" dir="ltr">60,000 → 50</span>
          </summary>
          <div class="adv-drawer-body grid grid-cols-2 sm:grid-cols-3 gap-1.5">${matRows}</div>
        </details>
      `;
    } else {
      detail.innerHTML = `
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="flex items-center gap-2 flex-wrap">
            <strong class="text-xs sm:text-sm font-extrabold text-[#EAECEF]">${escapeHtml(L(cur.name))}</strong>
            <span class="mono-num text-[10.5px] text-accent-2">${escapeHtml(L(cur.tag))}</span>
          </div>
          <div class="flex items-center gap-1.5 flex-wrap">
            <span class="verify-chip ${badge.cls}">${escapeHtml(badge.label)}</span>
            ${confirmChipHtml}
          </div>
        </div>
        <p class="text-xs text-[#C7CDD8] leading-relaxed">${escapeHtml(L(cur.rule))}</p>
        ${effVer === 'needs_confirm' ? `<p class="text-[11px] text-[#FCA5A5] font-semibold">${escapeHtml(t('v24.confirmGuardNote'))}</p>` : ''}
      `;
    }
  }

  if (tabTrap) tabTrap.classList.toggle('is-active', state.combatCheckerMode !== 'defense');
  if (tabDef) tabDef.classList.toggle('is-active', state.combatCheckerMode === 'defense');

  if (combatHost) {
    if (state.combatCheckerMode === 'defense') {
      const cmp = compareGarrisonDefenders(state.garrisonA, state.garrisonB);
      combatHost.innerHTML = `
        <div class="p-2.5 rounded bg-[#080A0D] border border-white/[0.08] flex flex-wrap items-center justify-between gap-2">
          <span class="text-xs font-extrabold text-accent-2">${escapeHtml(t('v23.defHeroesLine'))}</span>
          <span class="verify-chip is-verified ltr-num" dir="ltr">GARRISON</span>
        </div>
        <p class="text-[11px] font-bold text-muted">${escapeHtml(t('v23.defCalcTitle'))}</p>
        <div class="grid grid-cols-2 gap-2">
          ${['A', 'B'].map(side => {
            const obj = side === 'A' ? state.garrisonA : state.garrisonB;
            const tot = side === 'A' ? cmp.a.total : cmp.b.total;
            const win = cmp.winner === side;
            return `
              <div class="p-2.5 rounded bg-[#080A0D] border ${win ? 'border-[#FF6B1A]' : 'border-white/[0.08]'} space-y-1.5">
                <div class="flex items-center justify-between text-xs">
                  <strong class="text-[#EAECEF]">${escapeHtml(side === 'A' ? t('v23.defPlayerA') : t('v23.defPlayerB'))}</strong>
                  <span class="mono-num font-extrabold ${win ? 'text-accent-2' : 'text-muted'}" dir="ltr">${tot}</span>
                </div>
                <label class="block text-[10px] text-muted">${escapeHtml(t('v23.defBattleTech'))}
                  <input type="text" dir="ltr" inputmode="decimal" value="${obj.battleTech}" oninput="onGarrisonInput('${side}','battleTech',this.value)" class="tactik-input w-full mt-0.5 px-2 py-1 mono-num text-xs text-center" />
                </label>
                <label class="block text-[10px] text-muted">${escapeHtml(t('v23.defHero'))}
                  <input type="text" dir="ltr" inputmode="decimal" value="${obj.hero}" oninput="onGarrisonInput('${side}','hero',this.value)" class="tactik-input w-full mt-0.5 px-2 py-1 mono-num text-xs text-center" />
                </label>
                <label class="block text-[10px] text-muted">${escapeHtml(t('v23.defHeroGear'))}
                  <input type="text" dir="ltr" inputmode="decimal" value="${obj.heroGear}" oninput="onGarrisonInput('${side}','heroGear',this.value)" class="tactik-input w-full mt-0.5 px-2 py-1 mono-num text-xs text-center" />
                </label>
              </div>
            `;
          }).join('')}
        </div>
        <p class="text-xs font-extrabold text-[#34D399]">${escapeHtml(cmp.summary)}</p>
      `;
    } else {
      const tiers = HERO_COMBAT_TIERS.leviathan;
      const sel = Array.isArray(state.trapJoinerSelection) ? state.trapJoinerSelection : [];
      const evalRes = evaluateLeviathanJoiners(sel);
      const renderGroup = (label, arr, tierKey) => `
        <div class="space-y-1">
          <span class="mono-num text-[10.5px] font-bold ${tierKey === 'S' ? 'text-accent-2' : (tierKey === 'A' ? 'text-[#34D399]' : 'text-muted')}">${escapeHtml(label)}</span>
          <div class="flex flex-wrap gap-1.5">
            ${arr.map(name => {
              const on = sel.includes(name);
              return `<button type="button" onclick="toggleTrapJoinerHero('${name}')" class="war-chip mono-num ${on ? 'is-active' : ''}" dir="ltr">${escapeHtml(name)}</button>`;
            }).join('')}
          </div>
        </div>
      `;
      combatHost.innerHTML = `
        <div class="space-y-2 p-2.5 rounded bg-[#080A0D] border border-white/[0.08]">
          ${renderGroup(t('v23.trapTierS'), tiers.S, 'S')}
          ${renderGroup(t('v23.trapTierA'), tiers.A, 'A')}
          ${renderGroup(t('v23.trapTierB'), tiers.B, 'B')}
        </div>
        <div class="p-2.5 rounded bg-[#15110E] border border-[#FF6B1A]/45 space-y-1">
          <p class="text-xs font-extrabold text-[#EAECEF]">${escapeHtml(evalRes.status)}</p>
          <p class="text-[11px] text-accent-2 font-semibold">${escapeHtml(evalRes.warning)}</p>
        </div>
      `;
    }
  }
}

// --- CHAPTER 03: FULL-BODY UNIT GALLERY + SPLIT INSPECTOR SIMULATOR ---
function setUnitGalleryFilter(cat) {
  playUiCue('click');
  runtime.unitFilter = cat || 'all';
  renderUnitGallery();
}

function renderUnitGallery() {
  const filterBar = document.getElementById('unit-filter-bar');
  const grid = document.getElementById('unit-gallery-grid');
  if (!grid || !Array.isArray(STUDIO_UNITS)) return;

  const filters = [
    { id: 'all', key: 'studio.filterAll' },
    { id: 'infantry', key: 'studio.filterInfantry' },
    { id: 'archer', key: 'studio.filterArcher' },
    { id: 'cavalry', key: 'studio.filterCavalry' },
    { id: 'commander', key: 'studio.filterCommander' }
  ];

  if (filterBar) {
    filterBar.innerHTML = filters.map(f => `
      <button type="button" onclick="setUnitGalleryFilter('${f.id}')" class="unit-filter-pill ${runtime.unitFilter === f.id ? 'is-active' : ''}">
        ${escapeHtml(t(f.key))}
      </button>
    `).join('');
  }

  const visible = STUDIO_UNITS.filter(u => runtime.unitFilter === 'all' || u.category === runtime.unitFilter);
  grid.innerHTML = visible.map(u => `
    <button type="button" onclick="openUnitInspector('${u.id}')" onmouseenter="playUiCue('hover')" class="unit-gallery-card">
      <div class="unit-portrait-frame">
        <img src="${escapeHtml(u.portrait)}" alt="${escapeHtml(L(u.name))}" width="768" height="1024" loading="lazy" decoding="async" class="unit-portrait-img" />
        <div class="unit-portrait-fade" aria-hidden="true"></div>
        <span class="absolute top-3 inset-inline-start-3 status-chip is-qa ltr-num" dir="ltr">${escapeHtml(u.code)}</span>
        <div class="absolute bottom-3 inset-x-3.5 space-y-0.5">
          <span class="block text-[11px] font-bold text-accent-2">${escapeHtml(L(u.role))}</span>
          <h3 class="font-display text-lg font-extrabold text-[#EAECEF] leading-tight">${escapeHtml(L(u.name))}</h3>
        </div>
      </div>
      <div class="p-3.5 flex-1 flex flex-col justify-between gap-3 bg-[#0B0D10]">
        <p class="text-xs text-[#B4BAC5] leading-relaxed">${escapeHtml(L(u.summary))}</p>
        <div class="pt-2.5 border-t border-white/[0.07] flex items-center justify-between text-xs font-extrabold text-accent-2">
          <span>${escapeHtml(t('studio.inspectCta'))}</span>
          <span aria-hidden="true">${getLang() === 'en' ? '→' : '←'}</span>
        </div>
      </div>
    </button>
  `).join('');
}

function openUnitInspector(unitId) {
  const unit = (STUDIO_UNITS || []).find(u => u.id === unitId);
  if (!unit) return;
  playUiCue('whoosh');
  runtime.inspectUnitId = unit.id;
  const curIdx = getTierIndex(state.troopTier);
  runtime.inspectTier = curIdx >= 4 ? state.troopTier : 'T9';
  renderUnitInspectorModal();
  openModal('modal-unit-inspector');
}

function setInspectorTier(tierOrNum) {
  playUiCue('hover');
  const tier = typeof tierOrNum === 'number' || /^\d+$/.test(String(tierOrNum))
    ? `T${Math.max(5, Math.min(10, Number(tierOrNum) || 9))}`
    : String(tierOrNum);
  if (['T5', 'T6', 'T7', 'T8', 'T9', 'T10'].includes(tier)) {
    runtime.inspectTier = tier;
    renderUnitInspectorModal();
  }
}

function applyInspectorToCalc() {
  const unit = (STUDIO_UNITS || []).find(u => u.id === runtime.inspectUnitId);
  if (!unit) return;
  playUiCue('whoosh');
  if (unit.troopClass && ['shielder', 'ranger', 'rider'].includes(unit.troopClass)) {
    state.troopClass = unit.troopClass;
  }
  state.troopMode = 'new';
  state.troopTier = runtime.inspectTier || 'T9';
  autoSave();
  closeModal('modal-unit-inspector');
  renderLiveStudioCalc();
  enterToolFromDiorama('troops');
  goToStep(2, true, false);
}

function renderUnitInspectorModal() {
  const host = document.getElementById('unit-inspector-content');
  const unit = (STUDIO_UNITS || []).find(u => u.id === runtime.inspectUnitId);
  if (!host || !unit) return;

  const tier = runtime.inspectTier || 'T9';
  const tierNum = parseInt(tier.replace('T', ''), 10) || 9;
  const pts = VERIFIED_SEASONAL_POINTS[tier] || 22;
  const baseSec = TIER_BASE_TIME_WEIGHT[tier] || T9_VERIFIED_BASE_TIME_SEC;
  const curSpeed = Math.max(0, Number(state.currentSpeedBuffPct) || 0);
  const minBuff = state.tempBuffs.ministry50 ? MINISTRY_BUFF_PCT : 0;
  const tmpBuff = (state.tempBuffs.speed10 ? 10 : 0) + (state.tempBuffs.speed20 ? 20 : 0);
  const denom = 1 + (curSpeed + minBuff + tmpBuff) / 100;
  const effSec = computeAdditiveTime(baseSec, curSpeed, minBuff, tmpBuff);
  const batchSize = Math.max(1, Math.floor(Number(state.batchSize) || 1000));
  const batchSec = effSec * batchSize;

  const ptsPct = Math.min(100, Math.round((pts / 30) * 100));
  const basePct = Math.min(100, Math.round((baseSec / 166) * 100));
  const effPct = Math.min(100, Math.max(6, Math.round((effSec / 166) * 100)));

  const warUnlocked = Boolean(window.TACTIKOPS_WAR && typeof window.TACTIKOPS_WAR.isQaUnlocked === 'function' && window.TACTIKOPS_WAR.isQaUnlocked());

  host.innerHTML = `
    <button type="button" onclick="closeModal('modal-unit-inspector')" aria-label="${escapeHtml(t('modals.closeAria'))}" class="modal-close-btn z-20">✕</button>

    <div class="unit-inspector-media">
      <img src="${escapeHtml(unit.portrait)}" alt="${escapeHtml(L(unit.name))}" width="768" height="1024" />
      <div class="unit-portrait-fade" aria-hidden="true"></div>
      <div class="absolute bottom-4 inset-x-4 flex items-center justify-between gap-2">
        <span class="status-chip is-qa ltr-num" dir="ltr">${escapeHtml(unit.code)}</span>
        <span class="status-chip is-live ltr-num" dir="ltr">${escapeHtml(tier)} • ${pts} PTS</span>
      </div>
    </div>

    <div class="unit-inspector-body space-y-5">
      <div class="space-y-1 pe-8">
        <span class="text-xs font-bold text-accent-2">${escapeHtml(L(unit.role))}</span>
        <h2 id="unit-inspector-title" class="font-display text-2xl sm:text-3xl font-extrabold text-[#EAECEF]">${escapeHtml(L(unit.name))}</h2>
        <p class="text-xs sm:text-sm text-[#B4BAC5] leading-relaxed">${escapeHtml(L(unit.summary))}</p>
      </div>

      <!-- Live T5-T10 Tier Simulator -->
      <div class="p-4 rounded bg-[#080A0D] border border-white/[0.09] space-y-3.5">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <span class="text-xs font-extrabold text-[#EAECEF]">${escapeHtml(t('studio.inspSimTitle'))}</span>
          <span class="text-xs font-bold text-accent-2">${getLang() === 'en' ? 'At ' : 'عند سرعة '}<span class="mono-num ltr-num" dir="ltr">+${Math.round(curSpeed + minBuff + tmpBuff)}% (${denom.toFixed(2)}x)</span></span>
        </div>

        <div class="studio-tier-grid" dir="ltr">
          ${['T5', 'T6', 'T7', 'T8', 'T9', 'T10'].map(tr => `
            <button type="button" onclick="setInspectorTier('${tr}')" class="studio-tier-btn ${tr === tier ? 'is-active' : ''}">${tr}</button>
          `).join('')}
        </div>

        <input type="range" min="5" max="10" step="1" value="${tierNum}" oninput="setInspectorTier(this.value)" class="tac-range" aria-label="Tier T5 to T10" />

        <div class="space-y-2.5 pt-1">
          <div class="space-y-1">
            <div class="flex items-center justify-between text-xs">
              <span class="text-[#B4BAC5] font-semibold">${escapeHtml(t('studio.inspPointsLabel'))}</span>
              <strong class="mono-num text-accent-2 ltr-num" dir="ltr">${pts} / 30</strong>
            </div>
            <div class="sim-bar-track"><div class="sim-bar-fill" style="width:${ptsPct}%"></div></div>
          </div>

          <div class="space-y-1">
            <div class="flex items-center justify-between text-xs">
              <span class="text-[#B4BAC5] font-semibold">${escapeHtml(t('studio.inspBaseTimeLabel'))}</span>
              <strong class="mono-num text-[#EAECEF] ltr-num" dir="ltr">${baseSec}s${tier === 'T9' ? ' (Verified)' : ''}</strong>
            </div>
            <div class="sim-bar-track"><div class="sim-bar-fill is-slate" style="width:${basePct}%"></div></div>
          </div>

          <div class="space-y-1">
            <div class="flex items-center justify-between text-xs">
              <span class="text-[#B4BAC5] font-semibold">${escapeHtml(t('studio.inspEffTimeLabel'))}</span>
              <strong class="mono-num text-[#34D399] ltr-num" dir="ltr">${effSec.toFixed(1)}s</strong>
            </div>
            <div class="sim-bar-track"><div class="sim-bar-fill is-ok" style="width:${effPct}%"></div></div>
          </div>
        </div>

        <div class="pt-2.5 border-t border-white/[0.07] flex flex-wrap items-center justify-between gap-2 text-xs">
          <span class="text-muted font-semibold">${escapeHtml(t('studio.inspBatchTimeLabel', { size: fmtNum(batchSize) }))}</span>
          <strong class="mono-num text-sm font-extrabold text-[#EAECEF]" dir="${getLang() === 'en' ? 'ltr' : 'rtl'}">${escapeHtml(formatDurationCompact(batchSec))}</strong>
        </div>
      </div>

      <!-- Role Readiness Profile -->
      <div class="grid grid-cols-3 gap-2">
        <div class="p-2.5 rounded bg-[#080A0D] border border-white/[0.07] text-center">
          <span class="block text-[10.5px] text-muted">${escapeHtml(t('studio.inspStatDef'))}</span>
          <strong class="mono-num text-sm font-extrabold text-[#EAECEF] ltr-num" dir="ltr">${unit.metrics.defense}</strong>
        </div>
        <div class="p-2.5 rounded bg-[#080A0D] border border-white/[0.07] text-center">
          <span class="block text-[10.5px] text-muted">${escapeHtml(t('studio.inspStatAtk'))}</span>
          <strong class="mono-num text-sm font-extrabold text-accent-2 ltr-num" dir="ltr">${unit.metrics.firepower}</strong>
        </div>
        <div class="p-2.5 rounded bg-[#080A0D] border border-white/[0.07] text-center">
          <span class="block text-[10.5px] text-muted">${escapeHtml(t('studio.inspStatMob'))}</span>
          <strong class="mono-num text-sm font-extrabold text-[#34D399] ltr-num" dir="ltr">${unit.metrics.mobility}</strong>
        </div>
      </div>

      <!-- Tactical Doctrine -->
      <div class="p-3 rounded bg-[#12151A] border border-white/[0.08] space-y-1">
        <span class="text-[11px] font-bold text-accent-2 block">${escapeHtml(t('studio.inspDoctrineTitle'))}</span>
        <p class="text-xs text-[#C7CDD8] leading-relaxed">${escapeHtml(L(unit.doctrine))}</p>
      </div>

      <!-- Direct Action CTA -->
      <div class="flex flex-col sm:flex-row gap-2">
        <button type="button" onclick="applyInspectorToCalc()" class="btn-molten flex-1 py-3 px-5 text-sm text-center">
          <span>${escapeHtml(t('studio.inspJumpCalcBtn'))}</span>
        </button>
        ${unit.id === 'commander' && warUnlocked ? `
          <button type="button" onclick="closeModal('modal-unit-inspector'); enterToolFromDiorama('war');" class="btn-ghost py-3 px-4 text-xs font-bold">
            <span>${escapeHtml(t('studio.inspJumpWarBtn'))}</span>
          </button>
        ` : ''}
      </div>
    </div>
  `;
}

// --- CHAPTER 04: LIVE 6-PHASE DUEL & PROTECTED QA LABS ---
function renderOpsChapter() {
  const duelHost = document.getElementById('ops-duel-list');
  const labsHost = document.getElementById('ops-labs-grid');
  const eventsHost = document.getElementById('ops-official-events-grid');
  if (!duelHost && !labsHost && !eventsHost) return;

  if (eventsHost && Array.isArray(OFFICIAL_EVENTS)) {
    const nowUtc = new Date();
    const clk = getServerClockInfo(nowUtc, state.serverOffsetHours);
    const { realStatus: duelReal } = getCohortDuelContext(nowUtc);
    const weekdays = getLang() === 'en' ? WEEKDAYS_EN : WEEKDAYS_AR;

    eventsHost.innerHTML = OFFICIAL_EVENTS.map(ev => {
      let effVer = getEffectiveEventVerification(ev.id, ev.verification);
      let isActive = Array.isArray(ev.activeWeekdays) && ev.activeWeekdays.includes(clk.serverWeekday);
      let statusLine = isActive
        ? (getLang() === 'en' ? 'Active' : 'نشط الآن')
        : (getLang() === 'en'
            ? `Inactive — next ${weekdays[ev.nextStartWeekday ?? 1]}`
            : `غير نشط الآن — القادم ${weekdays[ev.nextStartWeekday ?? 1]}`);
      let badge = getVerificationBadge(effVer);
      if (ev.id === 'alliance_duel') {
        isActive = duelReal.isActive;
        statusLine = duelReal.statusText;
        effVer = duelReal.verification;
        badge = duelReal.badge;
      }
      const confirmBtn = effVer === 'needs_confirm'
        ? `<button type="button" onclick="confirmEventLocal('${ev.id}')" class="bento-confirm-chip">${escapeHtml(t('v24.confirmNowChip'))}</button>`
        : '';
      return `
        <div class="ops-duel-row ${isActive ? 'is-today' : ''}">
          <div class="min-w-0 space-y-0.5">
            <div class="flex items-center gap-1.5 flex-wrap">
              <strong class="text-xs font-extrabold text-[#EAECEF]">${escapeHtml(L(ev.name))}</strong>
              <span class="mono-num text-[10px] text-muted">${escapeHtml(L(ev.cadence))}</span>
            </div>
            <p class="text-[11px] ${isActive ? 'text-accent-2 font-bold' : 'text-muted'}">${escapeHtml(statusLine)}</p>
          </div>
          <div class="flex flex-col items-end gap-1 shrink-0">
            <span class="verify-chip ${badge.cls}">${escapeHtml(badge.label)}</span>
            ${confirmBtn}
          </div>
        </div>
      `;
    }).join('');
  }

  if (duelHost) {
    const prof = getCurrentServerProfile();
    const tracked = getCurrentTrackedDuelDay();
    const stages = getFilteredAllianceDuelStages(prof);
    duelHost.innerHTML = stages.map(st => {
      const isToday = tracked.configured && !tracked.isRestDay && tracked.day === st.day;
      const dec = getDuelDecisionForDay(st.day);
      return `
        <div class="ops-duel-row ${isToday ? 'is-today' : ''}">
          <div class="min-w-0 space-y-0.5">
            <div class="flex items-center gap-2">
              <span class="mono-num text-xs font-bold ${isToday ? 'text-accent-2' : 'text-muted'} ltr-num" dir="ltr">0${st.day}</span>
              <strong class="text-xs sm:text-sm font-extrabold text-[#EAECEF] truncate">${escapeHtml(st.title)}</strong>
            </div>
            <p class="text-[11.5px] text-muted truncate">${escapeHtml(st.tasks)}</p>
          </div>
          <span class="hotspot-decision-word is-${dec.tone} shrink-0">${escapeHtml(dec.word)}</span>
        </div>
      `;
    }).join('');
  }

  if (labsHost) {
    const topupQa = Boolean(window.TACTIKOPS_TOPUP && typeof window.TACTIKOPS_TOPUP.isQaUnlocked === 'function' && window.TACTIKOPS_TOPUP.isQaUnlocked());
    const warQa = Boolean(window.TACTIKOPS_WAR && typeof window.TACTIKOPS_WAR.isQaUnlocked === 'function' && window.TACTIKOPS_WAR.isQaUnlocked());
    const proQa = Boolean(window.TACTIKOPS_PRO && typeof window.TACTIKOPS_PRO.isQaUnlocked === 'function' && window.TACTIKOPS_PRO.isQaUnlocked());
    const ver = window.TACTIKOPS_DATA.ASSET_VERSION || 'tactikops26';

    const cards = [
      {
        id: 'topup',
        thumb: `assets/art/vista-vault.webp?v=${ver}`,
        title: t('studio.labTopupTitle'),
        desc: t('studio.labTopupDesc'),
        unlocked: topupQa,
        onclick: "enterToolFromDiorama('topup')"
      },
      {
        id: 'war',
        thumb: `assets/art/vista-warroom.webp?v=${ver}`,
        title: t('studio.labWarTitle'),
        desc: t('studio.labWarDesc'),
        unlocked: warQa,
        onclick: 'onWarHotspotClick()'
      },
      {
        id: 'pro',
        thumb: `assets/art/vista-command.webp?v=${ver}`,
        title: t('studio.labProTitle'),
        desc: t('studio.labProDesc'),
        unlocked: proQa,
        onclick: proQa ? "enterToolFromDiorama('pro')" : "voteUpcomingTool('pro_vision_scan')"
      }
    ];

    labsHost.innerHTML = cards.map((c, idx) => `
      <div class="ops-lab-card ${idx === 2 ? 'sm:col-span-2' : ''}">
        <img src="${escapeHtml(c.thumb)}" alt="${escapeHtml(c.title)}" width="640" height="360" loading="lazy" decoding="async" class="ops-lab-thumb" />
        <div class="flex items-center justify-between gap-2">
          <strong class="font-display text-sm font-extrabold text-[#EAECEF]">${escapeHtml(c.title)}</strong>
          <span class="status-chip ${c.unlocked ? 'is-qa' : 'is-soon'} ltr-num" dir="ltr">${escapeHtml(c.unlocked ? t('studio.statusQa') : t('studio.statusSoon'))}</span>
        </div>
        <p class="text-xs text-[#B4BAC5] leading-relaxed flex-1">${escapeHtml(c.desc)}</p>
        <button type="button" onclick="${c.onclick}" class="${c.unlocked ? 'btn-molten' : 'btn-ghost'} w-full py-2 px-3 text-xs font-bold">
          <span>${escapeHtml(c.unlocked ? t('studio.openLabBtn') : t('studio.lockedLabBtn'))}</span>
        </button>
      </div>
    `).join('');
  }

  renderOpsNonWeeklyAndCombat();
}

// --- FULL-SCREEN EDITORIAL MEGAMENU (#editorial-mega-menu) ---
function getChapterBadgeInfo(ch) {
  if (ch.index === 3) {
    const anyQa = Boolean(
      (window.TACTIKOPS_TOPUP && window.TACTIKOPS_TOPUP.isQaUnlocked && window.TACTIKOPS_TOPUP.isQaUnlocked()) ||
      (window.TACTIKOPS_WAR && window.TACTIKOPS_WAR.isQaUnlocked && window.TACTIKOPS_WAR.isQaUnlocked()) ||
      (window.TACTIKOPS_PRO && window.TACTIKOPS_PRO.isQaUnlocked && window.TACTIKOPS_PRO.isQaUnlocked())
    );
    return anyQa ? { text: t('studio.statusQa'), cls: 'is-qa' } : { text: t('studio.statusSoon'), cls: 'is-soon' };
  }
  return { text: t('studio.statusLive'), cls: 'is-live' };
}

function renderMegaMenu() {
  const serverChip = document.getElementById('more-server-chip');
  if (serverChip) {
    serverChip.textContent = state.stateNum ? `#${state.stateNum}` : (state.allianceTimers?.serverLabel || '#41');
  }
  const unitsHost = document.getElementById('more-units-grid');
  if (unitsHost && Array.isArray(STUDIO_UNITS)) {
    unitsHost.innerHTML = STUDIO_UNITS.map(u => `
      <button type="button" onclick="toggleMegaMenu(false); openUnitInspector('${u.id}');" class="bento-unit-chip min-h-[52px]">
        <img src="${escapeHtml(u.portrait)}" alt="${escapeHtml(L(u.name))}" width="64" height="72" loading="lazy" decoding="async" class="bento-unit-thumb" />
        <div class="min-w-0">
          <strong class="block text-xs font-extrabold text-[#EAECEF] truncate">${escapeHtml(L(u.name))}</strong>
          <span class="block text-[10.5px] text-muted truncate">${escapeHtml(L(u.role))}</span>
        </div>
      </button>
    `).join('');
  }
  syncAudioStudioUi();
  updateHeaderPlansBadge();
}

function previewMegaChapter(idx) {
  if (runtime.megaPreviewIndex === idx) return;
  runtime.megaPreviewIndex = idx;
  playUiCue('hover');
  renderMegaMenu();
}

function jumpFromMegaMenu(idx) {
  toggleMegaMenu(false);
  scrollToStudioChapter(idx);
}

function toggleMegaMenu(forceState) {
  const menu = document.getElementById('editorial-mega-menu');
  const btn = document.getElementById('header-menu-btn');
  const lbl = document.getElementById('header-menu-label');
  if (!menu) return;

  const next = typeof forceState === 'boolean' ? forceState : !runtime.megaMenuOpen;
  if (next === runtime.megaMenuOpen && !menu.classList.contains('hidden') === next) return;

  runtime.megaMenuOpen = next;
  if (next) {
    toggleAudioStudioPopover(false);
    runtime.megaPreviewIndex = window.TACTIKOPS_STAGE ? window.TACTIKOPS_STAGE.getActiveChapter() : 0;
    renderMegaMenu();
    menu.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
    playUiCue('whoosh');
  } else {
    menu.classList.add('hidden');
    document.body.style.overflow = '';
  }

  if (btn) {
    btn.classList.toggle('is-open', next);
    btn.setAttribute('aria-expanded', String(next));
  }
  if (lbl) {
    lbl.textContent = next ? t('studio.menuClose') : t('v25.moreBtn');
  }
}

// --- OPTIONAL AUDIO STUDIO HEADER POPOVER (MUTED BY DEFAULT) ---
function syncAudioStudioUi() {
  const aud = window.TACTIKOPS_AUDIO;
  if (!aud) return;
  const s = aud.getState();

  const btn = document.getElementById('header-audio-btn');
  const iconOff = document.getElementById('header-audio-icon-off');
  const iconOn = document.getElementById('header-audio-icon-on');
  const mutePill = document.getElementById('audio-mute-pill');
  const sfxState = document.getElementById('audio-sfx-state');
  const ambBtn = document.getElementById('audio-ambient-btn');
  const ambState = document.getElementById('audio-ambient-state');
  const volLabel = document.getElementById('audio-vol-label');
  const volSlider = document.getElementById('audio-vol-slider');

  if (btn) btn.classList.toggle('is-active', s.active);
  if (iconOff) iconOff.classList.toggle('hidden', s.active);
  if (iconOn) iconOn.classList.toggle('hidden', !s.active);

  if (mutePill) {
    mutePill.textContent = s.active ? t('studio.audioActive') : t('studio.audioMuted');
    mutePill.classList.toggle('is-on', s.active);
  }
  if (sfxState) {
    const on = !s.muted && s.sfxEnabled;
    sfxState.textContent = on ? t('studio.audioOn') : t('studio.audioOff');
    sfxState.classList.toggle('is-on', on);
  }
  if (ambBtn) {
    ambBtn.disabled = !s.hasAmbient;
  }
  if (ambState) {
    if (!s.hasAmbient) {
      ambState.textContent = t('studio.audioAmbientUnset');
      ambState.classList.remove('is-on');
    } else {
      const on = !s.muted && s.musicEnabled;
      ambState.textContent = on ? t('studio.audioOn') : t('studio.audioOff');
      ambState.classList.toggle('is-on', on);
    }
  }
  const pct = Math.round(s.masterVolume * 100);
  if (volLabel) volLabel.textContent = `${pct}%`;
  if (volSlider) volSlider.value = String(pct);
}

function toggleAudioStudioPopover(forceState) {
  const pop = document.getElementById('audio-studio-popover');
  const btn = document.getElementById('header-audio-btn');
  if (!pop) return;
  const next = typeof forceState === 'boolean' ? forceState : !runtime.audioPopoverOpen;
  runtime.audioPopoverOpen = next;
  pop.classList.toggle('hidden', !next);
  if (btn) btn.setAttribute('aria-expanded', String(next));
  if (next) syncAudioStudioUi();
}

function toggleAudioMasterMute() {
  const aud = window.TACTIKOPS_AUDIO;
  if (!aud) return;
  const cur = aud.getState();
  aud.setMuted(!cur.muted);
  if (!aud.getState().muted) aud.playClick();
  syncAudioStudioUi();
}

function toggleAudioSfx() {
  const aud = window.TACTIKOPS_AUDIO;
  if (!aud) return;
  const cur = aud.getState();
  const next = !(!cur.muted && cur.sfxEnabled);
  aud.setSfxEnabled(next);
  if (next) aud.playClick();
  syncAudioStudioUi();
}

function toggleAudioAmbient() {
  const aud = window.TACTIKOPS_AUDIO;
  if (!aud) return;
  const cur = aud.getState();
  if (!cur.hasAmbient) return;
  aud.setMusicEnabled(!cur.musicEnabled);
  syncAudioStudioUi();
}

function onAudioVolumeInput(val) {
  const aud = window.TACTIKOPS_AUDIO;
  if (!aud) return;
  aud.setVolume((Number(val) || 0) / 100);
  syncAudioStudioUi();
}

document.addEventListener('pointerdown', e => {
  if (!runtime.audioPopoverOpen) return;
  const wrap = document.getElementById('header-audio-wrap');
  if (wrap && !wrap.contains(e.target)) {
    toggleAudioStudioPopover(false);
  }
});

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
  const cal = snap.cal;
  const ev = snap.ev;

  // When user hasn't explicitly enabled manual barracks calibration override,
  // derive per-troop duration directly from verified tier base time (T9 = 131s) via Additive Denominator Law
  // so Step 1 (Tier T5-T10), Step 2 (Account Level / Barracks Speed), and Step 3 (Ministry +50%) update accurately!
  if (!cal.isBarracksCalibrated) {
    const isPromo = state.troopMode === 'promote';
    const wTarget = TIER_BASE_TIME_WEIGHT[cal.targetTier] || T9_VERIFIED_BASE_TIME_SEC;
    const wFrom = TIER_BASE_TIME_WEIGHT[cal.fromTier] || 103;
    const baseSec = isPromo ? Math.max(1, wTarget - wFrom) : wTarget;
    const effSec = computeAdditiveTime(baseSec, cal.currentSpeedBuffPct, cal.ministryBuffPct, cal.tempOrderBuffPct);
    const noMinSec = computeAdditiveTime(baseSec, cal.currentSpeedBuffPct, 0, cal.tempOrderBuffPct);
    const withMinSec = computeAdditiveTime(baseSec, cal.currentSpeedBuffPct, MINISTRY_BUFF_PCT, cal.tempOrderBuffPct);

    let troops = snap.troops;
    let totalSec = snap.totalSec;
    let unusedSec = snap.unusedSec;
    let availSec = snap.availSec;
    if (snap.mode === 'by_speedups') {
      const d = Math.max(0, Math.floor(Number(state.speedDays) || 0));
      const h = Math.max(0, Math.floor(Number(state.speedHours) || 0));
      const m = Math.max(0, Math.floor(Number(state.speedMins) || 0));
      availSec = d * 86400 + h * 3600 + m * 60;
      troops = (availSec > 0 && effSec > 0) ? Math.floor(availSec / effSec) : 0;
      totalSec = troops * effSec;
      unusedSec = Math.max(0, availSec - totalSec);
    } else if (snap.mode === 'by_count') {
      troops = Math.max(0, Math.floor(Number(state.targetTroopCount) || 0));
      totalSec = troops * effSec;
    } else {
      const goal = Math.max(0, Math.floor(Number(state.targetPoints) || 0));
      const ptsPerTroopCombined = ev.troopPts + (effSec / 60) * ev.speedupPtsPerMin;
      troops = (goal > 0 && ptsPerTroopCombined > 0) ? Math.ceil(goal / ptsPerTroopCombined) : 0;
      totalSec = troops * effSec;
    }

    const troopPointsTotal = troops * ev.troopPts;
    const speedupPointsTotal = Math.floor((snap.mode === 'by_speedups' ? availSec : totalSec) / 60) * ev.speedupPtsPerMin;
    const totalPoints = troopPointsTotal + speedupPointsTotal;
    const batches = troops > 0 ? troops / Math.max(1, cal.effectiveBatchSize) : 0;
    const troopsWithoutMin = (snap.mode === 'by_speedups' && availSec > 0 && noMinSec > 0) ? Math.floor(availSec / noMinSec) : troops;
    const troopsWithMin = (snap.mode === 'by_speedups' && availSec > 0 && withMinSec > 0) ? Math.floor(availSec / withMinSec) : troops;
    const timeWithoutSec = troops * noMinSec;
    const timeWithSec = troops * withMinSec;

    const patched = {
      ...snap,
      troops,
      totalSec,
      unusedSec,
      availSec,
      batches,
      troopPointsTotal,
      speedupPointsTotal,
      totalPoints,
      duelPointsTotal: ev.isBoth ? troops * (ev.duelTroopPts || 0) : null,
      kotsPointsTotal: ev.isBoth ? troops * (ev.kotsTroopPts || 0) : null,
      ministryComparison: snap.ministryComparison ? {
        ...snap.ministryComparison,
        timeWithoutSec,
        timeWithSec,
        timeSavedSec: Math.max(0, timeWithoutSec - timeWithSec),
        extraTroops: Math.max(0, troopsWithMin - troopsWithoutMin)
      } : null
    };
    runtime.lastCalcSnapshot = patched;
    return patched;
  }

  const enriched = {
    ...snap,
    duelPointsTotal: ev.isBoth ? snap.troops * (ev.duelTroopPts || 0) : null,
    kotsPointsTotal: ev.isBoth ? snap.troops * (ev.kotsTroopPts || 0) : null
  };
  runtime.lastCalcSnapshot = enriched;
  return enriched;
}

// ---------------------------------------------------------------------
// 4. GUIDED 3-STEP TRAINING FLOW NAVIGATION (1-2-3 + Advanced Drawer)
// ---------------------------------------------------------------------
function goToStep(stepNum, scrollToWizard = false, autoFocusField = false) {
  if (runtime.confirmTimerId) {
    clearTimeout(runtime.confirmTimerId);
    runtime.confirmTimerId = null;
  }

  // v25 Guided 3-step stepper (legacy step 4 cleanly maps to step 3)
  const s = Math.max(1, Math.min(3, stepNum >= 4 ? 3 : stepNum));
  runtime.currentStep = s;

  for (let i = 1; i <= 3; i++) {
    const panel = document.getElementById(`wizard-step-${i}`);
    if (panel) panel.classList.toggle('hidden', i !== runtime.currentStep);
  }

  renderWizardBreadcrumb();

  if (runtime.currentStep === 1) renderStep1Cards();
  if (runtime.currentStep === 2) renderStep2All();
  if (runtime.currentStep === 3) renderResultsScreen();

  // Keep collapsed Advanced Options controls synced
  renderStep3All();
  renderOperationSwitcher();
  renderTierSelector();
  renderUnitClasses();
  renderEventPresets();
  renderEventPointsPanel();
  renderCalcModeInputs();
  renderAdvancedUnitsGrid();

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
  const s = Math.max(1, Math.min(3, runtime.currentStep || 1));
  const fill = document.getElementById('wizard-progress-fill');
  if (fill) {
    fill.style.width = `${Math.round((s / 3) * 100)}%`;
  }

  const bar = document.getElementById('wizard-crumb-bar');
  if (!bar) return;

  const steps = [
    { num: 1, label: t('v25.trStep1Label') },
    { num: 2, label: t('v25.trStep2Label') },
    { num: 3, label: t('v25.trStep3Label') }
  ];

  bar.innerHTML = steps.map((st, idx) => {
    const isCur = s === st.num;
    const isDone = s > st.num;
    const cls = isCur ? 'is-current' : (isDone ? 'is-done' : '');
    const line = idx > 0 ? `<span class="guided-step-line ${s >= st.num ? 'is-done' : ''}" aria-hidden="true"></span>` : '';
    return `${line}<button type="button" id="stepper-btn-${st.num}" onclick="jumpToStep(${st.num})" class="guided-step-btn ${cls}" ${isCur ? 'aria-current="step"' : ''}><span class="guided-step-num" dir="ltr">${st.num}</span><span>${escapeHtml(st.label)}</span></button>`;
  }).join('');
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
// 5. GUIDED STEP 1 — EVENT (DUEL / SEA KING / BOTH) & TIER (T5–T10)
// ---------------------------------------------------------------------
function setGuidedEvent(presetId) {
  playUiCue('click');
  state.troopEventPreset = ['seasonal', 'kots', 'both'].includes(presetId) ? presetId : 'seasonal';
  autoSave();
  renderStep1Cards();
  if (runtime.currentStep === 3) renderResultsScreen();
}

function setGuidedTier(tier) {
  if (!['T5', 'T6', 'T7', 'T8', 'T9', 'T10'].includes(tier)) return;
  playUiCue('click');
  state.troopMode = 'new';
  state.troopTier = tier;
  autoSave();
  renderStep1Cards();
  if (runtime.currentStep === 3) renderResultsScreen();
}

function renderStep1Cards() {
  const evBox = document.getElementById('tr-step1-events');
  const tierBox = document.getElementById('tr-step1-tiers');
  const ptsPill = document.getElementById('tr-step1-tier-pts');
  const isEn = getLang() === 'en';

  if (evBox) {
    const activeEv = ['seasonal', 'kots', 'both'].includes(state.troopEventPreset)
      ? state.troopEventPreset
      : 'seasonal';
    const events = [
      { id: 'seasonal', title: t('v25.trEvDuel'), sub: t('v25.trEvDuelSub') },
      { id: 'kots', title: t('v25.trEvSeaKing'), sub: t('v25.trEvSeaKingSub') },
      { id: 'both', title: t('v25.trEvBoth'), sub: t('v25.trEvBothSub') }
    ];
    evBox.innerHTML = events.map(e => `
      <button type="button" data-event-id="${e.id}" onclick="setGuidedEvent('${e.id}')" class="guided-choice-btn min-h-[60px] ${activeEv === e.id ? 'is-active' : ''}">
        <strong class="text-sm sm:text-base font-extrabold text-[#EAECEF]">${escapeHtml(e.title)}</strong>
        <span class="text-xs text-muted">${escapeHtml(e.sub)}</span>
      </button>
    `).join('');
  }

  const activeTier = ['T5', 'T6', 'T7', 'T8', 'T9', 'T10'].includes(state.troopTier) ? state.troopTier : 'T9';
  const evInfo = getEventPointsInfo();

  if (ptsPill) {
    ptsPill.textContent = `${activeTier} • ${evInfo.troopPts} ${isEn ? 'pts' : 'نقطة'}`;
  }

  if (tierBox) {
    const tiers = ['T5', 'T6', 'T7', 'T8', 'T9', 'T10'];
    const kotsTbl = EVENT_SCORING_PROFILES.supreme_sea_king.troopPoints;
    tierBox.innerHTML = tiers.map(tr => {
      const pDuel = VERIFIED_SEASONAL_POINTS[tr] || 0;
      const pKots = kotsTbl[tr] || 0;
      const showPts = state.troopEventPreset === 'kots'
        ? `${pKots}`
        : (state.troopEventPreset === 'both' ? `${pDuel}+${pKots}` : `${pDuel}`);
      return `
        <button type="button" data-tier="${tr}" onclick="setGuidedTier('${tr}')" class="guided-choice-btn is-centered min-h-[58px] ${activeTier === tr ? 'is-active' : ''}">
          <strong class="mono-num text-base font-extrabold text-[#EAECEF]">${tr}</strong>
          <span class="mono-num text-[11px] font-bold ${activeTier === tr ? 'text-accent-2' : 'text-muted'}">${showPts} ${isEn ? 'pts' : 'ن'}</span>
        </button>
      `;
    }).join('');
  }
}

function selectStep1Goal(modeId) {
  state.calcMode = modeId;
  autoSave();
  goToStep(2, true, false);
}

// ---------------------------------------------------------------------
// 6. GUIDED STEP 2 — SPEEDUPS (+1h/+6h/+1d/CLEAR) & ACCOUNT LEVEL
// ---------------------------------------------------------------------
function syncGuidedSpeedupsToState() {
  const totalHours = Math.max(0, (Number(state.trainingSpeedupHours) || 0) + (Number(state.generalSpeedupHours) || 0));
  const totalMins = Math.round(totalHours * 60);
  state.speedDays = Math.floor(totalMins / 1440);
  state.speedHours = Math.floor((totalMins % 1440) / 60);
  state.speedMins = totalMins % 60;
  state.bentoTankHours = totalHours;
  state.calcMode = 'by_speedups';
}

function adjustGuidedSpeedups(bucket, deltaHours) {
  playUiCue('click');
  const key = bucket === 'general' ? 'generalSpeedupHours' : 'trainingSpeedupHours';
  const cur = Number(state[key]) || 0;
  state[key] = Math.max(0, Math.min(8760, cur + deltaHours));
  syncGuidedSpeedupsToState();
  autoSave();
  renderStep2All();
  if (runtime.currentStep === 3) renderResultsScreen();
}

function clearGuidedSpeedups(bucket) {
  playUiCue('click');
  const key = bucket === 'general' ? 'generalSpeedupHours' : 'trainingSpeedupHours';
  state[key] = 0;
  syncGuidedSpeedupsToState();
  autoSave();
  renderStep2All();
  if (runtime.currentStep === 3) renderResultsScreen();
}

function setGuidedLevel(pct) {
  playUiCue('click');
  state.currentSpeedBuffPct = Math.max(0, Math.min(5000, Number(pct) || 0));
  autoSave();
  renderStep2All();
  if (runtime.currentStep === 3) renderResultsScreen();
}

function toggleGuidedBarracksDeduce() {
  const box = document.getElementById('tr-barracks-deduce-box');
  if (box) box.classList.toggle('hidden');
}

function parseFlexibleTimeSec(rawVal) {
  const clean = normalizeDigits(rawVal).trim();
  if (!clean) return NaN;
  if (clean.includes(':')) {
    const parts = clean.split(':').map(x => Number(x.trim()));
    if (parts.some(n => !Number.isFinite(n) || n < 0)) return NaN;
    if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
    if (parts.length === 2) return parts[0] * 60 + parts[1];
  }
  const num = parseFloat(clean.replace(/[^0-9.]/g, ''));
  return Number.isFinite(num) ? num : NaN;
}

function applyGuidedBarracksDeduction() {
  const defSec = parseFlexibleTimeSec(document.getElementById('tr-barracks-def')?.value || '');
  const actSec = parseFlexibleTimeSec(document.getElementById('tr-barracks-act')?.value || '');
  if (!Number.isFinite(defSec) || !Number.isFinite(actSec) || defSec <= 0 || actSec <= 0 || actSec > defSec) {
    showToast(getLang() === 'en' ? 'Enter valid default and actual times (default >= actual).' : 'أدخل الوقت الافتراضي والفعلي بشكل صحيح (الافتراضي أكبر من أو يساوي الفعلي).', 'info');
    return;
  }
  const res = deduceTrainingSpeed(defSec, actSec);
  state.currentSpeedBuffPct = res.speedPct;
  state.batchConfigured = true;
  autoSave();
  renderStep2All();
  if (runtime.currentStep === 3) renderResultsScreen();
  showToast(
    getLang() === 'en'
      ? `Exact speed calculated: +${res.speedPct}%`
      : `تم حساب سرعتك بدقة: +${res.speedPct}%`,
    'success'
  );
}

function formatHoursFriendly(hoursVal) {
  const h = Math.max(0, Number(hoursVal) || 0);
  const d = Math.floor(h / 24);
  const remH = Math.round(h % 24);
  const isEn = getLang() === 'en';
  if (d > 0 && remH > 0) return isEn ? `${d}d ${remH}h` : `${d}ي ${remH}س`;
  if (d > 0) return isEn ? `${d}d` : `${d}ي`;
  return isEn ? `${remH}h` : `${remH}س`;
}

function renderStep2All() {
  const isEn = getLang() === 'en';
  const trainH = Math.max(0, Number(state.trainingSpeedupHours) || 0);
  const genH = Math.max(0, Number(state.generalSpeedupHours) || 0);
  const totalH = trainH + genH;

  const totEl = document.getElementById('tr-step2-total-time');
  const trValEl = document.getElementById('tr-train-speed-val');
  const genValEl = document.getElementById('tr-gen-speed-val');
  const spdBadge = document.getElementById('tr-step2-speed-badge');

  const dirVal = isEn ? 'ltr' : 'rtl';
  if (totEl) { totEl.textContent = formatHoursFriendly(totalH); totEl.setAttribute('dir', dirVal); }
  if (trValEl) { trValEl.textContent = formatHoursFriendly(trainH); trValEl.setAttribute('dir', dirVal); }
  if (genValEl) { genValEl.textContent = formatHoursFriendly(genH); genValEl.setAttribute('dir', dirVal); }
  if (spdBadge) spdBadge.textContent = `+${Math.round(state.currentSpeedBuffPct || 0)}%`;

  const btnsDef = isEn
    ? [{ d: 1, l: '+1h' }, { d: 6, l: '+6h' }, { d: 24, l: '+1d' }]
    : [{ d: 1, l: '+1س' }, { d: 6, l: '+6س' }, { d: 24, l: '+1ي' }];
  const clearLabel = isEn ? 'Clear' : 'مسح';

  const renderRowBtns = bucket =>
    btnsDef.map(b => `<button type="button" onclick="adjustGuidedSpeedups('${bucket}', ${b.d})" class="guided-speed-btn">${escapeHtml(b.l)}</button>`).join('') +
    `<button type="button" onclick="clearGuidedSpeedups('${bucket}')" class="guided-speed-btn is-clear">${escapeHtml(clearLabel)}</button>`;

  const trBtns = document.getElementById('tr-train-speed-btns');
  const genBtns = document.getElementById('tr-gen-speed-btns');
  if (trBtns) trBtns.innerHTML = renderRowBtns('training');
  if (genBtns) genBtns.innerHTML = renderRowBtns('general');

  const lvlGrid = document.getElementById('tr-level-grid');
  if (lvlGrid) {
    const levels = [
      { pct: 50, title: t('v25.lvlStarter') },
      { pct: 120, title: t('v25.lvlMid') },
      { pct: 200, title: t('v25.lvlAdv') },
      { pct: 280, title: t('v25.lvlElite') }
    ];
    const curRound = Math.round(state.currentSpeedBuffPct || 0);
    lvlGrid.innerHTML = levels.map(lv => `
      <button type="button" data-level-pct="${lv.pct}" onclick="setGuidedLevel(${lv.pct})" class="guided-choice-btn is-centered min-h-[54px] ${curRound === lv.pct ? 'is-active' : ''}">
        <strong class="text-sm font-extrabold text-[#EAECEF]">${escapeHtml(lv.title)}</strong>
        <span class="mono-num text-[11px] font-bold ${curRound === lv.pct ? 'text-accent-2' : 'text-muted'}" dir="ltr">+${lv.pct}%</span>
      </button>
    `).join('');
  }
}

function setAdvCalcMode(mode) {
  if (!['by_speedups', 'by_count', 'by_target_points'].includes(mode)) return;
  playUiCue('click');
  state.calcMode = mode;
  autoSave();
  ['by_speedups', 'by_count', 'by_target_points'].forEach(m => {
    const id = m === 'by_speedups' ? 'adv-mode-speedups' : (m === 'by_count' ? 'adv-mode-count' : 'adv-mode-points');
    const el = document.getElementById(id);
    if (el) el.classList.toggle('is-active', state.calcMode === m);
  });
  renderCalcModeInputs();
  if (runtime.currentStep === 3) renderResultsScreen();
}

function toggleGuidedMinistrySwitch() {
  playUiCue('click');
  state.tempBuffs.ministry50 = !state.tempBuffs.ministry50;
  autoSave();
  renderResultsScreen();
  renderTempBuffs();
  renderLiveStudioCalc();
}

function renderAdvancedUnitsGrid() {
  const host = document.getElementById('adv-units-grid');
  if (!host || !Array.isArray(STUDIO_UNITS)) return;
  host.innerHTML = STUDIO_UNITS.map(u => `
    <button type="button" onclick="openUnitInspector('${u.id}')" class="bento-unit-chip min-h-[48px]">
      <img src="${escapeHtml(u.portrait)}" alt="${escapeHtml(L(u.name))}" width="64" height="72" loading="lazy" decoding="async" class="bento-unit-thumb" />
      <div class="min-w-0">
        <strong class="block text-xs font-extrabold text-[#EAECEF] truncate">${escapeHtml(L(u.name))}</strong>
        <span class="block text-[10px] text-muted truncate">${escapeHtml(L(u.role))}</span>
      </div>
    </button>
  `).join('');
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
      const refSummary = ev.preset.profileId === 'supreme_sea_king'
        ? 'T1=1 … T9=45 • T10=58'
        : 'T5=6 … T9=22 • T10=30';
      box.innerHTML = `
        <div class="flex flex-wrap items-center justify-between gap-2 text-xs text-muted pt-1">
          <span>${activeDetail}</span>
          <div class="flex items-center gap-2 flex-wrap">
            <span class="mono-num text-[11px]" dir="ltr">${refSummary}</span>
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
  if (!['G1', 'G2', 'G3', 'G4'].includes(genId)) return;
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
  if (!resBox) return;

  const isEn = getLang() === 'en';
  const eventTitle = L(r.ev.preset.title);
  const opLabel = state.troopMode === 'promote'
    ? t('step4.opPromote', { from: state.promoteFromTier, to: state.promoteToTier })
    : t('step4.opNew', { tier: state.troopTier });
  const batchesRounded = Math.ceil(r.batches);
  const batchesExact = r.batches.toFixed(1);
  const effSpeedTotal = Math.round(r.cal.currentSpeedBuffPct + r.cal.ministryBuffPct + r.cal.tempOrderBuffPct);
  const be = computeT9Breakeven(r.cal.currentSpeedBuffPct + r.cal.ministryBuffPct);

  const missingPtsBanner = !r.pointsReady
    ? `<div class="p-3 border border-accent/60 bg-[#12151A] rounded text-xs text-accent-2">
         ${t('step4.missingPts', { title: escapeHtml(eventTitle) })}
       </div>`
    : '';

  const bothBreakdownHtml = (r.ev.isBoth && r.duelPointsTotal !== null && r.kotsPointsTotal !== null)
    ? `
      <div class="grid grid-cols-2 gap-2 pt-2 border-t border-white/[0.07]">
        <div class="p-2.5 rounded bg-[#080A0D] border border-white/[0.07]">
          <span class="text-[11px] text-muted block">${escapeHtml(t('v25.resDuelPtsLabel'))}</span>
          <strong class="mono-num text-base font-extrabold text-[#EAECEF] ltr-num block mt-0.5" dir="ltr">${fmtNum(r.duelPointsTotal)}</strong>
        </div>
        <div class="p-2.5 rounded bg-[#080A0D] border border-white/[0.07]">
          <span class="text-[11px] text-muted block">${escapeHtml(t('v25.resSeaKingPtsLabel'))}</span>
          <strong class="mono-num text-base font-extrabold text-accent-2 ltr-num block mt-0.5" dir="ltr">${fmtNum(r.kotsPointsTotal)}</strong>
        </div>
      </div>
    `
    : '';

  resBox.innerHTML = `
    ${missingPtsBanner}
    <div class="result-hero-chamfer space-y-4">
      <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span class="font-bold text-accent-2">${escapeHtml(eventTitle)}</span>
        <span class="mono-num text-muted ltr-num" dir="ltr">${escapeHtml(opLabel)} • +${effSpeedTotal}%</span>
      </div>

      <!-- Huge Clear 3-Column KPI Readout: Troops + Points + Time -->
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-3.5 pt-1">
        <div>
          <span class="text-xs font-bold text-muted block">${escapeHtml(t('v25.resTroopsLabel'))}</span>
          <strong id="tr-res-troops-val" class="tabular-big text-4xl sm:text-5xl font-extrabold text-[#EAECEF] inline-block mt-1 ltr-num" dir="ltr">${fmtNum(r.troops)}</strong>
        </div>
        <div>
          <span class="text-xs font-bold text-muted block">${escapeHtml(t('v25.resPointsLabel'))}</span>
          <strong id="tr-res-points-val" class="tabular-big text-4xl sm:text-5xl font-extrabold text-accent-2 inline-block mt-1 ltr-num" dir="ltr">${r.pointsReady ? fmtNum(r.totalPoints) : '—'}</strong>
        </div>
        <div>
          <span class="text-xs font-bold text-muted block">${escapeHtml(t('v25.resTimeLabel'))}</span>
          <strong class="tabular-big text-2xl sm:text-3xl font-extrabold text-[#EAECEF] inline-block mt-2" dir="${isEn ? 'ltr' : 'rtl'}">${escapeHtml(formatDurationCompact(r.totalSec))}</strong>
        </div>
      </div>

      ${bothBreakdownHtml}

      <!-- One Plain-Language Decision Line (+118.3% Sea King Rule) -->
      <div class="p-3 rounded bg-[#080A0D] border border-white/[0.08] border-inline-start-accent">
        <p class="text-xs sm:text-sm font-bold text-[#EAECEF] leading-relaxed">${escapeHtml(be.verdictLine)}</p>
      </div>
    </div>
  `;

  // Sync Instant Ministry +50% Switch
  const minSw = document.getElementById('tr-ministry-switch');
  const minSub = document.getElementById('tr-ministry-switch-sub');
  const minOn = Boolean(state.tempBuffs.ministry50);
  if (minSw) {
    minSw.classList.toggle('is-on', minOn);
    minSw.setAttribute('aria-pressed', String(minOn));
  }
  if (minSub) {
    const mc = r.ministryComparison;
    if (mc && mc.extraTroops > 0 && r.mode === 'by_speedups') {
      minSub.textContent = minOn
        ? `${t('v25.ministrySwitchOn')} (+${fmtNum(mc.extraTroops)} ${isEn ? 'troops' : 'جندي'} • -${mc.realTimeSavedPct.toFixed(1)}%)`
        : `${t('v25.ministrySwitchOff')} (+${fmtNum(mc.extraTroops)} ${isEn ? 'troops' : 'جندي'})`;
    } else {
      minSub.textContent = minOn ? t('v25.ministrySwitchOn') : t('v25.ministrySwitchOff');
    }
  }

  const secBox = document.getElementById('calc-results-secondary');
  if (secBox) {
    secBox.innerHTML = `
      <div class="kpi-strip">
        <div class="kpi-cell">
          <span class="text-xs text-muted block">${escapeHtml(t('step4.secTimeTitle'))}</span>
          <strong class="tabular-big text-xl font-extrabold text-[#EAECEF] mt-1 block">${escapeHtml(formatDurationAr(r.totalSec))}</strong>
          <span class="text-xs text-muted mono-num block mt-1">${escapeHtml(t('step4.secMins', { mins: fmtNum(Math.ceil(r.totalSec / 60)) }))}</span>
        </div>

        <div class="kpi-cell">
          <span class="text-xs text-muted block">${escapeHtml(t('step4.secBatchesTitle'))}</span>
          <strong class="tabular-big text-xl font-extrabold text-[#EAECEF] mt-1 block">${escapeHtml(t('step4.secBatchesVal', { count: fmtNum(batchesRounded) }))}</strong>
          <span class="text-xs text-muted mono-num block mt-1">${escapeHtml(t('step4.secBatchesSub', { exact: batchesExact, size: fmtNum(r.cal.effectiveBatchSize) }))}</span>
        </div>
      </div>

      <div class="flex items-start gap-2.5 pt-1 text-xs text-[#B4BAC5]">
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

  // Render Smart Training Radar inside Advanced Drawer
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
          <div class="space-y-3">
            <div class="space-y-1.5">
              <div class="flex flex-wrap items-baseline justify-between gap-2 text-xs">
                <span class="font-bold ${promoWins ? 'text-accent-2' : 'text-[#EAECEF]'}">${escapeHtml(t('step4.cmpPromoHead', { from: state.promoteFromTier, to: state.promoteToTier }))}</span>
                <span class="mono-num text-[#EAECEF]"><strong>${c.pointsReady ? fmtNum(c.promoPtsPerHour) : '—'}</strong> <span class="text-muted">${escapeHtml(t('step4.cmpPtsPerHr'))}</span></span>
              </div>
              <div class="kinetic-bar-track"><div class="kinetic-bar-fill ${promoWins ? 'is-winner' : ''}" data-bar-scale="${(promoPctBar / 100).toFixed(3)}" style="transform: scaleX(${(promoPctBar / 100).toFixed(3)})"></div></div>
            </div>
            <div class="space-y-1.5">
              <div class="flex flex-wrap items-baseline justify-between gap-2 text-xs">
                <span class="font-bold ${!promoWins && c.pointsReady ? 'text-accent-2' : 'text-[#B4BAC5]'}">${escapeHtml(t('step4.cmpFreshHead', { to: state.promoteToTier }))}</span>
                <span class="mono-num text-[#B4BAC5]"><strong class="text-[#EAECEF]">${c.pointsReady ? fmtNum(c.freshPtsPerHour) : '—'}</strong> <span class="text-muted">${escapeHtml(t('step4.cmpPtsPerHr'))}</span></span>
              </div>
              <div class="kinetic-bar-track"><div class="kinetic-bar-fill ${!promoWins && c.pointsReady ? 'is-winner' : ''}" data-bar-scale="${(freshPctBar / 100).toFixed(3)}" style="transform: scaleX(${(freshPctBar / 100).toFixed(3)})"></div></div>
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

  const step3Panel = document.getElementById('wizard-step-3');
  if (step3Panel && window.TACTIKOPS_MOTION) {
    window.TACTIKOPS_MOTION.hydrateCounters(step3Panel);
    window.TACTIKOPS_MOTION.hydrateAnimatedBars(step3Panel);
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
  if (navigator.clipboard && window.isSecureContext && typeof navigator.clipboard.writeText === 'function') {
    navigator.clipboard.writeText(text)
      .then(() => showToast(msg, 'success'))
      .catch(() => fallbackCopy(text, msg));
  } else {
    fallbackCopy(text, msg);
  }
}

function fallbackCopy(text, msg) {
  let ok = false;
  let ta = null;
  try {
    ta = document.createElement('textarea');
    ta.value = String(text ?? '');
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '0';
    ta.style.left = '-9999px';
    ta.style.opacity = '0';
    ta.style.fontSize = '16px';
    document.body.appendChild(ta);
    ta.focus({ preventScroll: true });
    ta.select();
    ta.setSelectionRange(0, 99999);
    ok = Boolean(document.execCommand('copy'));
  } catch {
    ok = false;
  } finally {
    if (ta && ta.parentNode) ta.parentNode.removeChild(ta);
  }
  if (ok) {
    showToast(msg, 'success');
  } else {
    showToast(
      getLang() === 'en'
        ? 'Copy blocked by browser — select and copy manually.'
        : 'تعذّر النسخ التلقائي — حدّد النص وانسخه يدوياً.',
      'info'
    );
  }
  return ok;
}

// ---------------------------------------------------------------------
// 9B. SHARED iOS-SAFARI-HARDENED PNG EXPORT & FALLBACK PREVIEW MODAL
// ---------------------------------------------------------------------
let _canvasFontsReady = false;
let _pngPreviewState = { objectUrl: '', blob: null, filename: 'tactikops-export.png' };

function preloadCanvasFontsEarly() {
  if (_canvasFontsReady) return;
  try {
    if (document.fonts && document.fonts.status === 'loaded') {
      _canvasFontsReady = true;
      return;
    }
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => { _canvasFontsReady = true; }).catch(() => {});
    }
  } catch {}
}

function ensureCanvasFontsQuick(callback) {
  if (_canvasFontsReady || !document.fonts || document.fonts.status === 'loaded' || !document.fonts.ready) {
    _canvasFontsReady = true;
    callback();
    return;
  }
  let settled = false;
  const finish = () => {
    if (settled) return;
    settled = true;
    callback();
  };
  const timer = setTimeout(finish, 120);
  document.fonts.ready.then(() => {
    _canvasFontsReady = true;
    clearTimeout(timer);
    finish();
  }).catch(() => {
    clearTimeout(timer);
    finish();
  });
}

function isIosOrInAppExportEnv() {
  const ua = String(navigator.userAgent || '');
  const isIos = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && (navigator.maxTouchPoints || 0) > 1);
  const isInApp = /FBAN|FBAV|Instagram|Line\/|MicroMessenger|Snapchat|Twitter|TikTok|WhatsApp|Telegram/i.test(ua);
  const isTouch = isIos || isInApp || Boolean(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
  return { isIos, isInApp, isTouch };
}

function closePngPreviewModal() {
  closeModal('modal-png-preview');
  const img = document.getElementById('png-preview-img');
  if (img) img.removeAttribute('src');
  if (_pngPreviewState.objectUrl) {
    const oldUrl = _pngPreviewState.objectUrl;
    _pngPreviewState.objectUrl = '';
    setTimeout(() => { try { URL.revokeObjectURL(oldUrl); } catch {} }, 1500);
  }
  _pngPreviewState.blob = null;
}

function openPngPreviewModal(blob, filename) {
  if (_pngPreviewState.objectUrl) {
    try { URL.revokeObjectURL(_pngPreviewState.objectUrl); } catch {}
  }
  const objectUrl = URL.createObjectURL(blob);
  _pngPreviewState = { objectUrl, blob, filename: filename || 'tactikops-export.png' };

  const isAr = getLang() === 'ar';
  const titleEl = document.getElementById('png-preview-title');
  const hintEl = document.getElementById('png-preview-hint');
  const imgEl = document.getElementById('png-preview-img');
  const dlEl = document.getElementById('png-preview-download-link');
  const shareBtn = document.getElementById('png-preview-share-btn');

  if (titleEl) titleEl.textContent = isAr ? 'حفظ الصورة' : 'Save Image';
  if (hintEl) hintEl.textContent = isAr ? 'اضغط مطوّلاً على الصورة لحفظها في جهازك' : 'Long-press the image to save it to your device';
  if (imgEl) {
    imgEl.src = objectUrl;
    imgEl.alt = filename || 'TactikOps Export';
  }
  if (dlEl) {
    dlEl.href = objectUrl;
    dlEl.download = _pngPreviewState.filename;
    dlEl.textContent = isAr ? 'تنزيل مباشر' : 'Direct Download';
  }
  if (shareBtn) {
    let canShareFile = false;
    try {
      if (typeof File === 'function' && navigator.share && navigator.canShare) {
        const f = new File([blob], _pngPreviewState.filename, { type: 'image/png' });
        canShareFile = Boolean(navigator.canShare({ files: [f] }));
      }
    } catch {}
    shareBtn.classList.toggle('hidden', !canShareFile);
    shareBtn.textContent = isAr ? 'مشاركة / حفظ' : 'Share / Save';
  }
  openModal('modal-png-preview');
}

function sharePreviewPng() {
  if (!_pngPreviewState.blob || typeof File !== 'function' || !navigator.share || !navigator.canShare) return;
  try {
    const file = new File([_pngPreviewState.blob], _pngPreviewState.filename, { type: 'image/png' });
    if (navigator.canShare({ files: [file] })) {
      navigator.share({ files: [file], title: _pngPreviewState.filename }).catch(() => {});
    }
  } catch {}
}

function exportCanvasPngSafe(canvas, filename, successToastMsg) {
  if (!canvas) return;
  const safeName = String(filename || 'tactikops-export.png');
  const env = isIosOrInAppExportEnv();

  const handleBlob = blob => {
    if (!blob) {
      showToast(getLang() === 'en' ? 'Could not generate PNG image.' : 'تعذّر إنشاء صورة PNG.', 'info');
      return;
    }

    // Touch / iOS / In-App: prefer native Web Share Sheet when supported
    if (env.isTouch && typeof File === 'function' && navigator.share && navigator.canShare) {
      try {
        const file = new File([blob], safeName, { type: 'image/png' });
        if (navigator.canShare({ files: [file] })) {
          navigator.share({ files: [file], title: safeName })
            .then(() => {
              if (successToastMsg) showToast(successToastMsg, 'success');
            })
            .catch(err => {
              if (err && err.name === 'AbortError') return;
              openPngPreviewModal(blob, safeName);
            });
          return;
        }
      } catch {
        // Fall through to preview modal / objectURL download
      }
    }

    // iOS Safari or In-App WebView without share sheet: guaranteed long-press preview modal
    if (env.isIos || env.isInApp) {
      openPngPreviewModal(blob, safeName);
      return;
    }

    // Standard Desktop / Android Chrome: ObjectURL download with delayed revoke + preview fallback on error
    try {
      const objectUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = objectUrl;
      a.download = safeName;
      a.rel = 'noopener';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => { try { URL.revokeObjectURL(objectUrl); } catch {} }, 60000);
      if (successToastMsg) showToast(successToastMsg, 'success');
    } catch {
      openPngPreviewModal(blob, safeName);
    }
  };

  if (typeof canvas.toBlob === 'function') {
    canvas.toBlob(blob => {
      if (blob) {
        handleBlob(blob);
        return;
      }
      // Rare fallback if toBlob yields null
      try {
        const dataUrl = canvas.toDataURL('image/png');
        fetch(dataUrl).then(r => r.blob()).then(handleBlob).catch(() => handleBlob(null));
      } catch {
        handleBlob(null);
      }
    }, 'image/png');
  } else {
    try {
      const dataUrl = canvas.toDataURL('image/png');
      fetch(dataUrl).then(r => r.blob()).then(handleBlob).catch(() => handleBlob(null));
    } catch {
      handleBlob(null);
    }
  }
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
  const totalTabs = 3 + (proUnlocked ? 1 : 0); // Training + Leviathan Trap + Top-Up (+ optional Pro)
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
  if (runtime.viewMode === 'bento') renderBentoBottomRow();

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
  if (!['G1', 'G2', 'G3', 'G4'].includes(genId)) return;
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
  state.heroGen = ['G1', 'G2', 'G3', 'G4'].includes(runtime.obDraftHeroGen) ? runtime.obDraftHeroGen : '';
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
  renderStep3All();
  if (runtime.currentStep === 3) renderResultsScreen();
  renderBentoHud();
  showToast(t('toasts.serverSaved'), 'success');
}

function skipServerOnboarding() {
  markServerOnboardingCompleted();
  closeModal('modal-onboarding');
  renderServerTacticalStrip();
}

function populateStartDaySelect(selectId) {
  const sel = document.getElementById(selectId);
  if (!sel) return;
  const days = getLang() === 'en' ? WEEKDAYS_EN : WEEKDAYS_AR;
  const cur = Number.isInteger(state.duelStartWeekday) ? state.duelStartWeekday : DEFAULT_DUEL_START_WEEKDAY;
  const prefix = t('decision.startDayLabel');
  sel.innerHTML = days.map((name, idx) =>
    `<option value="${idx}" ${idx === cur ? 'selected' : ''}>${escapeHtml(prefix)} ${escapeHtml(name)}</option>`
  ).join('');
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
  const { tracked, realStatus, decision } = getCohortDuelContext(new Date());

  populateStartDaySelect('ch01-start-day-select');
  populateStartDaySelect('strip-start-day-select');

  // Sync Realistic Event Status ("غير نشط الآن — يبدأ [اليوم]") + Verification Badge in Chapter 01 & Decision Bar
  const statusDotCls = `decision-dot ${realStatus.isActive ? 'is-train' : 'is-rest'}`;
  const ch01Dot = document.getElementById('ch01-event-dot');
  const ch01Txt = document.getElementById('ch01-event-status-text');
  const ch01Badge = document.getElementById('ch01-event-verify-badge');
  if (ch01Dot) ch01Dot.className = statusDotCls;
  if (ch01Txt) ch01Txt.textContent = realStatus.statusText;
  if (ch01Badge) {
    ch01Badge.textContent = realStatus.badge.label;
    ch01Badge.className = `verify-chip ${realStatus.badge.cls}`;
  }

  const stripDot = document.getElementById('strip-event-dot');
  const stripTxt = document.getElementById('strip-event-status-text');
  const stripBadge = document.getElementById('strip-event-verify-badge');
  if (stripDot) stripDot.className = statusDotCls;
  if (stripTxt) stripTxt.textContent = realStatus.statusText;
  if (stripBadge) {
    stripBadge.textContent = realStatus.badge.label;
    stripBadge.className = `verify-chip ${realStatus.badge.cls}`;
  }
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

function renderDecisionServerControls() {
  const host = document.getElementById('decision-server-controls');
  if (!host) return;
  const now = new Date();
  const { realStatus } = getCohortDuelContext(now);
  const trapCfg = state.allianceTimers?.leviathanTrap || ALLIANCE_TIMERS.leviathanTrap;
  const allianceTag = state.allianceTimers?.allianceTag || '[RIP]';
  const serverNumVal = state.stateNum || '41';
  const isLocallyConfirmed = Boolean(state.confirmedEvents && state.confirmedEvents.alliance_duel);

  const cohortOptions = (SERVER_COHORT_PRESETS || []).map(c =>
    `<option value="${c.id}" ${state.serverCohortId === c.id ? 'selected' : ''}>${escapeHtml(L(c.name))}</option>`
  ).join('');

  const offsetOptions = [-8, -5, -4, -3, 0, 1, 2, 3, 4, 8, 9].map(off =>
    `<option value="${off}" ${Number(state.serverOffsetHours) === off ? 'selected' : ''}>${escapeHtml(formatOffsetLabel(off, getLang()))}</option>`
  ).join('');

  const confirmBtn = realStatus.verification === 'needs_confirm'
    ? `<button type="button" onclick="confirmEventLocal('alliance_duel'); renderDecisionServerControls();" class="bento-confirm-chip">${escapeHtml(t('v24.confirmNowChip'))}</button>`
    : (isLocallyConfirmed
        ? `<button type="button" onclick="unconfirmEventLocal('alliance_duel'); renderDecisionServerControls();" class="bento-confirm-chip is-confirmed">${escapeHtml(t('v24.confirmedChip'))}</button>`
        : '');

  host.innerHTML = `
    <div class="flex flex-wrap items-center justify-between gap-2">
      <strong class="text-xs sm:text-sm font-extrabold text-[#EAECEF]">${escapeHtml(t('v25.serverModalTitle'))}</strong>
      ${confirmBtn}
    </div>
    <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
      <label class="block text-muted">${escapeHtml(t('v25.serverTemplateLabel'))}
        <select onchange="setServerCohort(this.value); renderDecisionServerControls();" class="tactik-input w-full mt-1 px-2.5 py-2 text-xs font-bold">${cohortOptions}</select>
      </label>
      <label class="block text-muted">${escapeHtml(t('v25.serverOffsetLabel'))}
        <select onchange="setServerOffsetHours(this.value); renderDecisionServerControls();" class="tactik-input w-full mt-1 px-2.5 py-2 text-xs font-bold">${offsetOptions}</select>
      </label>
      <label class="block text-muted">${escapeHtml(t('v25.serverWord'))} (#)
        <input type="text" inputmode="numeric" maxlength="8" dir="ltr" value="${escapeHtml(serverNumVal)}" oninput="onServerFieldInput(this.value); renderBentoHud();" class="tactik-input w-full mt-1 px-2.5 py-2 mono-num text-xs font-bold text-center" />
      </label>
      <label class="block text-muted">${escapeHtml(t('v25.trapTimeEditLabel'))}
        <input type="text" maxlength="8" dir="ltr" value="${escapeHtml(trapCfg.serverTime)}" placeholder="19:00:00" onchange="updateAllianceTimerField('trap','serverTime',this.value); renderBentoHud();" class="tactik-input w-full mt-1 px-2.5 py-2 mono-num text-xs font-bold text-center" />
      </label>
    </div>
    <div class="flex items-center justify-between gap-2 text-[11px] text-muted pt-1">
      <span>${escapeHtml(t('v24.allianceTagLabel'))}: <strong class="text-[#EAECEF] ltr-num" dir="ltr">${escapeHtml(allianceTag)}</strong></span>
      <span>${escapeHtml(t('v24.trapCadenceLabel'))}</span>
    </div>
  `;
}

function updateUtcResetCountdown() {
  const el = document.getElementById('utc-reset-countdown');
  const spatialClock = document.getElementById('spatial-reset-clock');
  const wsClock = document.getElementById('workspace-reset-clock');
  const opsClock = document.getElementById('ops-reset-clock');
  const homeReset = document.getElementById('home-reset-clock');
  const moreServerChip = document.getElementById('more-server-chip');
  const localClockEl = document.getElementById('local-reset-clock');

  const now = new Date();
  const clk = getServerClockInfo(now, state.serverOffsetHours);
  const serverLabel = state.stateNum ? `#${state.stateNum}` : (state.allianceTimers?.serverLabel || '#41');

  if (runtime.lastUtcDateKey !== null && runtime.lastUtcDateKey !== clk.serverDateKey) {
    runtime.lastUtcDateKey = clk.serverDateKey;
    renderServerTacticalStrip();
    renderAllianceDuelReminder();
    renderOpsChapter();
    if (runtime.viewMode === 'bento') renderBentoHud();
  } else {
    runtime.lastUtcDateKey = clk.serverDateKey;
  }

  if (moreServerChip) moreServerChip.textContent = serverLabel;
  if (localClockEl) localClockEl.textContent = clk.resetLocalStr;

  const clockStr = clk.resetCountdownStr;
  if (el) el.textContent = clockStr;
  if (spatialClock) spatialClock.textContent = clockStr;
  if (wsClock) wsClock.textContent = clockStr;
  if (opsClock) opsClock.textContent = clockStr;
  if (homeReset) homeReset.textContent = clockStr;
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
    const hasSvs = genVal === 'G3' || genVal === 'G4';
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
  if (!allianceSafe) {
    payload.quickMode = isQuickModeEnabled();
    payload.lastTool = getSafeLastTool();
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

  if (parsed.scope !== 'alliance' && typeof parsed.quickMode === 'boolean') {
    try { localStorage.setItem(STORAGE_QUICK_MODE, parsed.quickMode ? '1' : '0'); } catch {}
    syncQuickModeBtnUi();
  }
  if (parsed.scope !== 'alliance' && typeof parsed.lastTool === 'string') {
    saveLastTool(parsed.lastTool);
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
  if (!['G1', 'G2', 'G3', 'G4'].includes(genId)) return;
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
    if (ep) {
      runtime.setupDraftDuelDay = ep.duelDay;
      if (ep.autoGen) runtime.setupDraftGen = ep.autoGen;
    }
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

  if (['G1', 'G2', 'G3', 'G4'].includes(runtime.setupDraftGen)) {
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
  renderStep3All();
  if (runtime.currentStep === 3) renderResultsScreen();
  renderBentoHud();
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
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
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
  ctx.direction = isAr ? 'rtl' : 'ltr';
  ctx.textAlign = isAr ? 'right' : 'left';
  ctx.fillStyle = '#8A919E';
  ctx.font = '700 17px "IBM Plex Sans Arabic", "JetBrains Mono", sans-serif';
  ctx.fillText(isAr ? 'خطة الأسبوع للتحالف • توقيت UTC' : 'ALLIANCE WEEKLY PLAN • UTC', isAr ? W - 60 : 60, H - 52);

  ctx.direction = 'ltr';
  ctx.textAlign = isAr ? 'left' : 'right';
  ctx.fillStyle = 'rgba(255,176,103,0.85)';
  ctx.font = '700 17px "JetBrains Mono", monospace';
  ctx.fillText('TACTIKOPS • tactikops.pages.dev', isAr ? 60 : W - 60, H - 52);
  ctx.restore();
}

function downloadWeeklyPlanPng() {
  ensureCanvasFontsQuick(() => {
    renderWeeklyPlanCanvas();
    const canvas = document.getElementById('weekly-plan-canvas');
    if (!canvas) return;
    exportCanvasPngSafe(canvas, 'tactikops-alliance-weekly-plan.png', t('weeklyPlan.pngDownloadedToast'));
  });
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
    'modal-war-lock', 'modal-unit-inspector', 'modal-plans', 'modal-about',
    'modal-privacy', 'modal-contact', 'modal-ics-export', 'modal-alliance-plan',
    'modal-png-preview'
  ];
  return ids.some(id => {
    const el = document.getElementById(id);
    return Boolean(el && !el.classList.contains('hidden'));
  });
}

window.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    if (runtime.megaMenuOpen) {
      toggleMegaMenu(false);
      return;
    }
    if (runtime.audioPopoverOpen) {
      toggleAudioStudioPopover(false);
      return;
    }
    const ob = document.getElementById('modal-onboarding');
    if (ob && !ob.classList.contains('hidden')) skipServerOnboarding();
    const ss = document.getElementById('modal-smart-setup');
    if (ss && !ss.classList.contains('hidden')) skipSmartSetup();
    const pngPrev = document.getElementById('modal-png-preview');
    if (pngPrev && !pngPrev.classList.contains('hidden')) closePngPreviewModal();
    if (window.TACTIKOPS_WAR && typeof window.TACTIKOPS_WAR.closeWarModal === 'function') {
      window.TACTIKOPS_WAR.closeWarModal();
    }
    ['modal-unit-inspector', 'modal-decision-drawer', 'modal-war-lock', 'modal-plans', 'modal-about', 'modal-privacy', 'modal-contact', 'modal-ics-export', 'modal-alliance-plan'].forEach(closeModal);
    return;
  }

  // PC Quick Shortcuts (1-4, M), safely ignored inside inputs or open modals
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const tag = String(e.target?.tagName || '').toUpperCase();
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.target?.isContentEditable) return;
  if (hasOpenAppModal()) return;

  if (e.key === 'm' || e.key === 'M') {
    e.preventDefault();
    toggleMegaMenu();
    return;
  }
  if (runtime.megaMenuOpen) return;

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

// ---------------------------------------------------------------------
// 12E. v23 BENTO QUICK-HUD COMMAND DASHBOARD (Matte 90/9/1 • 1-Screen PC)
// ---------------------------------------------------------------------
const BENTO_INNER_SEATS = [
  { id: 'R1-01', gx: 1, gy: 0, ortho: true, dist: 1.58 },
  { id: 'R1-02', gx: 2, gy: 0, ortho: true, dist: 1.58 },
  { id: 'R1-03', gx: 3, gy: 1, ortho: true, dist: 1.58 },
  { id: 'R1-04', gx: 3, gy: 2, ortho: true, dist: 1.58 },
  { id: 'R1-05', gx: 2, gy: 3, ortho: true, dist: 1.58 },
  { id: 'R1-06', gx: 1, gy: 3, ortho: true, dist: 1.58 },
  { id: 'R1-07', gx: 0, gy: 2, ortho: true, dist: 1.58 },
  { id: 'R1-08', gx: 0, gy: 1, ortho: true, dist: 1.58 },
  { id: 'R1-09', gx: 0, gy: 0, ortho: false, dist: 2.12 },
  { id: 'R1-10', gx: 3, gy: 0, ortho: false, dist: 2.12 },
  { id: 'R1-11', gx: 3, gy: 3, ortho: false, dist: 2.12 },
  { id: 'R1-12', gx: 0, gy: 3, ortho: false, dist: 2.12 }
];

function getBentoCalcSnapshot() {
  const tier = TROOP_TIERS.includes(state.troopTier) ? state.troopTier : 'T9';
  const curSpeed = Math.max(0, Number(state.currentSpeedBuffPct) || 0);
  const minBuff = state.tempBuffs.ministry50 ? MINISTRY_BUFF_PCT : 0;
  const tmpBuff = (state.tempBuffs.speed10 ? 10 : 0) + (state.tempBuffs.speed20 ? 20 : 0);
  const baseSec = TIER_BASE_TIME_WEIGHT[tier] || T9_VERIFIED_BASE_TIME_SEC;
  const effSecPerTroop = computeAdditiveTime(baseSec, curSpeed, minBuff, tmpBuff);

  const ev = resolveEventPoints({ ...state, troopMode: 'new', troopTier: tier });
  const tankSec = Math.max(0, Number(state.bentoTankHours) || 0) * 3600;

  let troops = 0;
  let totalSec = 0;
  if (state.bentoTankMode === 'troops') {
    troops = Math.max(0, Math.floor(Number(state.targetTroopCount) || 0));
    totalSec = troops * effSecPerTroop;
  } else {
    totalSec = tankSec;
    troops = effSecPerTroop > 0 ? Math.floor(tankSec / effSecPerTroop) : 0;
  }

  const troopPoints = troops * ev.troopPts;
  const speedPoints = Math.floor(totalSec / 60) * ev.speedupPtsPerMin;
  const totalPoints = troopPoints + speedPoints;
  const fillPct = Math.max(4, Math.min(100, Math.round((totalSec / (168 * 3600)) * 100)));

  return {
    tier,
    curSpeed,
    minBuff,
    effSecPerTroop,
    ev,
    troops,
    totalSec,
    totalHours: Number((totalSec / 3600).toFixed(1)),
    totalPoints,
    fillPct
  };
}

function adjustBentoTankHours(deltaHours) {
  playUiCue('click');
  const cur = state.bentoTankMode === 'troops'
    ? getBentoCalcSnapshot().totalHours
    : (Number(state.bentoTankHours) || 0);
  const next = Math.max(0, Math.min(8760, Number((cur + deltaHours).toFixed(2))));
  state.bentoTankHours = next;
  state.trainingSpeedupHours = next;
  state.generalSpeedupHours = 0;
  state.bentoTankMode = 'speedups';
  state.calcMode = 'by_speedups';
  const totalMins = Math.round(next * 60);
  state.speedDays = Math.floor(totalMins / 1440);
  state.speedHours = Math.floor((totalMins % 1440) / 60);
  state.speedMins = totalMins % 60;
  autoSave();
  renderBentoHud();
  if (runtime.viewMode === 'workspace') {
    renderStep2All();
    if (runtime.currentStep === 3) renderResultsScreen();
  }
}

function setBentoTier(tier) {
  if (!TROOP_TIERS.includes(tier)) return;
  playUiCue('click');
  state.troopMode = 'new';
  state.troopTier = tier;
  autoSave();
  renderBentoHud();
  renderLiveStudioCalc();
}

function setBentoSpeedBuff(pct) {
  playUiCue('click');
  state.currentSpeedBuffPct = Math.max(0, Math.min(5000, Number(pct) || 0));
  autoSave();
  renderBentoHud();
  renderLiveStudioCalc();
}

function runBentoQuickCommand(rawText) {
  const parsed = parseQuickCommand(rawText);
  const inp = document.getElementById('bento-cmd-input');
  if (!parsed || !parsed.ok) {
    showToast(t('v23.bentoCmdInvalid'), 'info');
    return false;
  }

  playUiCue('click');
  if (parsed.type === 'troops') {
    state.troopMode = 'new';
    state.troopTier = parsed.tier;
    state.targetTroopCount = parsed.count;
    state.calcMode = 'by_count';
    state.bentoTankMode = 'troops';
    const snap = getBentoCalcSnapshot();
    state.bentoTankHours = snap.totalHours;
  } else if (parsed.type === 'promote') {
    state.troopMode = 'promote';
    state.promoteFromTier = parsed.fromTier;
    state.promoteToTier = parsed.toTier;
    state.troopTier = parsed.toTier;
    if (parsed.count !== null) {
      state.targetTroopCount = parsed.count;
      state.calcMode = 'by_count';
      state.bentoTankMode = 'troops';
    }
  } else if (parsed.type === 'speedup_delta') {
    adjustBentoTankHours(parsed.deltaHours);
    if (inp) inp.value = '';
    if (runtime.viewMode === 'workspace') goToStep(3, false);
    showToast(t('v23.bentoCmdApplied', { cmd: rawText }), 'success');
    return true;
  } else if (parsed.type === 'speed_buff') {
    state.currentSpeedBuffPct = parsed.speedPct;
  } else if (parsed.type === 'tier') {
    state.troopMode = 'new';
    state.troopTier = parsed.tier;
  } else if (parsed.type === 'count') {
    state.targetTroopCount = parsed.count;
    state.calcMode = 'by_count';
    state.bentoTankMode = 'troops';
    const snap = getBentoCalcSnapshot();
    state.bentoTankHours = snap.totalHours;
  }

  autoSave();
  if (inp) inp.value = '';
  renderBentoHud();
  renderLiveStudioCalc();
  if (runtime.viewMode === 'workspace') {
    goToStep(3, false);
  }
  showToast(t('v23.bentoCmdApplied', { cmd: rawText }), 'success');
  return true;
}

function submitBentoQuickCommand(event) {
  if (event) event.preventDefault();
  const inp = document.getElementById('bento-cmd-input');
  const raw = String(inp?.value || '').trim();
  if (!raw) return;
  runBentoQuickCommand(raw);
}

function highlightBentoMapSeat(seatIndex) {
  runtime.bentoSeatIndex = seatIndex;
  const cells = document.querySelectorAll('#bento-mini-hive .bento-seat-btn');
  cells.forEach(btn => {
    const idx = Number(btn.getAttribute('data-seat-idx'));
    btn.classList.toggle('is-lit', idx === seatIndex);
  });

  const out = document.getElementById('bento-map-seat-readout');
  const seat = BENTO_INNER_SEATS[seatIndex];
  if (!out || !seat) return;

  const isEn = getLang() === 'en';
  const warSummary = (window.TACTIKOPS_WAR && typeof window.TACTIKOPS_WAR.getMiniSummary === 'function')
    ? window.TACTIKOPS_WAR.getMiniSummary()
    : { unlocked: false, ring1: [] };
  const assigned = warSummary.unlocked && warSummary.ring1[seatIndex] ? warSummary.ring1[seatIndex] : null;
  const posTag = seat.ortho
    ? (isEn ? 'Ortho 1.58 (Lead)' : 'متعامد 1.58 (قائد حشد)')
    : (isEn ? 'Corner 2.12 (R1)' : 'زاوية 2.12 (حلقة 1)');

  if (assigned) {
    out.textContent = `${seat.id} • ${assigned.name} • MQS ${assigned.mqs} • ${assigned.att}% • ${posTag}`;
  } else {
    out.textContent = `${seat.id} (${seat.gx},${seat.gy}) • ${posTag}`;
  }
}

function renderBentoBottomRow() {
  const host = document.getElementById('bento-bottom-row');
  if (!host) return;

  const proUnlocked = Boolean(window.TACTIKOPS_PRO && typeof window.TACTIKOPS_PRO.isQaUnlocked === 'function' && window.TACTIKOPS_PRO.isQaUnlocked());
  const units = Array.isArray(STUDIO_UNITS) ? STUDIO_UNITS : [];
  const proAction = proUnlocked ? "enterToolFromDiorama('pro')" : "voteUpcomingTool('pro_vision_scan')";

  host.innerHTML = `
    <section class="bento-pro-strip">
      <div class="min-w-0 space-y-1">
        <div class="flex items-center gap-2 flex-wrap">
          <strong class="font-display text-xs sm:text-sm font-extrabold text-[#EAECEF]">${escapeHtml(t('v24.proStripTitle'))}</strong>
          <span class="status-chip ${proUnlocked ? 'is-qa' : 'is-soon'} ltr-num" dir="ltr">${escapeHtml(proUnlocked ? t('v24.proStripQa') : t('v24.proStripSoon'))}</span>
        </div>
        <p class="text-[11px] text-muted leading-snug">${escapeHtml(t('v24.proStripSub'))}</p>
      </div>
      <button type="button" onclick="${proAction}" class="${proUnlocked ? 'btn-molten' : 'btn-ghost'} px-3 py-2 text-xs font-bold shrink-0">
        <span>${escapeHtml(proUnlocked ? t('studio.openLabBtn') : (hasVotedTool('pro_vision_scan') ? t('upcoming.votedBtn') : t('upcoming.interestBtn')))}</span>
      </button>
    </section>

    <section class="bento-units-strip">
      <div class="flex items-center justify-between gap-2">
        <strong class="font-display text-xs sm:text-sm font-extrabold text-[#EAECEF]">${escapeHtml(t('v24.unitsRowTitle'))}</strong>
        <span class="text-[10.5px] text-muted">${escapeHtml(t('v24.unitsRowSub'))}</span>
      </div>
      <div class="bento-units-grid">
        ${units.map(u => `
          <button type="button" onclick="openUnitInspector('${u.id}')" class="bento-unit-chip">
            <img src="${escapeHtml(u.portrait)}" alt="${escapeHtml(L(u.name))}" width="64" height="72" loading="eager" decoding="async" class="bento-unit-thumb" />
            <div class="min-w-0">
              <strong class="block text-xs font-extrabold text-[#EAECEF] truncate">${escapeHtml(L(u.name))}</strong>
              <span class="block mono-num text-[10px] text-accent-2 truncate" dir="ltr">${escapeHtml(u.code)}</span>
            </div>
          </button>
        `).join('')}
      </div>
    </section>
  `;
}

function renderBentoHud() {
  const now = new Date();
  const clk = getServerClockInfo(now, state.serverOffsetHours);
  const { realStatus, decision } = getCohortDuelContext(now);
  const serverLabel = state.stateNum ? `#${state.stateNum}` : (state.allianceTimers?.serverLabel || '#41');
  const trapCfg = state.allianceTimers?.leviathanTrap || ALLIANCE_TIMERS.leviathanTrap;
  const trapInfo = typeof computeAllianceLeviathanTrap === 'function'
    ? computeAllianceLeviathanTrap(now, trapCfg, state.serverOffsetHours)
    : null;
  const proUnlocked = Boolean(window.TACTIKOPS_PRO && typeof window.TACTIKOPS_PRO.isQaUnlocked === 'function' && window.TACTIKOPS_PRO.isQaUnlocked());

  const srvEl = document.getElementById('home-status-server');
  const clkEl = document.getElementById('home-reset-clock');
  const dayEl = document.getElementById('home-status-day');
  const badgeEl = document.getElementById('home-status-badge');
  const dotEl = document.getElementById('home-status-dot');
  const stripEl = document.getElementById('home-quiet-strip');

  if (srvEl) srvEl.textContent = `${t('v25.serverWord')} ${serverLabel}`;
  if (clkEl) clkEl.textContent = clk.resetCountdownStr;
  if (dayEl) dayEl.textContent = realStatus.statusText;
  if (badgeEl) {
    badgeEl.textContent = realStatus.badge.label;
    badgeEl.className = `verify-chip ${realStatus.badge.cls} shrink-0`;
  }
  if (dotEl) {
    dotEl.className = `decision-dot is-${decision.tone} shrink-0`;
  }

  if (stripEl) {
    const trapShort = trapInfo
      ? `${t('v25.nextTrapLabel')} <strong class="mono-num text-[#C7CDD8] ltr-num" dir="ltr">${escapeHtml(trapInfo.serverTimeStr.slice(0, 5))} (${escapeHtml(trapInfo.nextServerDateDash)})</strong>`
      : '';
    const proAction = proUnlocked
      ? `enterToolFromDiorama('pro')`
      : `voteUpcomingTool('pro_vision_scan')`;
    const proText = proUnlocked ? t('v25.proOpenLink') : t('v25.proSoonLink');

    stripEl.innerHTML = `
      <div class="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span class="inline-flex items-center gap-1.5">
          <span class="text-muted">${escapeHtml(t('v25.todayLabel'))}</span>
          <strong id="home-today-decision" class="font-extrabold ${decision.tone === 'confirm' ? 'text-[#FCA5A5]' : (decision.tone === 'spend' ? 'text-accent-2' : 'text-[#EAECEF]')}">${escapeHtml(decision.word)}</strong>
        </span>
        ${trapShort ? `<span class="text-white/20" aria-hidden="true">•</span><span>${trapShort}</span>` : ''}
      </div>
      <button type="button" id="home-pro-link" onclick="${proAction}" class="home-pro-quiet-link">
        ${escapeHtml(proText)}
      </button>
    `;
  }

  updateUtcResetCountdown();
}

window.setGuidedEvent = setGuidedEvent;
window.setGuidedTier = setGuidedTier;
window.adjustGuidedSpeedups = adjustGuidedSpeedups;
window.clearGuidedSpeedups = clearGuidedSpeedups;
window.setGuidedLevel = setGuidedLevel;
window.toggleGuidedBarracksDeduce = toggleGuidedBarracksDeduce;
window.applyGuidedBarracksDeduction = applyGuidedBarracksDeduction;
window.toggleGuidedMinistrySwitch = toggleGuidedMinistrySwitch;
window.setAdvCalcMode = setAdvCalcMode;
window.renderDecisionServerControls = renderDecisionServerControls;
window.exitBentoQuickHud = exitBentoQuickHud;
window.openBentoQuickHud = openBentoQuickHud;
window.returnToCommandHub = returnToCommandHub;
window.openShowcaseView = openShowcaseView;
window.toggleShowcaseView = toggleShowcaseView;
window.confirmEventLocal = confirmEventLocal;
window.unconfirmEventLocal = unconfirmEventLocal;
window.setServerCohort = setServerCohort;
window.setServerOffsetHours = setServerOffsetHours;
window.toggleBentoTimerEditor = toggleBentoTimerEditor;
window.updateAllianceTimerField = updateAllianceTimerField;
window.runBentoQuickCommand = runBentoQuickCommand;
window.submitBentoQuickCommand = submitBentoQuickCommand;
window.adjustBentoTankHours = adjustBentoTankHours;
window.setBentoTier = setBentoTier;
window.setBentoSpeedBuff = setBentoSpeedBuff;
window.highlightBentoMapSeat = highlightBentoMapSeat;
window.setDuelStartWeekday = setDuelStartWeekday;
window.applyLiveBarracksDeduction = applyLiveBarracksDeduction;
window.onServerAgeAutoGenInput = onServerAgeAutoGenInput;
window.setActiveNonWeeklyEvent = setActiveNonWeeklyEvent;
window.setSeaKingDay = setSeaKingDay;
window.setCombatCheckerMode = setCombatCheckerMode;
window.toggleTrapJoinerHero = toggleTrapJoinerHero;
window.onGarrisonInput = onGarrisonInput;
window.copyTextSafe = copyTextSafe;
window.exportCanvasPngSafe = exportCanvasPngSafe;
window.ensureCanvasFontsQuick = ensureCanvasFontsQuick;
window.closePngPreviewModal = closePngPreviewModal;
window.sharePreviewPng = sharePreviewPng;

// PC Clipboard Paste (Ctrl+V): Text commands in Bento Quick-HUD & Training Workspace + Image paste in Pro Vision Scanner
window.addEventListener('paste', e => {
  const isTrainingWorkspace = runtime.viewMode === 'workspace' && !document.getElementById('wizard-shell')?.classList.contains('hidden');
  if ((runtime.viewMode === 'bento' || isTrainingWorkspace) && !hasOpenAppModal()) {
    const activeEl = document.activeElement;
    const tag = String(activeEl?.tagName || '').toUpperCase();
    const isCmdInput = Boolean(activeEl && activeEl.id === 'bento-cmd-input');
    const isEditable = Boolean(activeEl && (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || activeEl.isContentEditable));
    if (isCmdInput || !isEditable) {
      const txt = e.clipboardData ? String(e.clipboardData.getData('text/plain') || '').trim() : '';
      if (txt && parseQuickCommand(txt).ok) {
        e.preventDefault();
        runBentoQuickCommand(txt);
        return;
      }
    }
  }
  if (window.TACTIKOPS_PRO && typeof window.TACTIKOPS_PRO.handlePaste === 'function') {
    window.TACTIKOPS_PRO.handlePaste(e);
  }
});

// ---------------------------------------------------------------------
// 13. INITIALIZATION (Dashboard-First / + Optional /?view=showcase + Isolated Labs)
// ---------------------------------------------------------------------
window.addEventListener('DOMContentLoaded', () => {
  preloadCanvasFontsEarly();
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

  renderLiveStudioCalc();
  renderUnitGallery();
  renderOpsChapter();
  syncQuickModeBtnUi();
  syncAudioStudioUi();
  if (window.TACTIKOPS_AUDIO && typeof window.TACTIKOPS_AUDIO.subscribe === 'function') {
    window.TACTIKOPS_AUDIO.subscribe(syncAudioStudioUi);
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
  } else if (isShowcaseUrlParam()) {
    openShowcaseView(false, false);
  } else {
    openBentoQuickHud(false);
  }
});
