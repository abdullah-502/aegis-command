/* =====================================================================
   AEGIS COMMAND OS V10 — REAL-TIME 3D VISTA EDITION (js/app.js)
   GSAP 3D Camera Flights • 25-Hero Encyclopedia • Compact + '? تفصيل'
   Strict #04101c Cyan Contrast • Zero Audio • Full localStorage Save
   ===================================================================== */
'use strict';

const {
  ASSETS,
  VERIFIED_SEASONAL_POINTS,
  TROOP_EVENT_PRESETS,
  STAR_STEPS,
  FACTION_BONUS_NOTE,
  HEROES_25,
  JOINER_HERO_TIERS,
  GEN_PRIORITIES,
  DEFAULT_UPGRADE_REF,
  GAMES_CONFIG,
  estimateDaysFromDistrict,
  inferGenFromAge,
  inferGenFromDistrict
} = window.AEGIS_DATA;

// ---------------------------------------------------------------------
// 1. AUTO-SAVE STATE ENGINE (localStorage: aegis_v10_state)
// ---------------------------------------------------------------------
const STORAGE_STATE = 'aegis_v10_state';
const STORAGE_VOTES = 'aegis_v10_votes';

function createDefaultState() {
  return {
    game: 'beacon',
    stateNum: '402',
    districtAgeDays: 85,
    allianceTag: 'TAG',
    manualGen: null,
    renderQuality: 'balanced', // 'smooth' | 'balanced' | 'ultra'

    sheetOpen: false,
    sheetExpanded: false,
    activeStationId: 'rally_sync',
    detailsOpen: false, // Always closed by default ("مختصر وفوري")

    // Station 1: Rally Stage
    rallyTargetType: 'المبنى',
    rallyLeaders: [
      { id: 1, name: 'فريق ألفا', march: 48, offset: 0 },
      { id: 2, name: 'فريق برافو', march: 39, offset: 0 },
      { id: 3, name: 'فريق تشارلي', march: 31, offset: 1 }
    ],
    rallyNextId: 4,
    selectedRallyLeaderId: 1,

    // Station 2: 25 Heroes Encyclopedia Filters
    heroCategory: 'ALL', // 'ALL' | 'support_sa' | 'rally_lead' | 'shelter'
    heroGen: 'ALL',      // 'ALL' | 'G1' | 'G2' | 'G3' | 'G4' | 'ملحمي' | 'نادر'
    heroFaction: 'ALL',  // 'ALL' | 'shielder' | 'ranger' | 'rider'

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
    starIncludeUnlock: true, // 1,075 total (1,065 + 10 unlock)

    // Station 5: Alliance Card Studio (4 Ready Templates)
    cardStudio: {
      template: 'events',
      eventStyle: 'visual',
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
      detailsOpen: false, // Keep compact mode on fresh load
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
  world3dBound: false,
  vistaMode: false,
  rallyTimerRunning: false,
  rallyElapsed: -3,
  rallyTimerRef: null,
  wheelRotation: 0,
  wheelSpinTween: null,
  votes: (() => { try { return JSON.parse(localStorage.getItem(STORAGE_VOTES) || '{}'); } catch { return {}; } })()
};

let state = loadPersistedState();

function autoSave() {
  try {
    localStorage.setItem(STORAGE_STATE, JSON.stringify(state));
  } catch {}
}

function resetAllSavedSession() {
  stopRallyLoops();
  try { localStorage.removeItem(STORAGE_STATE); } catch {}
  state = createDefaultState();
  autoSave();
  closeToolDrawer(true);
  syncTopEntryInputs();
  setRenderQuality(state.renderQuality, true);
  setGame('beacon', true);
  showToast('تمت إعادة ضبط جميع الإعدادات للافتراضي.', 'info');
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

// ---------------------------------------------------------------------
// 2. 3D ENGINE INTEGRATION + VISTA MODE + QUALITY CONTROL
// ---------------------------------------------------------------------
function bindWorld3DEngine() {
  if (runtime.world3dBound || !window.AegisWorld3D) return;
  const container = document.getElementById('world3d-container');
  if (!container) return;

  runtime.world3dBound = true;
  window.AegisWorld3D.init(container, {
    quality: state.renderQuality || 'balanced',
    onObjectClick: (info) => {
      if (!info) return;
      if (info.clickType === 'building' || info.clickType === 'tower') {
        state.rallyTargetType = info.label || 'المبنى';
        autoSave();
        if (state.sheetOpen && state.activeStationId === 'rally_sync') {
          renderToolDrawer();
        }
        showToast(`تم توجيه الكاميرا 3D نحو: ${state.rallyTargetType}`, 'info');
      } else if (info.clickType === 'leader' && info.leaderId) {
        selectRallyLeader(info.leaderId, true);
      }
    },
    onProjectedMarkers: (markers) => {
      renderProjectedRallyMarkers(markers);
    }
  });

  // Apply initial camera preset
  if (state.sheetOpen && GAMES_CONFIG[state.game]?.status === 'live') {
    syncWorld3DForStation(state.activeStationId, true);
  } else {
    window.AegisWorld3D.setRallyMode(false);
    window.AegisWorld3D.flyToPreset('vista', true);
  }
}

window.addEventListener('aegis-world3d-ready', bindWorld3DEngine);

function syncWorld3DForStation(stationId, instant = false) {
  const isRally = state.sheetOpen && stationId === 'rally_sync' && GAMES_CONFIG[state.game]?.status === 'live';
  const markersLayer = document.getElementById('rally-3d-markers');

  if (markersLayer) {
    markersLayer.classList.toggle('hidden', !isRally);
    markersLayer.setAttribute('aria-hidden', isRally ? 'false' : 'true');
    if (!isRally) markersLayer.innerHTML = '';
  }

  if (!window.AegisWorld3D) return;
  window.AegisWorld3D.setRallyMode(isRally);
  if (isRally) {
    const { rows } = computeRallySchedule();
    window.AegisWorld3D.syncRallyLeaders(rows, state.selectedRallyLeaderId);
  }
  window.AegisWorld3D.flyToPreset(state.sheetOpen ? stationId : 'vista', instant);
}

function renderProjectedRallyMarkers(markers) {
  const layer = document.getElementById('rally-3d-markers');
  if (!layer || layer.classList.contains('hidden')) return;
  const maxY = window.innerHeight * 0.54; // Keep markers above the bottom drawer

  layer.innerHTML = markers
    .filter(m => m.x > 30 && m.x < window.innerWidth - 30 && m.y > 68 && m.y < maxY)
    .map(m => {
      if (m.type === 'building') {
        return `<button type="button" onclick="focusRallyStructure('building', 'المبنى')" style="left:${m.x.toFixed(1)}px;top:${m.y.toFixed(1)}px" class="rally-3d-pill is-building">${m.label}</button>`;
      }
      return `<button type="button" onclick="selectRallyLeader(${m.id}, true)" style="left:${m.x.toFixed(1)}px;top:${m.y.toFixed(1)}px" class="rally-3d-pill ${m.selected ? 'is-selected' : ''}">#${m.order} ${escapeHtml(m.label)} • ${m.march}ث</button>`;
    })
    .join('');
}

function toggleVistaMode(enable) {
  runtime.vistaMode = typeof enable === 'boolean' ? enable : !runtime.vistaMode;
  if (runtime.vistaMode && state.sheetOpen) {
    closeToolDrawer(true);
  }
  document.body.classList.toggle('vista-mode', runtime.vistaMode);
  if (runtime.vistaMode && window.AegisWorld3D) {
    window.AegisWorld3D.flyToPreset('vista', false);
  }
}

function setRenderQuality(mode, isInit = false) {
  state.renderQuality = mode;
  if (!isInit) autoSave();
  const labels = { smooth: '120Hz', balanced: 'متوازن', ultra: 'فائق' };
  const mobBtn = document.getElementById('mobile-quality-btn');
  if (mobBtn) mobBtn.textContent = labels[mode] || 'متوازن';
  document.querySelectorAll('.quality-btn').forEach(btn => {
    const active = btn.getAttribute('data-quality') === mode;
    btn.className = active
      ? 'quality-btn px-2.5 py-1 rounded-full text-xs is-active-cyan'
      : 'quality-btn px-2.5 py-1 rounded-full text-xs font-semibold text-slate-300 hover:text-white';
  });
  if (window.AegisWorld3D) {
    window.AegisWorld3D.setQuality(mode);
  }
}

function cycleRenderQuality() {
  const order = ['smooth', 'balanced', 'ultra'];
  const next = order[(order.indexOf(state.renderQuality) + 1) % order.length];
  setRenderQuality(next);
  const names = { smooth: 'سلس 120Hz', balanced: 'متوازن', ultra: 'فائق' };
  showToast(`جودة العرض: ${names[next]}`, 'info');
}

// ---------------------------------------------------------------------
// 3. TOOL DRAWER & OPTIONAL DETAILS TOGGLE
// ---------------------------------------------------------------------
function openStation(stationId, instant = false) {
  const stations = GAMES_CONFIG[state.game]?.stations || [];
  const st = stations.find(s => s.id === stationId) || stations[0];
  if (!st) return;

  if (runtime.vistaMode) toggleVistaMode(false);
  if (state.activeStationId !== st.id) {
    state.detailsOpen = false; // Always open compact on station switch
  }

  state.activeStationId = st.id;
  state.sheetOpen = true;
  autoSave();

  document.body.classList.add('sheet-open');
  document.body.classList.toggle('sheet-expanded', !!state.sheetExpanded);
  document.getElementById('tool-drawer')?.setAttribute('aria-hidden', 'false');

  syncWorld3DForStation(st.id, instant);
  renderToolDrawer();
  renderBottomDock();
}

function closeToolDrawer(instant = false) {
  state.sheetOpen = false;
  state.sheetExpanded = false;
  state.detailsOpen = false;
  autoSave();

  document.body.classList.remove('sheet-open', 'sheet-expanded');
  document.getElementById('tool-drawer')?.setAttribute('aria-hidden', 'true');
  const expBtn = document.getElementById('sheet-expand-btn');
  if (expBtn) expBtn.textContent = 'توسيع ⤢';

  syncWorld3DForStation('vista', instant);
  renderBottomDock();
}

function toggleSheetExpand() {
  state.sheetExpanded = !state.sheetExpanded;
  autoSave();
  document.body.classList.toggle('sheet-expanded', state.sheetExpanded);
  const btn = document.getElementById('sheet-expand-btn');
  if (btn) btn.textContent = state.sheetExpanded ? 'مدمج ⤡' : 'توسيع ⤢';
}

function toggleToolDetails() {
  state.detailsOpen = !state.detailsOpen;
  renderToolDrawer();
}

window.addEventListener('keydown', (e) => {
  if (['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
  if (e.key === 'Escape') {
    const modal = document.getElementById('hero-detail-modal');
    if (modal && !modal.classList.contains('hidden')) {
      closeHeroDetailModal();
    } else if (runtime.vistaMode) {
      toggleVistaMode(false);
    } else if (state.sheetOpen) {
      closeToolDrawer();
    }
  }
});

// ---------------------------------------------------------------------
// 4. TOP ENTRY BAR (DISTRICT -> AUTO GEN + BOTTOM DOCK)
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

  if (hintEl) hintEl.textContent = getGenAgeLabel(gen);
  if (pillsBox) {
    pillsBox.innerHTML = ['G1', 'G2', 'G3', 'G4'].map(g => `
      <button type="button" onclick="setManualGen('${g}')" class="px-2.5 py-1 rounded-lg mono-num text-xs transition-colors ${gen === g ? 'is-active-cyan' : 'bg-[#0b1629] text-slate-300 hover:text-white border border-slate-700 font-bold'}">${g}</button>
    `).join('');
  }
}

function renderBottomDock() {
  const grid = document.getElementById('floating-stations-grid');
  const stations = GAMES_CONFIG[state.game]?.stations || [];
  if (!grid) return;

  grid.innerHTML = stations.map(st => {
    const active = state.sheetOpen && state.activeStationId === st.id;
    return `
      <button type="button" onclick="openStation('${st.id}')" class="station-dock-btn ${active ? 'is-active' : ''}">
        <span class="flex items-center gap-2 truncate">
          <span class="text-base">${st.icon}</span>
          <span class="truncate">${st.shortTitle}</span>
        </span>
        <span class="mono-num text-xs opacity-75 shrink-0">${st.num}</span>
      </button>
    `;
  }).join('');
}

// ---------------------------------------------------------------------
// 5. TOOL DRAWER RENDERER (5 STATIONS — COMPACT + OPTIONAL "? تفصيل")
// ---------------------------------------------------------------------
function renderToolDrawer() {
  const stations = GAMES_CONFIG[state.game]?.stations || [];
  const st = stations.find(s => s.id === state.activeStationId) || stations[0];
  if (!st) return;

  const numEl = document.getElementById('sheet-station-num');
  const titleEl = document.getElementById('sheet-station-title');
  const tabsEl = document.getElementById('sheet-station-tabs');
  const bodyEl = document.getElementById('sheet-body');
  const detBtn = document.getElementById('sheet-details-btn');

  if (numEl) numEl.textContent = st.num;
  if (titleEl) titleEl.textContent = st.title;
  if (detBtn) {
    detBtn.className = state.detailsOpen
      ? 'px-3 py-1.5 rounded-full text-xs sm:text-sm is-active-amber'
      : 'px-3 py-1.5 rounded-full bg-[#0d1c33] hover:bg-[#142b4d] border border-amber-400/50 text-amber-200 text-xs sm:text-sm font-bold transition-colors';
    detBtn.textContent = state.detailsOpen ? 'إخفاء التفصيل ✕' : '؟ تفصيل';
  }

  if (tabsEl) {
    tabsEl.innerHTML = stations.map(s => `
      <button type="button" onclick="openStation('${s.id}')" class="px-3.5 py-1.5 rounded-full text-sm whitespace-nowrap transition-colors shrink-0 ${s.id === st.id ? 'is-active-cyan' : 'bg-[#0b1629] text-slate-200 hover:text-white border border-slate-700 font-semibold'}">
        ${s.icon} ${s.shortTitle}
      </button>
    `).join('');
  }

  if (!bodyEl) return;
  if (st.id === 'rally_sync') {
    bodyEl.innerHTML = renderRallySheet();
    updateRallyResultsDOM();
  } else if (st.id === 'joiner_heroes') {
    bodyEl.innerHTML = renderHeroesEncyclopediaSheet();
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
// STATION 1: 3D RALLY STAGE (CAMERA ZOOM + 3D ARCS + SHADER SHOCKWAVE)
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

function renderRallySheet() {
  const { impactBase, rows } = computeRallySchedule();
  const structures = [
    { key: 'building', label: 'المبنى', icon: '🏛️' },
    { key: 'tower_nw', label: 'برج الشمال الغربي', icon: '🗼' },
    { key: 'tower_ne', label: 'برج الشمال الشرقي', icon: '🗼' },
    { key: 'tower_sw', label: 'برج الجنوب الغربي', icon: '🗼' },
    { key: 'tower_se', label: 'برج الجنوب الشرقي', icon: '🗼' }
  ];

  return `
    <div class="space-y-3.5">
      <!-- Optional Details (Closed by Default) -->
      ${state.detailsOpen ? `
        <div class="p-3.5 rounded-xl bg-[#08172b] border border-sky-400/45 text-sm space-y-1.5">
          <p class="font-bold text-sky-200">🛡️ ${JOINER_HERO_TIERS.ruleText}</p>
          <p class="text-rose-300 font-bold">⛔ ${JOINER_HERO_TIERS.warningText}</p>
          <p class="text-slate-300">انقر على المبنى أو أي برج دفاعي أو علامة قائد في المشهد 3D أعلاه لتقريب الكاميرا نحوه، ثم اضغط «محاكاة الإطلاق» لرؤية أقواس الطاقة 3D ونبضة الدرع.</p>
        </div>
      ` : ''}

      <!-- Quick 3D Camera Targets + 3D Launch Action -->
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          ${structures.map(t => `
            <button type="button" onclick="focusRallyStructure('${t.key}', '${t.label}')" class="px-3 py-1.5 rounded-xl text-xs sm:text-sm whitespace-nowrap transition-colors ${state.rallyTargetType === t.label ? 'is-active-amber' : 'bg-[#0b1629] border border-slate-700 text-slate-200 hover:text-white font-semibold'}">
              ${t.icon} ${t.label}
            </button>
          `).join('')}
        </div>

        <div class="flex items-center gap-1.5">
          <button type="button" onclick="triggerRally3DSimulation()" id="rally-sim-btn" class="btn-ocean px-4 py-2 rounded-xl text-sm flex items-center gap-1.5">
            <span>⚡</span><span>محاكاة الإطلاق</span>
          </button>
          <button type="button" onclick="toggleRallyTimer()" id="rally-timer-btn" class="px-3 py-2 rounded-xl bg-[#0d1c33] hover:bg-[#142b4d] border border-slate-600 text-sm font-bold text-white">
            ${runtime.rallyTimerRunning ? 'إيقاف ⏹' : 'عدّ حي ▶'}
          </button>
          <button type="button" onclick="resetRallyTimer()" class="px-2.5 py-2 rounded-xl bg-[#0b1629] border border-slate-700 text-sm font-bold text-slate-200">↺</button>
        </div>
      </div>

      <!-- Compact Summary Strip -->
      <div class="grid grid-cols-3 gap-2 text-center">
        <div class="p-2.5 rounded-xl aegis-card">
          <span class="text-xs text-slate-300 block">وقت الاصطدام</span>
          <strong id="rally-clock-display" class="mono-num text-base text-sky-300">T+${impactBase}s</strong>
        </div>
        <div class="p-2.5 rounded-xl aegis-card">
          <span class="text-xs text-slate-300 block">القادة</span>
          <strong class="mono-num text-base text-white">${rows.length}</strong>
        </div>
        <div class="p-2.5 rounded-xl aegis-card border-amber-400/40">
          <span class="text-xs text-amber-200 block">الهدف</span>
          <strong class="text-sm text-amber-300 truncate block">${escapeHtml(state.rallyTargetType)}</strong>
        </div>
      </div>

      <!-- Leaders Editor -->
      <div class="flex items-center justify-between">
        <span class="text-sm font-bold text-white">قادة الحشد (اضغط على قائد لتوجيه الكاميرا)</span>
        <button type="button" onclick="addRallyLeader()" class="btn-cyan px-3 py-1 rounded-xl text-xs">+ إضافة قائد</button>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
        ${state.rallyLeaders.map(l => {
          const isSel = state.selectedRallyLeaderId === l.id;
          return `
            <div onclick="selectRallyLeader(${l.id}, true)" class="p-3 rounded-xl border cursor-pointer space-y-2 transition-colors ${isSel ? 'bg-[#0b223d] border-sky-400' : 'aegis-card hover:border-slate-500'}">
              <div class="flex items-center justify-between gap-2">
                <input type="text" value="${escapeHtml(l.name)}" onclick="event.stopPropagation()" oninput="updateRallyField(${l.id}, 'name', this.value)" class="aegis-input flex-1 rounded-lg px-2 py-1 text-sm" />
                <button type="button" onclick="event.stopPropagation(); removeRallyLeader(${l.id})" ${state.rallyLeaders.length <= 1 ? 'disabled' : ''} class="w-7 h-7 rounded-lg bg-rose-950 text-rose-200 border border-rose-500/40 text-xs font-bold disabled:opacity-30">✕</button>
              </div>
              <div class="grid grid-cols-2 gap-2">
                <div>
                  <span class="text-xs text-slate-300 block mb-1">المسير (ث)</span>
                  <div class="flex items-center gap-1">
                    <button type="button" onclick="event.stopPropagation(); stepRallyField(${l.id}, 'march', -1)" class="stepper-btn">-</button>
                    <input id="rally-march-${l.id}" type="number" min="1" value="${l.march}" onclick="event.stopPropagation()" oninput="updateRallyField(${l.id}, 'march', this.value)" class="aegis-input w-full rounded-lg px-1 py-1 text-sm mono-num text-center" />
                    <button type="button" onclick="event.stopPropagation(); stepRallyField(${l.id}, 'march', 1)" class="stepper-btn">+</button>
                  </div>
                </div>
                <div>
                  <span class="text-xs text-slate-300 block mb-1">فارق (+ث)</span>
                  <div class="flex items-center gap-1">
                    <button type="button" onclick="event.stopPropagation(); stepRallyField(${l.id}, 'offset', -1)" class="stepper-btn">-</button>
                    <input id="rally-offset-${l.id}" type="number" min="0" value="${l.offset}" onclick="event.stopPropagation()" oninput="updateRallyField(${l.id}, 'offset', this.value)" class="aegis-input w-full rounded-lg px-1 py-1 text-sm mono-num text-center" />
                    <button type="button" onclick="event.stopPropagation(); stepRallyField(${l.id}, 'offset', 1)" class="stepper-btn">+</button>
                  </div>
                </div>
              </div>
            </div>
          `;
        }).join('')}
      </div>

      <div id="rally-schedule-output" class="space-y-1.5"></div>

      <button type="button" onclick="copyRallyPlan()" class="btn-amber w-full py-2.5 rounded-xl text-sm">
        نسخ خطة الإطلاق للواتساب / ديسكورد
      </button>
    </div>
  `;
}

function focusRallyStructure(key, label) {
  state.rallyTargetType = label;
  autoSave();
  if (window.AegisWorld3D) window.AegisWorld3D.focusBuildingOrTower(key);
  renderToolDrawer();
}

function selectRallyLeader(id, flyCam = false) {
  state.selectedRallyLeaderId = id;
  autoSave();
  if (window.AegisWorld3D) {
    const { rows } = computeRallySchedule();
    window.AegisWorld3D.syncRallyLeaders(rows, id);
    if (flyCam) window.AegisWorld3D.focusLeaderById(id);
  }
  if (state.sheetOpen && state.activeStationId === 'rally_sync') {
    renderToolDrawer();
  }
}

function addRallyLeader() {
  const id = state.rallyNextId++;
  state.rallyLeaders.push({ id, name: `فريق ${state.rallyLeaders.length + 1}`, march: 35, offset: 0 });
  state.selectedRallyLeaderId = id;
  autoSave();
  if (window.AegisWorld3D) window.AegisWorld3D.syncRallyLeaders(computeRallySchedule().rows, id);
  renderToolDrawer();
}

function removeRallyLeader(id) {
  if (state.rallyLeaders.length <= 1) return;
  state.rallyLeaders = state.rallyLeaders.filter(l => l.id !== id);
  if (state.selectedRallyLeaderId === id) state.selectedRallyLeaderId = state.rallyLeaders[0].id;
  autoSave();
  if (window.AegisWorld3D) window.AegisWorld3D.syncRallyLeaders(computeRallySchedule().rows, state.selectedRallyLeaderId);
  renderToolDrawer();
}

function updateRallyField(id, field, val) {
  const l = state.rallyLeaders.find(x => x.id === id);
  if (!l) return;
  l[field] = field === 'name' ? val : Math.max(field === 'march' ? 1 : 0, parseInt(val, 10) || 0);
  autoSave();
  if (window.AegisWorld3D) window.AegisWorld3D.syncRallyLeaders(computeRallySchedule().rows, state.selectedRallyLeaderId);
  updateRallyResultsDOM();
}

function stepRallyField(id, field, delta) {
  const l = state.rallyLeaders.find(x => x.id === id);
  if (!l) return;
  l[field] = Math.max(field === 'march' ? 1 : 0, (Number(l[field]) || 0) + delta);
  const inp = document.getElementById(`rally-${field}-${id}`);
  if (inp) inp.value = l[field];
  autoSave();
  if (window.AegisWorld3D) window.AegisWorld3D.syncRallyLeaders(computeRallySchedule().rows, state.selectedRallyLeaderId);
  updateRallyResultsDOM();
}

function triggerRally3DSimulation() {
  stopRallyTimer();
  const { rows } = computeRallySchedule();
  if (window.AegisWorld3D) {
    window.AegisWorld3D.flyToPreset('rally_sync');
    window.AegisWorld3D.syncRallyLeaders(rows, state.selectedRallyLeaderId);
    window.AegisWorld3D.fireRallyArcs(3.8, () => {
      showToast(`اصطدام متزامن بـ «${state.rallyTargetType}» مع موجة نبض الدرع!`, 'success');
    });
  } else {
    showToast(`تمت محاكاة إطلاق ${rows.length} قادة نحو «${state.rallyTargetType}»!`, 'success');
  }
}

function stopRallyTimer() {
  runtime.rallyTimerRunning = false;
  if (runtime.rallyTimerRef) { clearInterval(runtime.rallyTimerRef); runtime.rallyTimerRef = null; }
}

function stopRallyLoops() {
  stopRallyTimer();
  if (window.AegisWorld3D) window.AegisWorld3D.clearRallyArcs();
}

function toggleRallyTimer() {
  if (runtime.rallyTimerRunning) { stopRallyTimer(); updateRallyResultsDOM(); return; }
  const { maxImpact } = computeRallySchedule();
  runtime.rallyTimerRunning = true;
  if (runtime.rallyElapsed > maxImpact) runtime.rallyElapsed = -3;
  updateRallyResultsDOM();
  runtime.rallyTimerRef = setInterval(() => {
    runtime.rallyElapsed++;
    updateRallyResultsDOM();
    if (runtime.rallyElapsed === maxImpact && window.AegisWorld3D) {
      window.AegisWorld3D.triggerShieldShockwave();
    }
    if (runtime.rallyElapsed > maxImpact) { stopRallyTimer(); updateRallyResultsDOM(); }
  }, 1000);
}

function resetRallyTimer() {
  stopRallyTimer();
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

  if (clk) {
    clk.textContent = (!runtime.rallyTimerRunning && t === -3)
      ? `T+${impactBase}s`
      : t < 0 ? `استعد ${Math.abs(t)}...` : t <= maxImpact ? `T+${t}s / ${maxImpact}s` : 'اصطدام ✓';
  }
  if (btn) btn.textContent = runtime.rallyTimerRunning ? 'إيقاف ⏹' : 'عدّ حي ▶';

  out.innerHTML = rows.map((r, idx) => `
    <div onclick="selectRallyLeader(${r.id}, true)" class="p-2.5 rounded-xl aegis-card flex items-center justify-between gap-2 cursor-pointer hover:border-sky-400">
      <div>
        <strong class="text-sm text-white">#${idx + 1} ${escapeHtml(r.name)}</strong>
        <span class="text-xs text-slate-300 mono-num mr-2">مسير ${r.march}ث • فارق +${r.offset}ث</span>
      </div>
      <span class="mono-num text-sm font-extrabold ${r.launchAt === 0 ? 'text-emerald-300' : 'text-amber-300'}">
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
    'AEGIS COMMAND V10'
  ];
  copyTextSafe(lines.join('\n'), 'تم نسخ خطة الإطلاق!');
}

// =====================================================================
// STATION 2: 25-HERO ENCYCLOPEDIA + QUICK FILTERS + DETAIL MODAL
// =====================================================================
function getTierBadgeStyle(tier) {
  if (tier === 'S') return 'background:#f59e0b;color:#04101c;font-weight:800;';
  if (tier === 'A') return 'background:#38bdf8;color:#04101c;font-weight:800;';
  if (tier === 'B') return 'background:#22c55e;color:#04101c;font-weight:800;';
  if (tier === 'C') return 'background:#f43f5e;color:#ffffff;font-weight:800;';
  if (tier === 'RES') return 'background:#34d399;color:#04101c;font-weight:800;';
  return 'background:#334155;color:#f8fafc;font-weight:700;';
}

function getTierBadgeLabel(tier) {
  if (tier === 'S') return 'دعم S';
  if (tier === 'A') return 'دعم A';
  if (tier === 'B') return 'دعم B';
  if (tier === 'C') return 'ليس للدعم';
  if (tier === 'RES') return 'موارد ★6';
  return 'صيد/مأوى';
}

function getFilteredHeroes25() {
  return HEROES_25.filter(h => {
    if (state.heroCategory !== 'ALL' && !h.categories.includes(state.heroCategory)) return false;
    if (state.heroGen !== 'ALL' && h.gen !== state.heroGen) return false;
    if (state.heroFaction !== 'ALL' && h.faction !== state.heroFaction) return false;
    return true;
  });
}

function renderHeroesEncyclopediaSheet() {
  const catFilters = [
    { id: 'ALL', label: 'الكل (25)' },
    { id: 'support_sa', label: 'دعم S/A' },
    { id: 'rally_lead', label: 'قادة حشود' },
    { id: 'shelter', label: 'مأوى وموارد' }
  ];
  const genFilters = ['ALL', 'G1', 'G2', 'G3', 'G4', 'ملحمي', 'نادر'];
  const facFilters = [
    { id: 'ALL', label: 'كل الفصائل' },
    { id: 'shielder', label: 'مدرّع' },
    { id: 'ranger', label: 'رامي' },
    { id: 'rider', label: 'فارس' }
  ];

  const list = getFilteredHeroes25();

  return `
    <div class="space-y-3.5">
      <!-- Optional Details Panel (Closed by Default) -->
      ${state.detailsOpen ? `
        <div class="p-4 rounded-xl bg-[#08172b] border border-sky-400/45 space-y-2.5 text-sm">
          <p class="font-bold text-sky-200">🛡️ ${JOINER_HERO_TIERS.ruleText}</p>
          <p class="font-bold text-rose-300">⛔ ${JOINER_HERO_TIERS.warningText}</p>
          <p class="font-bold text-amber-200">⭐ ${FACTION_BONUS_NOTE}</p>
          <p class="text-slate-200">🏝️ <strong>متجر الواحة:</strong> ${GEN_PRIORITIES.oasisNote}</p>
          <p class="text-rose-200">⚠️ ${GEN_PRIORITIES.dailyDealWarning}</p>
          <div class="flex flex-wrap gap-2 pt-1">
            <button type="button" onclick="openCardStudioWithTemplate('joiners')" class="btn-amber px-3.5 py-1.5 rounded-xl text-xs">تصدير أبطال الدعم PNG ⬇</button>
            <button type="button" onclick="openCardStudioWithTemplate('priorities')" class="btn-cyan px-3.5 py-1.5 rounded-xl text-xs">تصدير أولويات الواحة PNG ⬇</button>
          </div>
        </div>
      ` : ''}

      <!-- Quick Filters Row 1: Category -->
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex flex-wrap items-center gap-1.5">
          ${catFilters.map(f => `
            <button type="button" onclick="setHeroFilter('heroCategory', '${f.id}')" class="px-3 py-1.5 rounded-xl text-sm transition-colors ${state.heroCategory === f.id ? 'is-active-cyan' : 'bg-[#0b1629] border border-slate-700 text-slate-200 hover:text-white font-semibold'}">${f.label}</button>
          `).join('')}
        </div>
        <span class="mono-num text-xs font-bold text-sky-300">النتائج: ${list.length} / 25</span>
      </div>

      <!-- Quick Filters Row 2: Gen & Faction -->
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex flex-wrap items-center gap-1">
          ${genFilters.map(g => `
            <button type="button" onclick="setHeroFilter('heroGen', '${g}')" class="px-2.5 py-1 rounded-lg text-xs transition-colors ${state.heroGen === g ? 'is-active-amber' : 'bg-[#0b1629] border border-slate-700 text-slate-300 hover:text-white font-bold'}">${g === 'ALL' ? 'كل الأجيال' : g}</button>
          `).join('')}
        </div>

        <div class="flex items-center gap-1">
          ${facFilters.map(f => `
            <button type="button" onclick="setHeroFilter('heroFaction', '${f.id}')" class="px-2.5 py-1 rounded-lg text-xs transition-colors ${state.heroFaction === f.id ? 'is-active-cyan' : 'bg-[#0b1629] border border-slate-700 text-slate-300 hover:text-white font-bold'}">${f.label}</button>
          `).join('')}
        </div>
      </div>

      <!-- Compact 25-Hero Cards Grid (Click Any Card for Full Detail Modal) -->
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
        ${list.map(h => `
          <button type="button" onclick="openHeroDetailModal('${h.id}')" class="aegis-card hover:border-sky-400 rounded-xl p-3 text-right transition-colors flex flex-col justify-between gap-2">
            <div class="flex items-center justify-between gap-2">
              <div class="flex items-center gap-1.5 min-w-0">
                <strong class="text-base text-white truncate">${h.name}</strong>
                <span class="mono-num text-xs text-slate-400">${h.en}</span>
              </div>
              <span class="px-2 py-0.5 rounded-md text-xs shrink-0" style="${getTierBadgeStyle(h.joinerTier)}">${getTierBadgeLabel(h.joinerTier)}</span>
            </div>
            <div class="flex items-center justify-between gap-2 text-xs">
              <span class="text-sky-300 font-bold">${h.gen} • ${h.factionLabel}</span>
              <span class="text-slate-300 truncate">${h.shortBadge}</span>
            </div>
          </button>
        `).join('')}
      </div>
    </div>
  `;
}

function setHeroFilter(key, val) {
  state[key] = val;
  autoSave();
  renderToolDrawer();
}

function openHeroDetailModal(heroId) {
  const h = HEROES_25.find(x => x.id === heroId);
  const modal = document.getElementById('hero-detail-modal');
  const card = document.getElementById('hero-detail-card');
  if (!h || !modal || !card) return;

  const isWarning = h.joinerTier === 'C' || h.id === 'karina' || h.id === 'daisy';
  card.innerHTML = `
    <div class="flex items-start justify-between gap-3 border-b border-slate-700 pb-3">
      <div>
        <div class="flex items-center gap-2 flex-wrap">
          <h3 class="font-display text-xl font-extrabold text-white">${h.name}</h3>
          <span class="mono-num text-sm text-sky-300">${h.en}</span>
          <span class="px-2.5 py-0.5 rounded-lg text-xs" style="${getTierBadgeStyle(h.joinerTier)}">${getTierBadgeLabel(h.joinerTier)}</span>
        </div>
        <p class="text-sm text-slate-300 mt-1">${h.rarity} • ${h.rankInGen} • الفصيل: <strong class="text-white">${h.factionLabel}</strong></p>
      </div>
      <button type="button" onclick="closeHeroDetailModal()" class="px-3 py-1 rounded-lg bg-[#0d1c33] border border-slate-600 text-sm font-bold text-white">✕</button>
    </div>

    <div class="space-y-3 text-sm">
      <div class="p-3 rounded-xl aegis-card">
        <span class="text-xs font-bold text-sky-300 block mb-1">المهارات والأرقام الموثّقة</span>
        <p class="text-white font-semibold">${h.skills}</p>
      </div>

      <div class="p-3 rounded-xl aegis-card">
        <span class="text-xs font-bold text-emerald-300 block mb-1">أين يُستخدم البطل؟</span>
        <p class="text-slate-100">${h.whereUsed}</p>
      </div>

      <div class="p-3 rounded-xl border ${isWarning ? 'bg-rose-950/60 border-rose-500/60' : 'bg-sky-950/50 border-sky-400/45'}">
        <span class="text-xs font-bold ${isWarning ? 'text-rose-300' : 'text-sky-300'} block mb-1">حالة الخانة الأولى للدعم والتنبيهات</span>
        <p class="${isWarning ? 'text-rose-100 font-bold' : 'text-sky-100 font-semibold'}">${h.joinerWarning}</p>
      </div>

      <div class="p-3 rounded-xl aegis-card">
        <span class="text-xs font-bold text-amber-300 block mb-1">أولوية الشظايا والاستثمار</span>
        <p class="text-slate-100">${h.shardPriority}</p>
      </div>

      <div class="p-3 rounded-xl bg-amber-500/15 border border-amber-400/45 text-amber-100 font-semibold">
        ⭐ ${FACTION_BONUS_NOTE}
      </div>
    </div>

    <button type="button" onclick="closeHeroDetailModal()" class="btn-cyan w-full py-2.5 rounded-xl text-sm">إغلاق بطاقة البطل</button>
  `;

  modal.classList.remove('hidden');
}

function closeHeroDetailModal() {
  document.getElementById('hero-detail-modal')?.classList.add('hidden');
}

function openCardStudioWithTemplate(tpl) {
  state.cardStudio.template = tpl;
  autoSave();
  openStation('event_card');
}

// =====================================================================
// STATION 3: TROOP TRAINING & PROMOTION (FULL UNCROPPED UNIT CARDS)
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
      ${state.detailsOpen ? `
        <div class="p-3.5 rounded-xl bg-[#08172b] border border-sky-400/45 text-sm space-y-1.5">
          <p class="font-bold text-sky-200">✓ جدول الفعاليات الموسمية موثّق رسمياً (T1=5 حتى T10=118).</p>
          <p class="text-slate-200">• في «ملك البحار» و«مبارزة التحالف (VS)» أدخل نقاط الجندي من لعبتك مباشرة (لا نضع أرقاماً تخمينية).</p>
          <p class="text-amber-200">• في وضع الترقية يُحسب الفارق تلقائياً (نقاط الفئة الجديدة − نقاط الفئة القديمة).</p>
        </div>
      ` : ''}

      <div class="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#091324] border border-slate-700">
        <button type="button" onclick="setTroopMode('new')" class="py-2 rounded-lg text-sm transition-colors ${!isPromote ? 'is-active-cyan' : 'text-slate-200 font-bold'}">تدريب جنود جدد</button>
        <button type="button" onclick="setTroopMode('promote')" class="py-2 rounded-lg text-sm transition-colors ${isPromote ? 'is-active-cyan' : 'text-slate-200 font-bold'}">ترقية (Promotion)</button>
      </div>

      <!-- 3 Full Uncropped Unit Cards (object-fit: contain, ZERO rally overlays) -->
      <div class="grid grid-cols-3 gap-2.5">
        ${game.troopClasses.map(c => `
          <button type="button" onclick="setTroopClass('${c.id}')" class="unit-card text-center ${state.troopClass === c.id ? 'is-selected' : ''}">
            <div class="unit-card-img-wrap">
              <img src="${c.img}" alt="${c.label}" />
            </div>
            <div class="p-2 border-t border-slate-800">
              <strong class="text-sm text-white block">${c.label}</strong>
              <span class="mono-num text-xs text-sky-300">${c.en}</span>
            </div>
          </button>
        `).join('')}
      </div>

      <!-- Event Preset Selector -->
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
        ${TROOP_EVENT_PRESETS.map(p => `
          <button type="button" onclick="setTroopEventPreset('${p.id}')" class="p-2 rounded-xl border text-right transition-colors ${state.troopEventPreset === p.id ? 'is-active-cyan' : 'aegis-card text-slate-200'}">
            <strong class="text-xs sm:text-sm block">${p.title}</strong>
            <span class="text-xs ${state.troopEventPreset === p.id ? 'text-[#04101c] opacity-85' : (p.verified ? 'text-emerald-300' : 'text-slate-400')}">${p.badge}</span>
          </button>
        `).join('')}
      </div>

      <!-- Tiers (New vs Promotion) -->
      ${!isPromote ? `
        <div class="space-y-2">
          <div class="grid grid-cols-5 gap-1.5">
            ${game.tiers.filter(t => t.group === 'classic').map(t => `
              <button type="button" onclick="setTroopTier('${t.id}')" class="py-1.5 rounded-lg border mono-num text-sm ${state.troopTier === t.id ? 'is-active-cyan' : 'bg-[#0b1629] border-slate-700 text-slate-200 font-bold'}">${t.label}</button>
            `).join('')}
          </div>
          <div class="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
            ${game.tiers.filter(t => t.group !== 'classic').map(t => `
              <button type="button" onclick="setTroopTier('${t.id}')" class="py-1.5 rounded-lg border mono-num text-xs ${state.troopTier === t.id ? 'is-active-amber' : 'bg-[#0b1629] border-sky-500/35 text-sky-200 font-bold'}">${t.label}</button>
            `).join('')}
          </div>
          <div class="p-2.5 rounded-xl aegis-card flex items-center justify-between gap-2">
            <span class="text-sm text-slate-100 font-semibold">نقاط الجندي (${state.troopTier}):</span>
            <input type="number" min="0" value="${curPt !== null ? curPt : ''}" placeholder="أدخل من لعبتك" oninput="setSavedPointForTier('${preset.id}', '${state.troopTier}', this.value)" class="aegis-input w-32 rounded-lg px-2 py-1 text-sm mono-num text-center" />
          </div>
        </div>
      ` : `
        <div class="p-3 rounded-xl aegis-card border-sky-400/40 space-y-2">
          <div class="grid grid-cols-2 gap-2">
            <select onchange="setPromoteTiers(this.value, state.promoteToTier)" class="aegis-input rounded-lg px-2 py-1.5 text-sm mono-num">
              ${game.tiers.map(t => `<option value="${t.id}" ${state.promoteFromTier === t.id ? 'selected' : ''}>من ${t.label}</option>`).join('')}
            </select>
            <select onchange="setPromoteTiers(state.promoteFromTier, this.value)" class="aegis-input rounded-lg px-2 py-1.5 text-sm mono-num">
              ${game.tiers.map(t => `<option value="${t.id}" ${state.promoteToTier === t.id ? 'selected' : ''}>إلى ${t.label}</option>`).join('')}
            </select>
          </div>
          <div class="grid grid-cols-2 gap-2">
            <input type="number" min="0" value="${fromPt !== null ? fromPt : ''}" placeholder="نقاط ${state.promoteFromTier}" oninput="setSavedPointForTier('${preset.id}', '${state.promoteFromTier}', this.value)" class="aegis-input rounded-lg px-2 py-1 text-sm mono-num text-center" />
            <input type="number" min="0" value="${toPt !== null ? toPt : ''}" placeholder="نقاط ${state.promoteToTier}" oninput="setSavedPointForTier('${preset.id}', '${state.promoteToTier}', this.value)" class="aegis-input rounded-lg px-2 py-1 text-sm mono-num text-center" />
          </div>
          <div id="promote-diff-strip" class="p-2 rounded-lg bg-[#040a14] text-sm text-center"></div>
        </div>
      `}

      <!-- Batch & Speedups -->
      <div class="p-3 rounded-xl aegis-card grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        <div>
          <label class="text-xs text-slate-300 font-semibold block mb-1">جنود الدفعة</label>
          <input id="inp-batchSize" type="number" min="1" value="${state.batchSize}" oninput="state.batchSize=Math.max(1,parseInt(this.value,10)||0); autoSave(); updateTroopCalcDOM()" class="aegis-input w-full rounded-lg px-2 py-1.5 text-sm mono-num text-center" />
        </div>
        <div>
          <label class="text-xs text-slate-300 font-semibold block mb-1">وقت الدفعة (س / د)</label>
          <div class="grid grid-cols-2 gap-1.5">
            <input id="inp-batchHours" type="number" min="0" value="${state.batchHours}" oninput="state.batchHours=Math.max(0,parseInt(this.value,10)||0); autoSave(); updateTroopCalcDOM()" class="aegis-input rounded-lg px-2 py-1.5 text-sm mono-num text-center" />
            <input id="inp-batchMins" type="number" min="0" max="59" value="${state.batchMins}" oninput="state.batchMins=Math.max(0,parseInt(this.value,10)||0); autoSave(); updateTroopCalcDOM()" class="aegis-input rounded-lg px-2 py-1.5 text-sm mono-num text-center" />
          </div>
        </div>
        <div>
          <label class="text-xs text-slate-300 font-semibold block mb-1">التسريعات (ي / س / د)</label>
          <div class="grid grid-cols-3 gap-1">
            <input id="inp-speedDays" type="number" min="0" value="${state.speedDays}" oninput="state.speedDays=Math.max(0,parseInt(this.value,10)||0); autoSave(); updateTroopCalcDOM()" class="aegis-input rounded-lg px-1 py-1.5 text-sm mono-num text-center" />
            <input id="inp-speedHours" type="number" min="0" value="${state.speedHours}" oninput="state.speedHours=Math.max(0,parseInt(this.value,10)||0); autoSave(); updateTroopCalcDOM()" class="aegis-input rounded-lg px-1 py-1.5 text-sm mono-num text-center" />
            <input id="inp-speedMins" type="number" min="0" value="${state.speedMins}" oninput="state.speedMins=Math.max(0,parseInt(this.value,10)||0); autoSave(); updateTroopCalcDOM()" class="aegis-input rounded-lg px-1 py-1.5 text-sm mono-num text-center" />
          </div>
        </div>
      </div>

      <!-- Optional Buffs -->
      <div class="rounded-xl aegis-card overflow-hidden">
        <button type="button" onclick="toggleBuffsSection()" class="w-full px-3.5 py-2.5 flex items-center justify-between text-sm font-bold text-slate-100">
          <span>⚡ تعزيزات سرعة التدريب (اختياري)</span>
          <span class="mono-num text-xs ${activeBuff > 0 ? 'text-emerald-300' : 'text-slate-400'}">${activeBuff > 0 ? `+${activeBuff}%` : 'مغلق'} ${state.buffsOpen ? '▲' : '▼'}</span>
        </button>
        <div class="${state.buffsOpen ? 'block' : 'hidden'} px-3.5 pb-3 pt-1 space-y-1.5 border-t border-slate-800">
          ${Object.entries(state.buffs).map(([k, b]) => `
            <div class="flex items-center justify-between gap-2 p-2 rounded-lg bg-[#040a14]">
              <label class="flex items-center gap-2 text-sm text-slate-100 cursor-pointer flex-1">
                <input type="checkbox" ${b.enabled ? 'checked' : ''} onchange="toggleBuff('${k}', this.checked)" class="w-4 h-4 accent-sky-400" />
                <span>${b.label}</span>
              </label>
              <input type="number" min="0" max="500" value="${b.pct}" oninput="updateBuffPct('${k}', this.value)" class="aegis-input w-20 rounded-lg px-2 py-1 text-sm mono-num text-center" />
            </div>
          `).join('')}
        </div>
      </div>

      <div id="troop-calc-output" class="grid grid-cols-2 sm:grid-cols-4 gap-2"></div>
      <button type="button" onclick="copyTroopCalcResult()" class="btn-ocean w-full py-2.5 rounded-xl text-sm">نسخ نتيجة التدريب والتسريعات</button>
    </div>
  `;
}

function setTroopMode(m) { state.troopMode = m; autoSave(); renderToolDrawer(); }
function setTroopClass(c) { state.troopClass = c; autoSave(); renderToolDrawer(); }
function setTroopTier(t) { state.troopTier = t; autoSave(); renderToolDrawer(); }
function setTroopEventPreset(p) { state.troopEventPreset = p; autoSave(); renderToolDrawer(); }
function setPromoteTiers(f, t) { state.promoteFromTier = f; state.promoteToTier = t; autoSave(); renderToolDrawer(); }
function toggleBuffsSection() { state.buffsOpen = !state.buffsOpen; autoSave(); renderToolDrawer(); }
function toggleBuff(k, ch) { state.buffs[k].enabled = ch; autoSave(); renderToolDrawer(); }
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
    out.innerHTML = `<div class="col-span-full p-3 rounded-xl bg-rose-950/60 text-rose-200 text-sm text-center">أدخل وقت الدفعة أكبر من 0</div>`;
    return;
  }
  out.innerHTML = `
    <div class="p-2.5 rounded-xl aegis-card text-center"><span class="text-xs text-slate-300 block">الدفعات</span><strong class="mono-num text-lg text-white">${res.batches.toLocaleString('en-US')}</strong></div>
    <div class="p-2.5 rounded-xl aegis-card border-sky-400/50 text-center"><span class="text-xs text-sky-200 block">${isPromote ? 'المرقّون' : 'إجمالي الجنود'}</span><strong class="mono-num text-lg text-sky-300">${res.totalTroops.toLocaleString('en-US')}</strong></div>
    <div class="p-2.5 rounded-xl aegis-card text-center"><span class="text-xs text-slate-300 block">الفائض</span><strong class="text-sm text-slate-100">${formatMinutesAr(res.leftoverMins)}</strong></div>
    <div class="p-2.5 rounded-xl aegis-card border-emerald-400/45 text-center"><span class="text-xs text-emerald-300 block">النقاط</span><strong class="mono-num text-base text-emerald-300">${res.totalPoints !== null ? res.totalPoints.toLocaleString('en-US') : '—'}</strong></div>
  `;
}

function copyTroopCalcResult() {
  const res = computeTroopTraining();
  if (!res.valid) return;
  copyTextSafe(`🛡️ تدريب/ترقية منارة النجاة:\n• الدفعات: ${res.batches}\n• الجنود: ${res.totalTroops.toLocaleString('en-US')}\n• النقاط: ${res.totalPoints !== null ? res.totalPoints.toLocaleString('en-US') : 'غير محدد'}\nAEGIS COMMAND V10`, 'تم نسخ نتيجة التدريب!');
}

// =====================================================================
// STATION 4: HERO WHEEL + SHARD CALCULATOR (1,065 + 10 = 1,075)
// =====================================================================
function renderHeroWheelSheet() {
  const goals = [
    { id: 'gems_to_spins', title: 'لفات جواهري', icon: '💎' },
    { id: 'target_to_gems', title: 'جواهر الهدف', icon: '🎯' },
    { id: 'star_shards', title: 'الشظايا (1,075)', icon: '⭐' },
    { id: 'gen_compare', title: 'مقارنة الأجيال', icon: '⚖️' }
  ];

  return `
    <div class="space-y-3.5">
      ${state.detailsOpen ? `
        <div class="p-3.5 rounded-xl bg-[#08172b] border border-amber-400/45 text-sm space-y-1.5">
          <p class="text-amber-200 font-bold">✓ معادلة الشظايا الموثّقة: 1,065 شظية بعد الفتح (10+40+115+300+600) + 10 شظايا للفتح = 1,075 إجمالاً لنجمة 30.</p>
          <p class="text-sky-200">🏝️ ${GEN_PRIORITIES.oasisNote}</p>
          <p class="text-rose-200">⚠️ ${GEN_PRIORITIES.dailyDealWarning}</p>
        </div>
      ` : ''}

      <div class="p-3.5 rounded-xl aegis-card flex flex-col sm:flex-row items-center gap-4">
        <div class="relative shrink-0 w-32 h-32 flex items-center justify-center">
          <img id="wheel-disc-img" src="${ASSETS.wheel}" alt="عجلة الأبطال" class="w-32 h-32 object-contain rounded-full cursor-pointer" onclick="spinWheelWithGSAP(true)" />
          <div id="wheel-pointer" class="wheel-pointer-wrap absolute -top-2 left-1/2 -translate-x-1/2 z-20 w-0 h-0 border-l-[7px] border-l-transparent border-r-[7px] border-r-transparent border-t-[13px] border-t-amber-400"></div>
        </div>
        <div class="flex-1 w-full space-y-2.5">
          <div class="flex items-center justify-between gap-2 text-sm">
            <span class="font-bold text-white">صناديق العجلة (10 / 35 / 70 / 120)</span>
            <div class="flex items-center gap-2">
              <span id="wheel-spins-badge" class="mono-num text-amber-300 font-extrabold">0 لفة</span>
              <button type="button" onclick="spinWheelWithGSAP(true)" class="btn-amber px-3 py-1 rounded-lg text-xs">تدوير ⚡</button>
            </div>
          </div>
          <div id="wheel-milestones-grid" class="grid grid-cols-4 gap-2"></div>
        </div>
      </div>

      <div class="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
        ${goals.map(g => `
          <button type="button" onclick="setWheelGoalMode('${g.id}')" class="p-2 rounded-xl border text-sm transition-colors flex items-center justify-center gap-1.5 ${state.wheelGoalMode === g.id ? 'is-active-cyan' : 'aegis-card text-slate-200 font-bold'}">
            <span>${g.icon}</span><span>${g.title}</span>
          </button>
        `).join('')}
      </div>

      <div id="hero-wheel-goal-panel" class="p-3.5 rounded-xl aegis-card space-y-3"></div>
    </div>
  `;
}

function setWheelGoalMode(m) { state.wheelGoalMode = m; autoSave(); renderToolDrawer(); }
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
        <div class="p-2 rounded-xl border text-center ${lit ? 'bg-emerald-950/70 border-emerald-400 text-emerald-200' : 'bg-[#040a14] border-slate-800 text-slate-400'}">
          <span class="block text-sm">${lit ? '🎁' : '🔒'}</span>
          <strong class="mono-num text-xs">${m}</strong>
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
      <div class="flex items-center justify-between gap-2">
        <label class="text-sm text-white font-bold">جواهرك الحالية: <span class="mono-num text-sky-300">${Number(state.wheelCurrentGems).toLocaleString('en-US')}</span></label>
        <div class="flex gap-1.5">${[52500, 105000, 180000].map(g => `<button type="button" onclick="state.wheelCurrentGems=${g}; autoSave(); updateHeroWheelViewDOM(true)" class="quick-chip mono-num">${Math.round(g/1000)}K</button>`).join('')}</div>
      </div>
      <input type="range" min="0" max="250000" step="1500" value="${Math.min(250000, state.wheelCurrentGems)}" oninput="state.wheelCurrentGems=parseInt(this.value,10); autoSave(); updateHeroWheelViewDOM(false)" class="w-full" />
      <div class="grid grid-cols-3 gap-2 text-center">
        <div class="p-2.5 rounded-xl bg-[#040a14]"><span class="text-xs text-slate-300 block">اللفات</span><strong class="mono-num text-base text-white">${possibleSpins}</strong></div>
        <div class="p-2.5 rounded-xl bg-[#040a14]"><span class="text-xs text-slate-300 block">أقرب صندوق</span><strong class="mono-num text-base text-amber-300">${best}</strong></div>
        <div class="p-2.5 rounded-xl bg-[#040a14]"><span class="text-xs text-slate-300 block">الشظايا المتوقعة</span><strong class="mono-num text-base text-emerald-300">~${estShards}</strong></div>
      </div>
    `;
  } else if (mode === 'target_to_gems') {
    const req = state.wheelTargetSpins * cost;
    const diff = state.wheelCurrentGems - req;
    panel.innerHTML = `
      <div class="grid grid-cols-5 gap-1.5">
        ${[10, 35, 70, 120].map(sp => `<button type="button" onclick="state.wheelTargetSpins=${sp}; autoSave(); updateHeroWheelViewDOM(true)" class="py-1.5 rounded-lg border mono-num text-sm ${state.wheelTargetSpins === sp ? 'is-active-cyan' : 'bg-[#040a14] border-slate-700 text-slate-200 font-bold'}">${sp}</button>`).join('')}
        <input type="number" min="1" value="${state.wheelTargetSpins}" oninput="state.wheelTargetSpins=Math.max(1,parseInt(this.value,10)||1); autoSave(); updateHeroWheelViewDOM(false)" class="aegis-input rounded-lg px-1.5 py-1 text-sm mono-num text-center" />
      </div>
      <div class="grid grid-cols-2 gap-2 text-center">
        <div class="p-2.5 rounded-xl bg-[#040a14]"><span class="text-xs text-slate-300 block">المطلوب من الجواهر</span><strong class="mono-num text-base text-white">${req.toLocaleString('en-US')}</strong></div>
        <div class="p-2.5 rounded-xl bg-[#040a14]"><span class="text-xs text-slate-300 block">${diff >= 0 ? 'فائض' : 'عجز'}</span><strong class="mono-num text-base ${diff >= 0 ? 'text-emerald-300' : 'text-rose-300'}">${diff >= 0 ? '+' : '-'}${Math.abs(diff).toLocaleString('en-US')}</strong></div>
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
        <span class="text-sm font-bold text-amber-300">حاسبة الشظايا (1,065 بعد الفتح / 1,075 إجمالاً)</span>
        <label class="flex items-center gap-1.5 text-xs text-sky-200 cursor-pointer font-semibold">
          <input type="checkbox" ${state.starIncludeUnlock ? 'checked' : ''} onchange="state.starIncludeUnlock=this.checked; autoSave(); updateHeroWheelViewDOM(false)" class="w-4 h-4 accent-sky-400" />
          <span>احتساب +10 فتح البطل (1,075)</span>
        </label>
      </div>
      <div class="grid grid-cols-3 gap-2">
        <select onchange="state.starFrom=parseInt(this.value,10); if(state.starTo<=state.starFrom)state.starTo=Math.min(5,state.starFrom+1); autoSave(); updateHeroWheelViewDOM(false)" class="aegis-input rounded-lg px-2 py-1.5 text-sm">${STAR_STEPS.slice(0, 5).map(s => `<option value="${s.star}" ${state.starFrom === s.star ? 'selected' : ''}>${s.label}</option>`).join('')}</select>
        <select onchange="state.starTo=parseInt(this.value,10); autoSave(); updateHeroWheelViewDOM(false)" class="aegis-input rounded-lg px-2 py-1.5 text-sm">${STAR_STEPS.slice(1).map(s => `<option value="${s.star}" ${state.starTo === s.star ? 'selected' : ''}>${s.label}</option>`).join('')}</select>
        <input type="number" min="0" value="${state.starOwnedShards}" placeholder="شظاياك" oninput="state.starOwnedShards=Math.max(0,parseInt(this.value,10)||0); autoSave(); updateHeroWheelViewDOM(false)" class="aegis-input rounded-lg px-2 py-1.5 text-sm mono-num text-center" />
      </div>
      <div class="grid grid-cols-2 gap-2 text-center">
        <div class="p-2.5 rounded-xl bg-[#040a14]"><span class="text-xs text-slate-300 block">المطلوب</span><strong class="mono-num text-base text-white">${req.toLocaleString('en-US')} شظية</strong></div>
        <div class="p-2.5 rounded-xl bg-[#081d35] border border-sky-400/45"><span class="text-xs text-sky-200 block">المتبقي عليك</span><strong class="mono-num text-base text-sky-300">${rem.toLocaleString('en-US')} شظية</strong></div>
      </div>
    `;
  } else {
    const gens = ['G1', 'G2', 'G3', 'G4'];
    const cur = HEROES_25.find(h => h.gen === state.compareServerGen && h.faction === state.compareRole);
    const nextGen = gens[gens.indexOf(state.compareServerGen) + 1] || null;
    const nxt = nextGen ? HEROES_25.find(h => h.gen === nextGen && h.faction === state.compareRole) : null;
    panel.innerHTML = `
      <div class="grid grid-cols-2 gap-2">
        <select onchange="state.compareServerGen=this.value; autoSave(); updateHeroWheelViewDOM(false)" class="aegis-input rounded-lg px-2 py-1.5 text-sm mono-num">${gens.map(g => `<option value="${g}" ${state.compareServerGen === g ? 'selected' : ''}>جيل ${g}</option>`).join('')}</select>
        <select onchange="state.compareRole=this.value; autoSave(); updateHeroWheelViewDOM(false)" class="aegis-input rounded-lg px-2 py-1.5 text-sm"><option value="shielder" ${state.compareRole === 'shielder' ? 'selected' : ''}>مدرّع</option><option value="ranger" ${state.compareRole === 'ranger' ? 'selected' : ''}>رامي</option><option value="rider" ${state.compareRole === 'rider' ? 'selected' : ''}>فارس</option></select>
      </div>
      <div class="grid grid-cols-2 gap-2 text-sm">
        <div class="p-3 rounded-xl bg-[#040a14] border border-slate-700"><span class="text-amber-300 mono-num text-xs font-bold">${state.compareServerGen}</span><strong class="block text-white mt-0.5">${cur?.name || '—'}</strong><span class="text-xs text-slate-300">${cur?.shortBadge || ''}</span></div>
        <div class="p-3 rounded-xl bg-[#040a14] border border-sky-400/45"><span class="text-sky-300 mono-num text-xs font-bold">${nextGen || 'الأحدث'}</span><strong class="block text-white mt-0.5">${nxt?.name || 'قمة الأجيال'}</strong><span class="text-xs text-slate-300">${nxt?.shortBadge || ''}</span></div>
      </div>
    `;
  }
}

// =====================================================================
// STATION 5: ALLIANCE CARD STUDIO — 4 DISCORD PNG TEMPLATES (ARABIC RTL)
// =====================================================================
function renderCardStudioSheet() {
  const cs = state.cardStudio;
  const templates = [
    { id: 'events', label: '1. جدول الفعاليات' },
    { id: 'joiners', label: '2. أبطال الدعم S/A/B/C' },
    { id: 'priorities', label: '3. أولويات الواحة' },
    { id: 'upgrades', label: '4. مراجع اللومن/VIP' }
  ];
  const eventStyles = [
    { id: 'visual', label: 'بصري' },
    { id: 'direct', label: 'مباشر' },
    { id: 'detailed', label: 'تفصيلي' }
  ];

  return `
    <div class="space-y-3.5">
      ${state.detailsOpen ? `
        <div class="p-3.5 rounded-xl bg-[#08172b] border border-sky-400/45 text-sm">
          اختر أحد القوالب الأربعة الجاهزة لديسكورد التحالف، عدّل اسم التحالف والمقاطعة والتاريخ، ثم حمّل البطاقة PNG بدقة عالية 1080×1440 بخط عربي حاد.
        </div>
      ` : ''}

      <div class="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
        ${templates.map(t => `
          <button type="button" onclick="setCardTemplate('${t.id}')" class="py-2 px-2 rounded-xl border text-xs sm:text-sm transition-colors ${cs.template === t.id ? 'is-active-cyan' : 'aegis-card text-slate-200 font-bold'}">
            ${t.label}
          </button>
        `).join('')}
      </div>

      ${cs.template === 'events' ? `
        <div class="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-[#091324] border border-slate-700">
          ${eventStyles.map(s => `
            <button type="button" onclick="setCardEventStyle('${s.id}')" class="py-1.5 rounded-lg text-sm transition-colors ${cs.eventStyle === s.id ? 'is-active-amber' : 'text-slate-200 font-bold'}">${s.label}</button>
          `).join('')}
        </div>
      ` : ''}

      <div class="grid grid-cols-3 gap-2">
        <input type="text" value="${escapeHtml(cs.allianceName)}" oninput="updateCardMeta('allianceName', this.value)" class="aegis-input rounded-lg px-2 py-1.5 text-sm" placeholder="اسم التحالف" />
        <input type="text" value="${escapeHtml(cs.serverNum)}" oninput="updateCardMeta('serverNum', this.value)" class="aegis-input rounded-lg px-2 py-1.5 text-sm mono-num" placeholder="المقاطعة" />
        <input type="text" value="${escapeHtml(cs.dateRange)}" oninput="updateCardMeta('dateRange', this.value)" class="aegis-input rounded-lg px-2 py-1.5 text-sm" placeholder="التاريخ" />
      </div>

      ${cs.template === 'upgrades' ? `
        <div class="p-3 rounded-xl aegis-card space-y-2">
          <p class="text-xs font-bold text-amber-300">تعديل قيم ورقة مراجع الترقية (اللومن L1–L5 / VIP):</p>
          <div class="space-y-1.5 max-h-44 overflow-y-auto pr-1">
            ${cs.upgradeRows.map((r, i) => `
              <div class="grid grid-cols-12 gap-1.5">
                <input type="text" value="${escapeHtml(r.level)}" oninput="updateUpgradeRow(${i}, 'level', this.value)" class="aegis-input col-span-3 rounded-lg px-2 py-1 text-xs" />
                <input type="text" value="${escapeHtml(r.lumenCost)}" oninput="updateUpgradeRow(${i}, 'lumenCost', this.value)" class="aegis-input col-span-3 rounded-lg px-2 py-1 text-xs" />
                <input type="text" value="${escapeHtml(r.speedReq)}" oninput="updateUpgradeRow(${i}, 'speedReq', this.value)" class="aegis-input col-span-2 rounded-lg px-2 py-1 text-xs" />
                <input type="text" value="${escapeHtml(r.note)}" oninput="updateUpgradeRow(${i}, 'note', this.value)" class="aegis-input col-span-4 rounded-lg px-2 py-1 text-xs" />
              </div>
            `).join('')}
          </div>
        </div>
      ` : ''}

      <div class="rounded-2xl overflow-hidden border border-sky-400/45 bg-[#030A16] max-w-md mx-auto">
        <canvas id="alliance-card-canvas" width="1080" height="1440" class="w-full h-auto block"></canvas>
      </div>

      <div class="grid grid-cols-2 gap-2">
        <button type="button" onclick="downloadAllianceCardPNG()" class="btn-ocean py-2.5 rounded-xl text-sm">تحميل البطاقة PNG ⬇</button>
        <button type="button" onclick="copyAllianceCardText()" class="py-2.5 rounded-xl bg-[#0d1c33] border border-slate-600 text-sm font-bold text-white">نسخ كنص</button>
      </div>
    </div>
  `;
}

function setCardTemplate(tpl) { state.cardStudio.template = tpl; autoSave(); renderToolDrawer(); }
function setCardEventStyle(st) { state.cardStudio.eventStyle = st; autoSave(); renderToolDrawer(); }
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

  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#041022');
  bg.addColorStop(0.55, '#030A16');
  bg.addColorStop(1, '#071B33');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

  drawRoundedRect(ctx, 34, 34, W - 68, H - 68, 34);
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.48)'; ctx.lineWidth = 2.4; ctx.stroke();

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
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.025)'; ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.lineWidth = 1.4; ctx.stroke();

      const bW = 156, bH = 52, bX = rowX + rowW - bW - 22, bY = y + (rowH - bH) / 2;
      drawRoundedRect(ctx, bX, bY, bW, bH, 14);
      ctx.fillStyle = col; ctx.fill();
      ctx.textAlign = 'center'; ctx.font = '800 24px "Cairo", sans-serif'; ctx.fillStyle = '#04101c';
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
      ctx.fillStyle = 'rgba(255,255,255,0.04)'; ctx.fill();
      ctx.strokeStyle = tier.color; ctx.lineWidth = 2; ctx.stroke();

      drawRoundedRect(ctx, W - 235, cy + 18, 140, 46, 12);
      ctx.fillStyle = tier.color; ctx.fill();
      ctx.textAlign = 'center'; ctx.font = '800 23px "JetBrains Mono", sans-serif'; ctx.fillStyle = '#04101c';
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
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)'; ctx.lineWidth = 1.6; ctx.stroke();

      drawRoundedRect(ctx, W - 210, cy + 20, 114, 46, 12);
      ctx.fillStyle = '#F59E0B'; ctx.fill();
      ctx.textAlign = 'center'; ctx.font = '800 24px "JetBrains Mono", sans-serif'; ctx.fillStyle = '#04101c';
      ctx.fillText(g.gen, W - 153, cy + 44);

      ctx.textAlign = 'right'; ctx.font = '800 29px "Cairo", sans-serif'; ctx.fillStyle = '#FFFFFF';
      ctx.fillText(g.priority, W - 230, cy + 43);

      ctx.font = '600 19px "IBM Plex Sans Arabic", sans-serif'; ctx.fillStyle = '#7DD3FC';
      ctx.fillText(`عمر المقاطعة: ${g.ageRange}`, W - 98, cy + 94);

      ctx.font = '500 20px "IBM Plex Sans Arabic", sans-serif'; ctx.fillStyle = '#E2E8F0';
      drawWrappedCanvasText(ctx, g.note, W - 98, cy + 132, W - 200, 28, 2);
      cy += 208;
    });

    drawRoundedRect(ctx, 72, cy + 4, W - 144, 200, 22);
    ctx.fillStyle = 'rgba(245, 158, 11, 0.11)'; ctx.fill();
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.5)'; ctx.lineWidth = 1.8; ctx.stroke();
    ctx.textAlign = 'right';
    ctx.font = '800 22px "Cairo", sans-serif'; ctx.fillStyle = '#BAE6FD';
    drawWrappedCanvasText(ctx, `🏝️ ${GEN_PRIORITIES.oasisNote}`, W - 98, cy + 44, W - 200, 30, 2);
    ctx.font = '700 21px "Cairo", sans-serif'; ctx.fillStyle = '#FDA4AF';
    drawWrappedCanvasText(ctx, `⚠️ ${GEN_PRIORITIES.dailyDealWarning}`, W - 98, cy + 124, W - 200, 30, 2);
  } else {
    const startY = 280, rowH = 132, gap = 16, rowX = 72, rowW = W - 144;
    cs.upgradeRows.slice(0, 7).forEach((r, i) => {
      const y = startY + i * (rowH + gap);
      drawRoundedRect(ctx, rowX, y, rowW, rowH, 20);
      ctx.fillStyle = i < 5 ? 'rgba(56, 189, 248, 0.06)' : 'rgba(245, 158, 11, 0.08)'; ctx.fill();
      ctx.strokeStyle = i < 5 ? 'rgba(56, 189, 248, 0.3)' : 'rgba(245, 158, 11, 0.35)'; ctx.lineWidth = 1.5; ctx.stroke();

      drawRoundedRect(ctx, rowX + rowW - 210, y + 36, 186, 60, 14);
      ctx.fillStyle = i < 5 ? '#38BDF8' : '#F59E0B'; ctx.fill();
      ctx.textAlign = 'center'; ctx.font = '800 23px "Cairo", sans-serif'; ctx.fillStyle = '#04101c';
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
  ctx.fillStyle = 'rgba(186, 230, 253, 0.72)';
  ctx.fillText('AEGIS COMMAND OS V10 — Last Beacon 3D Vista', W / 2, H - 62);
  ctx.restore();
}

async function downloadAllianceCardPNG() {
  await drawAllianceCardCanvas();
  const cv = document.getElementById('alliance-card-canvas');
  if (!cv) return;
  const a = document.createElement('a');
  a.download = `aegis-v10-${state.cardStudio.template}-S${state.cardStudio.serverNum || '402'}.png`;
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
  lines.push('— AEGIS COMMAND V10');
  copyTextSafe(lines.join('\n'), 'تم نسخ نص البطاقة!');
}

// ---------------------------------------------------------------------
// 6. WORLD-PER-GAME SWITCHING & UTILITIES
// ---------------------------------------------------------------------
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
    <div class="aegis-panel rounded-3xl p-7 sm:p-10 text-center space-y-5">
      <span class="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-sky-950 border border-sky-400/45 text-sky-200 text-sm font-bold">${game.worldBadge}</span>
      <h2 class="font-display text-2xl sm:text-3xl font-extrabold text-white">${game.name}</h2>
      <p class="mono-num text-sm text-slate-300">${game.enName} • ${game.worldStyle}</p>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-right text-sm text-slate-100">
        ${(game.plannedTools || []).map(t => `<div class="p-3 rounded-xl aegis-card">◆ ${t}</div>`).join('')}
      </div>
      <div class="p-4 rounded-2xl aegis-card flex flex-col sm:flex-row items-center justify-between gap-3">
        <div class="text-right">
          <span class="text-sm text-slate-300 block">أصوات القادة لإطلاق هذا العالم</span>
          <strong class="mono-num text-xl text-amber-300">${count} صوت</strong>
        </div>
        <button type="button" onclick="toggleGameVote('${game.id}', '${game.name}')" class="px-5 py-2.5 rounded-xl text-sm ${voted ? 'bg-emerald-950 text-emerald-200 border border-emerald-400 font-bold' : 'btn-amber'}">
          ${voted ? 'تم تسجيل صوتك ✓' : `صوّت لعالم ${game.name} ★`}
        </button>
      </div>
      <button type="button" onclick="setGame('beacon')" class="btn-cyan px-6 py-2.5 rounded-xl text-sm">
        → العودة إلى عالم منارة النجاة 3D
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
    renderBottomDock();
  } else {
    liveView?.classList.add('hidden');
    soonView?.classList.remove('hidden');
    renderComingSoonWorld(game);
  }
}

function setGame(gameKey, isRestore = false) {
  if (!GAMES_CONFIG[gameKey]) return;
  if (!isRestore && state.sheetOpen) closeToolDrawer(true);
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
      ? 'game-pill px-3.5 py-1.5 rounded-full text-sm is-active-cyan'
      : 'game-pill px-3 py-1.5 rounded-full text-sm font-semibold text-slate-300 hover:text-white transition-colors';
  });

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
  t.className = `pointer-events-auto aegis-panel ${type === 'success' ? 'border-emerald-400/60' : 'border-sky-400/50'} rounded-xl px-4 py-2.5 text-sm text-white font-semibold`;
  t.textContent = msg;
  stack.appendChild(t);
  setTimeout(() => t.remove(), 3200);
}

// ---------------------------------------------------------------------
// 7. INIT
// ---------------------------------------------------------------------
window.addEventListener('DOMContentLoaded', () => {
  syncTopEntryInputs();
  setRenderQuality(state.renderQuality || 'balanced', true);
  setGame(state.game || 'beacon', true);
  bindWorld3DEngine();

  if (state.sheetOpen && GAMES_CONFIG[state.game]?.status === 'live') {
    openStation(state.activeStationId || 'rally_sync', true);
  }
});
