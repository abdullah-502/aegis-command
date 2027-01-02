/* =====================================================================
   TactikOps — Alliance War Room (js/warroom.js)
   Strictly Gated Behind ?lab=war (Zero Public Exposure)
   Member Profile + MQS 0-100 + Freshness Decay + Auto-Decay Ledger
   60fps Matte HTML5 Canvas Trap Hive Map + Min-Teleport Diff + PNG/Loop
   Strict Privacy: Zero Personal Spend Budget Fields • Zero Emojis • 90/9/1
   ===================================================================== */
'use strict';

window.TACTIKOPS_WAR = (() => {
  const QA_SESSION_KEY = 'tactikops_qa_war_v1';
  const STORAGE_KEY = 'tactikops_warroom_v1';
  const RING_CAPACITIES = [12, 20, 28, 36, 44];
  const TOTAL_GRID_CAPACITY = 140;
  const DEFAULT_ACTIVE_CAPACITY = 100;
  const DEFAULT_JOINER_HEROES_AR = 'Noah • Adrian • Edith • Aoi • Na-yeon';
  const DEFAULT_JOINER_HEROES_EN = 'Noah • Adrian • Edith • Aoi • Na-yeon';
  const VALID_TIERS = ['T1', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'T8', 'T9', 'T10'];
  const DEFAULT_WEIGHTS = {
    power: 20,
    build: 20,
    attendance: 30,
    duelEff: 20,
    freshness: 10
  };
  const FORBIDDEN_PRIVACY_KEY_RE = /spend|budget|salary|income|money|wallet|card/i;

  function t(key, vars) {
    return window.TACTIKOPS_I18N ? window.TACTIKOPS_I18N.t(key, vars) : key;
  }

  function getLang() {
    return window.TACTIKOPS_I18N ? window.TACTIKOPS_I18N.getLang() : 'ar';
  }

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function clamp(val, min, max) {
    const n = Number(val);
    if (!Number.isFinite(n)) return min;
    return Math.min(max, Math.max(min, n));
  }

  function normalizeDigits(val) {
    return String(val ?? '')
      .replace(/[٠-٩]/g, d => String(d.charCodeAt(0) - 0x0660))
      .replace(/[۰-۹]/g, d => String(d.charCodeAt(0) - 0x06F0))
      .replace(/٫/g, '.');
  }

  function fmtNum(n) {
    const num = Number(n);
    if (!Number.isFinite(num)) return '0';
    return Math.round(num).toLocaleString('en-US');
  }

  function getUtcDateStr(dateObj = new Date()) {
    const y = dateObj.getUTCFullYear();
    const m = String(dateObj.getUTCMonth() + 1).padStart(2, '0');
    const d = String(dateObj.getUTCDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function shiftUtcDateStr(daysOffset, baseDate = new Date()) {
    const ms = Date.UTC(baseDate.getUTCFullYear(), baseDate.getUTCMonth(), baseDate.getUTCDate()) + daysOffset * 86400000;
    return getUtcDateStr(new Date(ms));
  }

  function parseDateToUtcMs(dateStr) {
    const s = String(dateStr || '').trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
    const [y, m, d] = s.split('-').map(Number);
    const ms = Date.UTC(y, m - 1, d, 0, 0, 0, 0);
    return Number.isFinite(ms) ? ms : null;
  }

  function stripForbiddenKeys(obj) {
    if (!obj || typeof obj !== 'object') return obj;
    const out = {};
    for (const k of Object.keys(obj)) {
      if (!FORBIDDEN_PRIVACY_KEY_RE.test(k)) {
        out[k] = obj[k];
      }
    }
    return out;
  }

  // -------------------------------------------------------------------
  // 1. OWNER QA PREVIEW GATE (?lab=war stored in sessionStorage only)
  // -------------------------------------------------------------------
  function hasQaUrlParam() {
    try {
      const params = new URLSearchParams(window.location.search);
      return params.get('lab') === 'war';
    } catch {
      return false;
    }
  }

  function isQaUnlocked() {
    // v25: Alliance War Room & Leviathan Trap is publicly open (legacy ?lab=war still works seamlessly)
    return true;
  }

  function exitQaMode() {
    stopAnimLoop();
    try {
      sessionStorage.removeItem(QA_SESSION_KEY);
    } catch {}
    try {
      const url = new URL(window.location.href);
      if (url.searchParams.get('lab') === 'war') {
        url.searchParams.delete('lab');
        const clean = url.pathname + (url.searchParams.toString() ? `?${url.searchParams.toString()}` : '') + url.hash;
        window.history.replaceState(null, '', clean);
      }
    } catch {}
    if (typeof window.syncWarLockUi === 'function') {
      window.syncWarLockUi();
    }
    if (typeof window.switchActiveTool === 'function') {
      window.switchActiveTool('troops');
    }
  }

  // -------------------------------------------------------------------
  // 2. STATE SCHEMA & STRICT PRIVACY SANITIZER
  // -------------------------------------------------------------------
  function createDefaultState() {
    return {
      schema: 'tactikops_warroom_v2',
      allianceName: '',
      config: {
        trapCount: 1,       // 1 (default) | 2
        trapSize: 2,        // 2x2 city-unit trap center (12/20/28/36/44 = 140)
        citySize: 1,        // 1x1 city-unit contiguous cells (zero gaps)
        shiftFocus: 'all',  // 'all' | '1' | '2'
        viewMode: 'mqs',    // 'mqs' | 'rally' | 'attendance' | 'diff'
        ledgerDecayDays: 14,// 1..90
        trapSchedule: '30m / 2d',
        trapTimeNote: '',
        allowedJoinerHeroes: ''
      },
      weights: { ...DEFAULT_WEIGHTS },
      obstacles: {},        // { "x,y": "mountain" | "banner" | "hq" } — ONLY these block seats
      purpleFlag: {         // Movable non-blocking alliance teleport/rally anchor
        enabled: false,
        x: 5,
        y: 3,
        trapIndex: 0,
        label: ''
      },
      markers: [],          // [{ id, x, y, label }] — Leader marker pins (non-blocking)
      manualSeats: {},      // { [memberId]: seatId } — Drag & Drop seat swap overrides
      members: [],
      previousLayout: {}    // { [memberId]: { x, y, trapIndex, seatId } }
    };
  }

  function sanitizeLedgerEntry(raw, defaultDecayDays = 14) {
    const clean = stripForbiddenKeys(raw || {});
    const type = clean.type === 'debit' || clean.type === '-' ? 'debit' : 'credit';
    const delta = Math.round(clamp(clean.delta ?? 2, 1, 10));
    const expiresDays = Math.round(clamp(clean.expiresDays ?? defaultDecayDays, 1, 90));
    const date = /^\d{4}-\d{2}-\d{2}$/.test(String(clean.date || '')) ? String(clean.date) : getUtcDateStr();
    const id = typeof clean.id === 'string' && /^[a-zA-Z0-9_-]+$/.test(clean.id)
      ? clean.id
      : `led_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
    return {
      id,
      type,
      delta,
      reason: String(clean.reason || '').trim().slice(0, 120),
      date,
      expiresDays
    };
  }

  function sanitizeMember(raw, defaultDecayDays = 14) {
    const clean = stripForbiddenKeys(raw || {});
    const id = typeof clean.id === 'string' && /^[a-zA-Z0-9_-]+$/.test(clean.id)
      ? clean.id
      : `mem_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
    const role = ['rally_lead', 'joiner', 'reserve'].includes(clean.role) ? clean.role : 'joiner';
    const tierUp = String(clean.troopTier || 'T9').toUpperCase();
    const troopTier = VALID_TIERS.includes(tierUp) ? tierUp : 'T9';
    const shift = Number(clean.shift) === 2 ? 2 : 1;
    const lastVerified = /^\d{4}-\d{2}-\d{2}$/.test(String(clean.lastVerified || ''))
      ? String(clean.lastVerified)
      : getUtcDateStr();

    let pinnedSlot = null;
    if (clean.pinnedSlot && typeof clean.pinnedSlot === 'object') {
      const px = Math.floor(Number(clean.pinnedSlot.x));
      const py = Math.floor(Number(clean.pinnedSlot.y));
      const pt = Number(clean.pinnedSlot.trapIndex) === 1 ? 1 : 0;
      if (Number.isFinite(px) && Number.isFinite(py) && px >= 0 && py >= 0) {
        pinnedSlot = { x: px, y: py, trapIndex: pt };
      }
    }

    const ledger = Array.isArray(clean.ledger)
      ? clean.ledger.slice(0, 30).map(e => sanitizeLedgerEntry(e, defaultDecayDays))
      : [];

    return {
      id,
      name: String(clean.name || 'Commander').trim().slice(0, 36) || 'Commander',
      role,
      powerM: Number(clamp(clean.powerM ?? 80, 0.1, 99999).toFixed(1)),
      marchCap: Math.round(clamp(clean.marchCap ?? 150000, 1000, 5000000)),
      troopTier,
      buildQuality: Math.round(clamp(clean.buildQuality ?? 70, 0, 100)),
      trapAttendancePct: Math.round(clamp(clean.trapAttendancePct ?? 80, 0, 100)),
      duelEfficiency: Number(clamp(clean.duelEfficiency ?? 1.2, 0, 100000).toFixed(2)),
      shift,
      lastVerified,
      pinned: Boolean(clean.pinned),
      pinnedSlot,
      ledger,
      isNeutral: Boolean(clean.isNeutral),
      hasRealMetrics: clean.hasRealMetrics === true
    };
  }

  function getNeutralSeatLabel(seatNum1Based) {
    const isEn = getLang() === 'en';
    const n = Math.max(1, Math.floor(Number(seatNum1Based) || 1));
    if (n <= 8) return isEn ? `Lead ${n}` : `قائد ${n}`;
    if (n <= 12) return isEn ? `Corner ${n - 8}` : `زاوية ${n - 8}`;
    return isEn ? `Seat ${n}` : `مقعد ${n}`;
  }

  function getMemberDisplayName(member, fallbackNum1Based = 1) {
    if (!member) return getNeutralSeatLabel(fallbackNum1Based);
    if (member.isNeutral) {
      const m = String(member.id || '').match(/^m(\d+)$/);
      const num = m ? parseInt(m[1], 10) : fallbackNum1Based;
      return getNeutralSeatLabel(num);
    }
    return String(member.name || '').split('|')[0].trim() || getNeutralSeatLabel(fallbackNum1Based);
  }

  function hasRealRosterData(stateObj) {
    const list = stateObj && Array.isArray(stateObj.members) ? stateObj.members : [];
    return list.some(m => m && m.hasRealMetrics === true);
  }

  function createNeutralSeat(index1Based, nowDate = new Date()) {
    const d0 = shiftUtcDateStr(0, nowDate);
    const n = Math.max(1, Math.floor(Number(index1Based) || 1));
    const role = n <= 8 ? 'rally_lead' : 'joiner';
    return sanitizeMember({
      id: `m${String(n).padStart(3, '0')}`,
      name: getNeutralSeatLabel(n),
      role,
      powerM: Math.max(10, 100 - n * 0.5),
      marchCap: 150000,
      troopTier: 'T9',
      buildQuality: 70,
      trapAttendancePct: 80,
      duelEfficiency: 1.0,
      shift: 1,
      lastVerified: d0,
      pinned: false,
      ledger: [],
      isNeutral: true,
      hasRealMetrics: false
    }, 14);
  }

  function buildNeutralAlliance(targetCount = 100, nowDate = new Date()) {
    const total = Math.max(12, Math.min(100, Math.floor(Number(targetCount) || 100)));
    const stateObj = createDefaultState();
    stateObj.allianceName = '';
    stateObj.config.trapTimeNote = '';
    stateObj.obstacles = {};
    stateObj.purpleFlag = { enabled: false, x: 5, y: 3, trapIndex: 0, label: '' };
    stateObj.markers = [];
    stateObj.previousLayout = {};
    stateObj.members = [];
    for (let i = 1; i <= total; i++) {
      stateObj.members.push(createNeutralSeat(i, nowDate));
    }
    return stateObj;
  }

  function sanitizeState(raw) {
    const def = createDefaultState();
    if (!raw || typeof raw !== 'object') return def;
    const clean = stripForbiddenKeys(raw);
    const cfgRaw = clean.config || {};
    const decayDays = Math.round(clamp(cfgRaw.ledgerDecayDays ?? 14, 1, 90));
    const config = {
      trapCount: Number(cfgRaw.trapCount) === 2 ? 2 : 1,
      trapSize: 2,
      citySize: 1,
      shiftFocus: ['all', '1', '2'].includes(String(cfgRaw.shiftFocus)) ? String(cfgRaw.shiftFocus) : 'all',
      viewMode: ['mqs', 'rally', 'attendance', 'diff'].includes(cfgRaw.viewMode) ? cfgRaw.viewMode : 'mqs',
      ledgerDecayDays: decayDays,
      trapSchedule: '30m / 2d',
      trapTimeNote: String(cfgRaw.trapTimeNote || '').trim().slice(0, 48),
      allowedJoinerHeroes: String(cfgRaw.allowedJoinerHeroes || '').trim().slice(0, 140)
    };
    const wRaw = clean.weights || {};
    const weights = {
      power: Math.round(clamp(wRaw.power ?? DEFAULT_WEIGHTS.power, 0, 100)),
      build: Math.round(clamp(wRaw.build ?? DEFAULT_WEIGHTS.build, 0, 100)),
      attendance: Math.round(clamp(wRaw.attendance ?? DEFAULT_WEIGHTS.attendance, 0, 100)),
      duelEff: Math.round(clamp(wRaw.duelEff ?? DEFAULT_WEIGHTS.duelEff, 0, 100)),
      freshness: Math.round(clamp(wRaw.freshness ?? DEFAULT_WEIGHTS.freshness, 0, 100))
    };

    const maxCols = config.trapCount === 2 ? 25 : 12;
    const maxRows = 12;

    const obstacles = {};
    if (clean.obstacles && typeof clean.obstacles === 'object') {
      for (const k of Object.keys(clean.obstacles)) {
        if (/^\d{1,2},\d{1,2}$/.test(k) && ['mountain', 'banner', 'hq'].includes(clean.obstacles[k])) {
          const [ox, oy] = k.split(',').map(Number);
          if (ox >= 0 && ox < maxCols && oy >= 0 && oy < maxRows) {
            obstacles[k] = clean.obstacles[k];
          }
        }
      }
    }

    const pfRaw = clean.purpleFlag && typeof clean.purpleFlag === 'object' ? clean.purpleFlag : def.purpleFlag;
    const purpleFlag = {
      enabled: pfRaw.enabled !== false,
      x: Math.round(clamp(pfRaw.x ?? 5, 0, maxCols - 1)),
      y: Math.round(clamp(pfRaw.y ?? 3, 0, maxRows - 1)),
      trapIndex: config.trapCount === 2 && Number(pfRaw.trapIndex) === 1 ? 1 : 0,
      label: String(pfRaw.label || '').trim().slice(0, 24)
    };

    const markers = [];
    if (Array.isArray(clean.markers)) {
      clean.markers.slice(0, 24).forEach((mk, idx) => {
        if (!mk || typeof mk !== 'object') return;
        const mx = Math.floor(Number(mk.x));
        const my = Math.floor(Number(mk.y));
        if (!Number.isFinite(mx) || !Number.isFinite(my) || mx < 0 || my < 0 || mx >= maxCols || my >= maxRows) return;
        const mid = typeof mk.id === 'string' && /^[a-zA-Z0-9_-]+$/.test(mk.id) ? mk.id : `pin_${idx + 1}`;
        markers.push({
          id: mid,
          x: mx,
          y: my,
          label: String(mk.label || '').trim().slice(0, 18) || (getLang() === 'en' ? 'TP Here' : 'نقل هنا')
        });
      });
    }

    const members = Array.isArray(clean.members)
      ? clean.members.slice(0, 140).map(m => sanitizeMember(m, decayDays))
      : [];

    const validIds = new Set(members.map(m => m.id));
    const manualSeats = {};
    if (clean.manualSeats && typeof clean.manualSeats === 'object') {
      for (const mid of Object.keys(clean.manualSeats)) {
        if (!validIds.has(mid)) continue;
        const sid = String(clean.manualSeats[mid] || '').trim();
        if (/^T[01]-R[1-5]-S\d{2}$/.test(sid)) {
          manualSeats[mid] = sid;
        }
      }
    }

    const previousLayout = {};
    if (clean.previousLayout && typeof clean.previousLayout === 'object') {
      for (const mid of Object.keys(clean.previousLayout)) {
        if (!validIds.has(mid)) continue;
        const pos = clean.previousLayout[mid];
        if (pos && Number.isFinite(Number(pos.x)) && Number.isFinite(Number(pos.y))) {
          const px = Math.floor(Number(pos.x));
          const py = Math.floor(Number(pos.y));
          if (px >= 0 && px < maxCols && py >= 0 && py < maxRows) {
            previousLayout[mid] = {
              x: px,
              y: py,
              trapIndex: Number(pos.trapIndex) === 1 ? 1 : 0,
              seatId: typeof pos.seatId === 'string' ? pos.seatId : ''
            };
          }
        }
      }
    }

    return {
      schema: 'tactikops_warroom_v2',
      allianceName: String(clean.allianceName || '').trim().slice(0, 36),
      config,
      weights,
      obstacles,
      purpleFlag,
      markers,
      manualSeats,
      members,
      previousLayout
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return createDefaultState();
      return sanitizeState(JSON.parse(raw));
    } catch {
      return createDefaultState();
    }
  }

  function persistState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(warState));
    } catch {}
  }

  let warState = loadState();

  const ui = {
    active: false,
    step: 1,                 // 1: Schedule & Size, 2: 12-Seat Map, 3: Ready Order Card
    controlsOpen: false,
    mobileSeatsOpen: false,
    subtab: 'map',           // 'map' | 'roster' | 'weights'
    combatMode: 'trap',      // 'trap' | 'defense' inside Advanced Leader Tools
    trapJoinerSel: ['Noah', 'Adrian', 'Edith', 'Aoi'],
    garrisonA: { battleTech: 45, hero: 32, heroGear: 24 },
    garrisonB: { battleTech: 42, hero: 35, heroGear: 20 },
    obstacleBrush: 'none',   // 'none' | 'purple_flag' | 'marker_pin' | 'mountain' | 'banner' | 'hq'
    markerPreset: 'tp',      // 'tp' | 'lead' | 'alert' | 'custom'
    markerCustomLabel: '',
    dragState: null,         // { kind: 'member'|'purple_flag'|'marker', id, startX, startY, curGx, curGy, moved }
    swapSourceId: null,      // optional click-to-swap fallback on mobile
    searchQuery: '',
    selectedMemberId: null,
    modal: null,             // null | 'member' | 'diff' | 'ledger' | 'csv'
    editingMemberId: null,
    memberDraft: null,
    memberDiffRows: [],
    memberMqsBefore: 0,
    memberMqsAfter: 0,
    ledgerMemberId: null,
    csvDraft: '',
    csvMode: 'merge',
    recording: false,
    recordSecLeft: 0,
    videoNotice: '',
    rafId: null,
    animPhase: 0,
    lastFrameTs: 0,
    cachedLayout: null,
    cachedDiff: null
  };

  // -------------------------------------------------------------------
  // 3. PURE MATH ENGINE: FRESHNESS, LEDGER DECAY & MQS (0-100)
  // -------------------------------------------------------------------
  function computeFreshness(lastVerifiedStr, nowDate = new Date()) {
    const todayUtcMs = Date.UTC(nowDate.getUTCFullYear(), nowDate.getUTCMonth(), nowDate.getUTCDate());
    const verMs = parseDateToUtcMs(lastVerifiedStr);
    const ageDays = verMs !== null ? Math.max(0, Math.floor((todayUtcMs - verMs) / 86400000)) : 30;
    if (ageDays <= 3) {
      return { tier: 'fresh', score: 100, ageDays };
    }
    if (ageDays <= 13) {
      const score = Math.round(75 - ((ageDays - 4) / 9) * 45);
      return { tier: 'aging', score: clamp(score, 30, 75), ageDays };
    }
    return { tier: 'stale', score: 0, ageDays };
  }

  function evaluateLedger(ledgerArr, defaultDecayDays = 14, nowDate = new Date()) {
    const todayUtcMs = Date.UTC(nowDate.getUTCFullYear(), nowDate.getUTCMonth(), nowDate.getUTCDate());
    const list = Array.isArray(ledgerArr) ? ledgerArr : [];
    let total = 0;
    const evaluated = list.map(entry => {
      const eMs = parseDateToUtcMs(entry.date);
      const ageDays = eMs !== null ? Math.max(0, Math.floor((todayUtcMs - eMs) / 86400000)) : 0;
      const win = Math.max(1, Number(entry.expiresDays) || defaultDecayDays);
      const expired = ageDays >= win;
      const ratio = expired ? 0 : Math.max(0, 1 - ageDays / win);
      const sign = entry.type === 'debit' ? -1 : 1;
      const activeDelta = expired ? 0 : Number((sign * (Number(entry.delta) || 0) * ratio).toFixed(2));
      total += activeDelta;
      return {
        ...entry,
        ageDays,
        remainingDays: Math.max(0, win - ageDays),
        expired,
        activeDelta
      };
    });
    return {
      entries: evaluated,
      modifier: Number(clamp(total, -15, 15).toFixed(2))
    };
  }

  function normalizeWeights(w) {
    const raw = w || DEFAULT_WEIGHTS;
    const p = Math.max(0, Number(raw.power) || 0);
    const b = Math.max(0, Number(raw.build) || 0);
    const a = Math.max(0, Number(raw.attendance) || 0);
    const d = Math.max(0, Number(raw.duelEff) || 0);
    const f = Math.max(0, Number(raw.freshness) || 0);
    const sum = p + b + a + d + f;
    if (sum <= 0) {
      return {
        power: 0.20, build: 0.20, attendance: 0.30, duelEff: 0.20, freshness: 0.10,
        pct: { ...DEFAULT_WEIGHTS }
      };
    }
    return {
      power: p / sum,
      build: b / sum,
      attendance: a / sum,
      duelEff: d / sum,
      freshness: f / sum,
      pct: {
        power: Math.round((p / sum) * 100),
        build: Math.round((b / sum) * 100),
        attendance: Math.round((a / sum) * 100),
        duelEff: Math.round((d / sum) * 100),
        freshness: Math.round((f / sum) * 100)
      }
    };
  }

  function computeRosterScores(members, weights, ledgerDecayDays = 14, nowDate = new Date()) {
    const nw = normalizeWeights(weights);
    const list = Array.isArray(members) ? members : [];
    const maxPower = Math.max(1, ...list.map(m => Number(m.powerM) || 0));
    const maxDuel = Math.max(0.1, ...list.map(m => Number(m.duelEfficiency) || 0));

    const map = {};
    list.forEach(m => {
      const powerScore = clamp(((Number(m.powerM) || 0) / maxPower) * 100, 0, 100);
      const buildScore = clamp(Number(m.buildQuality) || 0, 0, 100);
      const attendanceScore = clamp(Number(m.trapAttendancePct) || 0, 0, 100);
      const duelEffScore = clamp(((Number(m.duelEfficiency) || 0) / maxDuel) * 100, 0, 100);
      const freshness = computeFreshness(m.lastVerified, nowDate);
      const ledgerEval = evaluateLedger(m.ledger, ledgerDecayDays, nowDate);

      const base =
        powerScore * nw.power +
        buildScore * nw.build +
        attendanceScore * nw.attendance +
        duelEffScore * nw.duelEff +
        freshness.score * nw.freshness;

      const mqs = Math.round(clamp(base + ledgerEval.modifier, 0, 100));

      map[m.id] = {
        mqs,
        base: Number(base.toFixed(1)),
        components: {
          power: Math.round(powerScore),
          build: Math.round(buildScore),
          attendance: Math.round(attendanceScore),
          duelEff: Math.round(duelEffScore),
          freshness: freshness.score
        },
        freshness,
        ledgerEval
      };
    });
    return { scoresById: map, normalizedWeights: nw, maxPower, maxDuel };
  }

  // -------------------------------------------------------------------
  // 4. PRECISION 100-MEMBER TRAP HIVE GEOMETRY (2x2 CENTER • 12/20/28/36/44 = 140)
  //    Center (1,1): 8 Orthogonals (~1.58, ~34% shorter) -> 4 Corners (~2.12)
  //    Default Active: 100 seats (Rings 1-4 = 96 + closest 4 symmetric Ring 5)
  //    Reserve: remaining 40 Ring-5 seats for permanent obstacles
  //    Purple Flag & Leader Marker Pins NEVER block city seats
  // -------------------------------------------------------------------
  const RING_1_ORTHO_REL = [
    { rx: 0, ry: -1, cardinal: 'N' },
    { rx: 1, ry: 2, cardinal: 'S' },
    { rx: 2, ry: 0, cardinal: 'E' },
    { rx: -1, ry: 1, cardinal: 'W' },
    { rx: 1, ry: -1, cardinal: 'N' },
    { rx: 0, ry: 2, cardinal: 'S' },
    { rx: 2, ry: 1, cardinal: 'E' },
    { rx: -1, ry: 0, cardinal: 'W' }
  ];
  const RING_1_CORNER_REL = [
    { rx: 2, ry: -1, corner: 'NE' },
    { rx: -1, ry: 2, corner: 'SW' },
    { rx: 2, ry: 2, corner: 'SE' },
    { rx: -1, ry: -1, corner: 'NW' }
  ];
  const RING_5_SYMMETRIC_KEYS = new Set(['0,-5', '1,6', '6,0', '-5,1']);

  function getGridSpec(config) {
    const trapCount = config && config.trapCount === 2 ? 2 : 1;
    const trapSize = 2;
    const citySize = 1;

    if (trapCount === 1) {
      const cols = 12;
      const rows = 12;
      const tx = 5;
      const ty = 5;
      return {
        cols,
        rows,
        trapCount,
        trapSize,
        citySize,
        ringCapacities: [...RING_CAPACITIES],
        totalCapacity: TOTAL_GRID_CAPACITY,
        defaultActiveCapacity: DEFAULT_ACTIVE_CAPACITY,
        reserveCapacity: TOTAL_GRID_CAPACITY - DEFAULT_ACTIVE_CAPACITY,
        traps: [{
          index: 0,
          shift: 0,
          x: tx,
          y: ty,
          size: trapSize,
          cx: tx + 1,
          cy: ty + 1,
          localCenter: { x: 1, y: 1 },
          minX: 0,
          maxX: 11
        }]
      };
    }

    const cols = 25;
    const rows = 12;
    return {
      cols,
      rows,
      trapCount,
      trapSize,
      citySize,
      ringCapacities: [...RING_CAPACITIES],
      totalCapacity: TOTAL_GRID_CAPACITY * 2,
      defaultActiveCapacity: DEFAULT_ACTIVE_CAPACITY * 2,
      reserveCapacity: (TOTAL_GRID_CAPACITY - DEFAULT_ACTIVE_CAPACITY) * 2,
      traps: [
        {
          index: 0,
          shift: 1,
          x: 5,
          y: 5,
          size: trapSize,
          cx: 6,
          cy: 6,
          localCenter: { x: 1, y: 1 },
          minX: 0,
          maxX: 11
        },
        {
          index: 1,
          shift: 2,
          x: 18,
          y: 5,
          size: trapSize,
          cx: 19,
          cy: 6,
          localCenter: { x: 1, y: 1 },
          minX: 13,
          maxX: 24
        }
      ]
    };
  }

  function buildBlockedSet(gridSpec, obstacles) {
    const blocked = new Set();
    // 2x2 Trap cores are blocked
    gridSpec.traps.forEach(tr => {
      for (let dx = 0; dx < tr.size; dx++) {
        for (let dy = 0; dy < tr.size; dy++) {
          blocked.add(`${tr.x + dx},${tr.y + dy}`);
        }
      }
    });
    // Divider column for 2-trap mode
    if (gridSpec.trapCount === 2) {
      for (let y = 0; y < gridSpec.rows; y++) {
        blocked.add(`12,${y}`);
      }
    }
    // ONLY permanent obstacles block seats — Purple Flag & Marker Pins NEVER block!
    if (obstacles && typeof obstacles === 'object') {
      for (const k of Object.keys(obstacles)) {
        if (['mountain', 'banner', 'hq'].includes(obstacles[k])) {
          blocked.add(k);
        }
      }
    }
    return blocked;
  }

  function classifyRingFromLocal(rx, ry) {
    const dx = rx < 0 ? -rx : (rx > 1 ? rx - 1 : 0);
    const dy = ry < 0 ? -ry : (ry > 1 ? ry - 1 : 0);
    return Math.max(dx, dy);
  }

  function computeLocalDistFromCenter(rx, ry) {
    // Trap occupies [0..1]x[0..1], center = (1, 1); city at (rx, ry) has center (rx + 0.5, ry + 0.5)
    return Math.hypot((rx + 0.5) - 1, (ry + 0.5) - 1);
  }

  function generateTrapSlots(gridSpec, obstacles, reservedCityAnchors = []) {
    const baseBlocked = buildBlockedSet(gridSpec, obstacles);
    const allSeatsByTrap = gridSpec.traps.map(() => []);
    const slotsByTrap = gridSpec.traps.map(() => []);
    const seatById = {};
    const seatByCoord = {};
    const ringCounts = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };

    gridSpec.traps.forEach(tr => {
      const ringBuckets = { 1: [], 2: [], 3: [], 4: [], 5: [] };

      // Build exact Ring 1 in strict priority order: 8 orthogonals (~1.58) then 4 corners (~2.12)
      RING_1_ORTHO_REL.forEach((o, idx) => {
        const x = tr.x + o.rx;
        const y = tr.y + o.ry;
        const rawDist = computeLocalDistFromCenter(o.rx, o.ry);
        ringBuckets[1].push({
          trapIndex: tr.index,
          x,
          y,
          rx: o.rx,
          ry: o.ry,
          cx: x + 0.5,
          cy: y + 0.5,
          dist: Number(rawDist.toFixed(2)),
          rawDist,
          ring: 1,
          isOrthogonal: true,
          isCorner: false,
          cardinal: o.cardinal,
          isDefaultActive: true,
          isReserve: false,
          sortTie: idx
        });
      });

      RING_1_CORNER_REL.forEach((c, idx) => {
        const x = tr.x + c.rx;
        const y = tr.y + c.ry;
        const rawDist = computeLocalDistFromCenter(c.rx, c.ry);
        ringBuckets[1].push({
          trapIndex: tr.index,
          x,
          y,
          rx: c.rx,
          ry: c.ry,
          cx: x + 0.5,
          cy: y + 0.5,
          dist: Number(rawDist.toFixed(2)),
          rawDist,
          ring: 1,
          isOrthogonal: false,
          isCorner: true,
          cardinal: null,
          isDefaultActive: true,
          isReserve: false,
          sortTie: 10 + idx
        });
      });

      // Build exact Rings 2..5 (20, 28, 36, 44) around 2x2 center
      for (let ry = -5; ry <= 6; ry++) {
        for (let rx = -5; rx <= 6; rx++) {
          const ring = classifyRingFromLocal(rx, ry);
          if (ring < 2 || ring > 5) continue;
          const x = tr.x + rx;
          const y = tr.y + ry;
          const rawDist = computeLocalDistFromCenter(rx, ry);
          const angle = Math.atan2((ry + 0.5) - 1, (rx + 0.5) - 1);
          const isSymR5 = ring === 5 && RING_5_SYMMETRIC_KEYS.has(`${rx},${ry}`);
          ringBuckets[ring].push({
            trapIndex: tr.index,
            x,
            y,
            rx,
            ry,
            cx: x + 0.5,
            cy: y + 0.5,
            dist: Number(rawDist.toFixed(2)),
            rawDist,
            ring,
            isOrthogonal: false,
            isCorner: false,
            cardinal: null,
            isDefaultActive: ring <= 4 || isSymR5,
            isReserve: ring === 5 && !isSymR5,
            angle
          });
        }
      }

      // Sort Rings 2..4 by closest Euclidean distance then angle; Ring 5: 4 symmetric active first, then reserve by dist
      [2, 3, 4].forEach(r => {
        ringBuckets[r].sort((a, b) => (a.rawDist - b.rawDist) || (a.angle - b.angle));
      });
      ringBuckets[5].sort((a, b) => {
        if (a.isDefaultActive !== b.isDefaultActive) return a.isDefaultActive ? -1 : 1;
        return (a.rawDist - b.rawDist) || (a.angle - b.angle);
      });

      let orderIdx = 0;
      [1, 2, 3, 4, 5].forEach(r => {
        ringCounts[r] += ringBuckets[r].length;
        ringBuckets[r].forEach((s, idxInRing) => {
          const seatId = `T${tr.index}-R${r}-S${String(idxInRing + 1).padStart(2, '0')}`;
          const coordKey = `${s.x},${s.y}`;
          const blocked = baseBlocked.has(coordKey);
          const seat = {
            seatId,
            slotKey: seatId,
            orderIndex: orderIdx++,
            trapIndex: s.trapIndex,
            x: s.x,
            y: s.y,
            rx: s.rx,
            ry: s.ry,
            cx: s.cx,
            cy: s.cy,
            dist: s.dist,
            rawDist: s.rawDist,
            ring: s.ring,
            isOrthogonal: s.isOrthogonal,
            isCorner: s.isCorner,
            cardinal: s.cardinal,
            isDefaultActive: s.isDefaultActive,
            isReserve: s.isReserve,
            blocked
          };
          allSeatsByTrap[tr.index].push(seat);
          seatById[seatId] = seat;
          seatByCoord[coordKey] = seat;
        });
      });
    });

    // Reserve valid pinned / manual city anchors without overlap
    const occupiedCoords = new Set(baseBlocked);
    const validPinnedMap = new Map();
    reservedCityAnchors.forEach(pin => {
      let targetSeat = null;
      if (pin.seatId && seatById[pin.seatId]) {
        targetSeat = seatById[pin.seatId];
      } else if (Number.isFinite(pin.x) && Number.isFinite(pin.y)) {
        targetSeat = seatByCoord[`${pin.x},${pin.y}`] || null;
      }
      if (targetSeat && !occupiedCoords.has(`${targetSeat.x},${targetSeat.y}`)) {
        occupiedCoords.add(`${targetSeat.x},${targetSeat.y}`);
        validPinnedMap.set(pin.memberId, targetSeat);
      }
    });

    gridSpec.traps.forEach(tr => {
      slotsByTrap[tr.index] = allSeatsByTrap[tr.index].filter(s => !occupiedCoords.has(`${s.x},${s.y}`));
    });

    return {
      slotsByTrap,
      allSeatsByTrap,
      seatById,
      seatByCoord,
      ringCounts,
      validPinnedMap,
      baseBlocked
    };
  }

  function detectGapsAndDisplacements(gridSpec, allSeatsByTrap, placements, stateObj) {
    const occupiedSeatIds = new Set(placements.map(p => p.seatId));
    const placementBySeatId = {};
    placements.forEach(p => { placementBySeatId[p.seatId] = p; });

    const innerGaps = [];
    let blockedDefaultCount = 0;
    let reserveUsedCount = 0;
    let leadMisplacedCount = 0;

    gridSpec.traps.forEach(tr => {
      const trapSeats = allSeatsByTrap[tr.index] || [];
      const trapPlacements = placements.filter(p => p.trapIndex === tr.index);
      const maxOrderPlaced = trapPlacements.reduce((mx, p) => Math.max(mx, p.orderIndex), -1);

      trapSeats.forEach(s => {
        if (s.isDefaultActive && s.blocked) blockedDefaultCount += 1;
        if (s.isReserve && occupiedSeatIds.has(s.seatId)) reserveUsedCount += 1;
        if (s.isDefaultActive && !s.blocked && !occupiedSeatIds.has(s.seatId) && s.orderIndex < maxOrderPlaced) {
          innerGaps.push(s);
        }
      });

      const orthoOccupiedByNonLead = trapSeats.filter(s => {
        if (!s.isOrthogonal) return false;
        const pl = placementBySeatId[s.seatId];
        return pl && pl.member.role !== 'rally_lead';
      });
      const outerActiveLeads = trapPlacements.filter(p => (
        p.member.role === 'rally_lead' && p.member.trapAttendancePct >= 40 && !p.isOrthogonal
      ));
      leadMisplacedCount += Math.min(orthoOccupiedByNonLead.length, outerActiveLeads.length);
    });

    return {
      innerGaps,
      innerGapCount: innerGaps.length,
      blockedDefaultCount,
      reserveUsedCount,
      displacedCount: blockedDefaultCount,
      leadMisplacedCount,
      purpleFlagBlocking: false // Purple Flag is strictly non-blocking
    };
  }

  function getRoleLabel(role) {
    if (role === 'rally_lead') return t('war.roleRallyLead');
    if (role === 'reserve') return t('war.roleReserve');
    return t('war.roleJoiner');
  }

  function computeLayout(stateObj, nowDate = new Date()) {
    const cfg = stateObj.config;
    const gridSpec = getGridSpec(cfg);
    const { scoresById, normalizedWeights } = computeRosterScores(
      stateObj.members,
      stateObj.weights,
      cfg.ledgerDecayDays,
      nowDate
    );

    const manualSeats = stateObj.manualSeats || {};
    const requestedPins = [];
    stateObj.members.forEach(m => {
      if (manualSeats[m.id]) {
        requestedPins.push({ memberId: m.id, seatId: manualSeats[m.id], isManual: true });
      } else if (m.pinned && m.pinnedSlot) {
        const tIdx = cfg.trapCount === 2 ? (m.pinnedSlot.trapIndex === 1 ? 1 : 0) : 0;
        requestedPins.push({
          memberId: m.id,
          x: m.pinnedSlot.x,
          y: m.pinnedSlot.y,
          trapIndex: tIdx,
          isManual: false
        });
      }
    });

    const {
      slotsByTrap,
      allSeatsByTrap,
      seatById,
      seatByCoord,
      ringCounts,
      validPinnedMap,
      baseBlocked
    } = generateTrapSlots(gridSpec, stateObj.obstacles, requestedPins);

    const placements = [];
    const placementByMember = {};
    const placementBySeatId = {};

    function assign(member, slot, reasonKey, reasonVars) {
      const sc = scoresById[member.id];
      const item = {
        memberId: member.id,
        member,
        score: sc,
        seatId: slot.seatId,
        orderIndex: slot.orderIndex,
        trapIndex: slot.trapIndex,
        x: slot.x,
        y: slot.y,
        rx: slot.rx,
        ry: slot.ry,
        cx: slot.cx,
        cy: slot.cy,
        dist: slot.dist,
        ring: slot.ring,
        isOrthogonal: Boolean(slot.isOrthogonal),
        isCorner: Boolean(slot.isCorner),
        isDefaultActive: Boolean(slot.isDefaultActive),
        isReserve: Boolean(slot.isReserve),
        cardinal: slot.cardinal || null,
        pinnedActive: Boolean(member.pinned || manualSeats[member.id]),
        manualActive: Boolean(manualSeats[member.id]),
        reasonKey,
        reasonVars,
        reasonText: t(reasonKey, reasonVars)
      };
      placements.push(item);
      placementByMember[member.id] = item;
      placementBySeatId[slot.seatId] = item;
    }

    // 1. Place valid pinned / manually dragged members into their locked seatIds
    const placedIds = new Set();
    stateObj.members.forEach(m => {
      const seat = validPinnedMap.get(m.id);
      if (!seat) return;
      assign(m, seat, manualSeats[m.id] ? 'war.reasonManualSwap' : 'war.reasonPinned', {
        role: getRoleLabel(m.role),
        att: m.trapAttendancePct,
        ring: seat.ring
      });
      placedIds.add(m.id);
    });

    // Partition remaining unpinned members by target trap
    const trapBuckets = gridSpec.traps.map(() => ({ leads: [], core: [], outer: [] }));
    const unpinned = stateObj.members.filter(m => !placedIds.has(m.id));

    unpinned.forEach(m => {
      const tIdx = cfg.trapCount === 2 ? (m.shift === 2 ? 1 : 0) : 0;
      const bucket = trapBuckets[tIdx];
      const offShiftSingle = cfg.trapCount === 1 && cfg.shiftFocus !== 'all' && String(m.shift) !== String(cfg.shiftFocus);

      if (m.role === 'rally_lead' && !offShiftSingle && m.trapAttendancePct >= 40) {
        bucket.leads.push(m);
      } else if (m.role === 'reserve' || m.trapAttendancePct < 50 || offShiftSingle) {
        bucket.outer.push({
          member: m,
          causeKey: m.role === 'reserve'
            ? 'war.causeReserveRole'
            : (offShiftSingle ? 'war.causeOffShift' : 'war.causeLowAtt')
        });
      } else {
        bucket.core.push(m);
      }
    });

    const sortByQuality = (a, b) => {
      const sa = scoresById[a.id].mqs;
      const sb = scoresById[b.id].mqs;
      if (sb !== sa) return sb - sa;
      if (b.trapAttendancePct !== a.trapAttendancePct) return b.trapAttendancePct - a.trapAttendancePct;
      return b.powerM - a.powerM;
    };

    // 2. Distribute per trap with zero inner gaps:
    //    Priority: 8 Ring-1 Orthogonals (1.58) for active Rally Leads -> 4 Ring-1 Corners (2.12)
    //              -> Contiguous Joiners across Rings 2..4 + 4 symmetric Ring 5 (100 default)
    //              -> Outer / Reserves packed seamlessly at end of active block (no holes)
    gridSpec.traps.forEach(tr => {
      const available = [...slotsByTrap[tr.index]];
      const bucket = trapBuckets[tr.index];

      bucket.leads.sort((a, b) => (scoresById[b.id].mqs - scoresById[a.id].mqs) || (b.powerM - a.powerM));
      bucket.core.sort(sortByQuality);
      bucket.outer.sort((a, b) => sortByQuality(a.member, b.member));

      // Place active Rally Leads on the 8 Ring-1 Orthogonal seats (~1.58) first, then Corners (~2.12)
      bucket.leads.forEach(lead => {
        if (available.length === 0) return;
        let slotIdx = available.findIndex(s => s.isOrthogonal);
        if (slotIdx < 0) slotIdx = available.findIndex(s => s.isCorner);
        if (slotIdx < 0) slotIdx = 0;
        const slot = available.splice(slotIdx, 1)[0];
        assign(lead, slot, 'war.reasonLeadRing1', {
          pow: lead.powerM,
          mqs: scoresById[lead.id].mqs,
          dist: slot.dist.toFixed(2)
        });
      });

      // Pack Core Joiners tightly outward with zero empty gaps
      bucket.core.forEach(joiner => {
        if (available.length === 0) return;
        const slot = available.shift();
        assign(joiner, slot, 'war.reasonCoreJoiner', {
          ring: slot.ring,
          dist: slot.dist.toFixed(2),
          mqs: scoresById[joiner.id].mqs,
          att: joiner.trapAttendancePct
        });
      });

      // Pack Outer / Reserves right after Core (contiguous, zero holes, staying within default 100 cap when <=100)
      bucket.outer.forEach(entry => {
        if (available.length === 0) return;
        const slot = available.shift();
        const cause = t(entry.causeKey, { att: entry.member.trapAttendancePct });
        assign(entry.member, slot, 'war.reasonReserveOuter', { cause, ring: slot.ring });
      });
    });

    const diagnostics = detectGapsAndDisplacements(gridSpec, allSeatsByTrap, placements, stateObj);

    // Compute Alliance KPIs
    const count = stateObj.members.length;
    const avgMqs = count > 0
      ? Math.round(stateObj.members.reduce((acc, m) => acc + scoresById[m.id].mqs, 0) / count)
      : 0;
    const ring1 = placements.filter(p => p.ring === 1);
    const ring1Att = ring1.length > 0
      ? Math.round(ring1.reduce((acc, p) => acc + p.member.trapAttendancePct, 0) / ring1.length)
      : 0;
    const staleCount = stateObj.members.filter(m => scoresById[m.id].freshness.tier === 'stale').length;

    const ringOccupancy = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    placements.forEach(p => {
      if (ringOccupancy[p.ring] !== undefined) ringOccupancy[p.ring] += 1;
    });

    return {
      gridSpec,
      baseBlocked,
      allSeatsByTrap,
      seatById,
      seatByCoord,
      ringCounts,
      ringOccupancy,
      scoresById,
      normalizedWeights,
      placements,
      placementByMember,
      placementBySeatId,
      diagnostics,
      stats: {
        count,
        avgMqs,
        ring1Att,
        staleCount,
        ring1Count: ring1.length,
        defaultCap: gridSpec.defaultActiveCapacity,
        totalCap: gridSpec.totalCapacity
      }
    };
  }

  // -------------------------------------------------------------------
  // 5. MIN-TELEPORT DIFF OPTIMIZER + SEAT SWAP & TRAP ORDERS TEXT
  // -------------------------------------------------------------------
  function computeMemberPriority(member, scoreObj, cfg) {
    const roleMult = member.role === 'rally_lead' ? 1.35 : (member.role === 'reserve' ? 0.55 : 1.0);
    const attFactor = member.trapAttendancePct < 50 ? 0.62 : 1.0;
    const offShift = cfg.trapCount === 1 && cfg.shiftFocus !== 'all' && String(member.shift) !== String(cfg.shiftFocus);
    const shiftFactor = offShift ? 0.65 : 1.0;
    return Math.max(5, scoreObj.mqs * roleMult * attFactor * shiftFactor);
  }

  function computeMinTeleportDiff(stateObj, layoutResult) {
    const prev = stateObj.previousLayout || {};
    const cfg = stateObj.config;
    const traps = layoutResult.gridSpec.traps;
    const scoresById = layoutResult.scoresById;

    const baseSeats = [];
    stateObj.members.forEach(m => {
      const p = prev[m.id];
      if (!p) return;
      const tIdx = cfg.trapCount === 2 ? (p.trapIndex === 1 ? 1 : 0) : 0;
      const tr = traps[tIdx] || traps[0];
      const rx = p.x - tr.x;
      const ry = p.y - tr.y;
      const cx = p.x + 0.5;
      const cy = p.y + 0.5;
      const dist = Math.max(1.5, Number(computeLocalDistFromCenter(rx, ry).toFixed(2)));
      const ring = Math.max(1, Math.min(5, classifyRingFromLocal(rx, ry)));
      baseSeats.push({
        member: m,
        score: scoresById[m.id],
        priority: computeMemberPriority(m, scoresById[m.id], cfg),
        x: p.x,
        y: p.y,
        cx,
        cy,
        trapIndex: tr.index,
        dist,
        ring
      });
    });

    if (baseSeats.length < 2) {
      return {
        hasBaseline: false,
        swaps: [],
        totalTeleports: 0,
        distImprovementPct: 0,
        attImprovementPct: 0,
        swapByMemberId: {}
      };
    }

    function slotUtility(seatMember, targetSeat) {
      let u = seatMember.priority / targetSeat.dist;
      if (cfg.trapCount === 2) {
        const wantedTrap = seatMember.member.shift === 2 ? 1 : 0;
        if (targetSeat.trapIndex !== wantedTrap) u *= 0.45;
      }
      return u;
    }

    const unpinnedSeats = baseSeats.filter(s => !s.member.pinned);
    const allCandidates = [];
    for (let i = 0; i < unpinnedSeats.length; i++) {
      for (let j = i + 1; j < unpinnedSeats.length; j++) {
        const a = unpinnedSeats[i];
        const b = unpinnedSeats[j];
        const before = slotUtility(a, a) + slotUtility(b, b);
        const after = slotUtility(a, b) + slotUtility(b, a);
        const gain = after - before;
        if (gain > 0.35) {
          const gainPct = before > 0 ? Number(((gain / before) * 100).toFixed(1)) : 0;
          allCandidates.push({ a, b, gain, gainPct });
        }
      }
    }
    allCandidates.sort((x, y) => y.gain - x.gain);

    const usedIds = new Set();
    const chosen = [];
    for (const cand of allCandidates) {
      if (chosen.length >= 8) break;
      if (usedIds.has(cand.a.member.id) || usedIds.has(cand.b.member.id)) continue;
      usedIds.add(cand.a.member.id);
      usedIds.add(cand.b.member.id);
      chosen.push(cand);
    }

    const weightedDistBefore = baseSeats.reduce((acc, s) => acc + s.priority * s.dist, 0);
    const simulated = baseSeats.map(s => ({ ...s }));
    const simMap = new Map(simulated.map(s => [s.member.id, s]));

    const swapByMemberId = {};
    const swaps = chosen.map((c, idx) => {
      const sa = simMap.get(c.a.member.id);
      const sb = simMap.get(c.b.member.id);
      const tmp = { x: sa.x, y: sa.y, cx: sa.cx, cy: sa.cy, dist: sa.dist, ring: sa.ring, trapIndex: sa.trapIndex };
      Object.assign(sa, { x: sb.x, y: sb.y, cx: sb.cx, cy: sb.cy, dist: sb.dist, ring: sb.ring, trapIndex: sb.trapIndex });
      Object.assign(sb, tmp);

      const pair = {
        index: idx + 1,
        aId: c.a.member.id,
        aName: c.a.member.name,
        aFrom: { x: c.a.x, y: c.a.y, cx: c.a.cx, cy: c.a.cy, ring: c.a.ring },
        aTo: { x: c.b.x, y: c.b.y, cx: c.b.cx, cy: c.b.cy, ring: c.b.ring },
        bId: c.b.member.id,
        bName: c.b.member.name,
        bFrom: { x: c.b.x, y: c.b.y, cx: c.b.cx, cy: c.b.cy, ring: c.b.ring },
        bTo: { x: c.a.x, y: c.a.y, cx: c.a.cx, cy: c.a.cy, ring: c.a.ring },
        gainPct: c.gainPct
      };

      swapByMemberId[pair.aId] = { otherName: pair.bName, toX: pair.aTo.x, toY: pair.aTo.y, gainPct: pair.gainPct };
      swapByMemberId[pair.bId] = { otherName: pair.aName, toX: pair.bTo.x, toY: pair.bTo.y, gainPct: pair.gainPct };
      return pair;
    });

    const weightedDistAfter = simulated.reduce((acc, s) => acc + s.priority * s.dist, 0);
    const distImprovementPct = weightedDistBefore > 0
      ? Number(Math.max(0, ((weightedDistBefore - weightedDistAfter) / weightedDistBefore) * 100).toFixed(1))
      : 0;

    const r12Before = baseSeats.filter(s => s.ring <= 2);
    const r12After = simulated.filter(s => s.ring <= 2);
    const avgAttBefore = r12Before.length > 0 ? r12Before.reduce((a, s) => a + s.member.trapAttendancePct, 0) / r12Before.length : 0;
    const avgAttAfter = r12After.length > 0 ? r12After.reduce((a, s) => a + s.member.trapAttendancePct, 0) / r12After.length : 0;
    const attImprovementPct = Number(Math.max(0, avgAttAfter - avgAttBefore).toFixed(1));

    return {
      hasBaseline: true,
      swaps,
      totalTeleports: swaps.length * 2,
      distImprovementPct,
      attImprovementPct,
      swapByMemberId
    };
  }

  function swapMemberSeatsInState(stateObj, memberIdA, memberIdB, layoutOverride = null) {
    if (!memberIdA || !memberIdB || memberIdA === memberIdB) return false;
    const layout = layoutOverride || computeLayout(stateObj);
    const pA = layout.placementByMember[memberIdA];
    const pB = layout.placementByMember[memberIdB];
    if (!pA || !pB) return false;
    if (!stateObj.manualSeats || typeof stateObj.manualSeats !== 'object') stateObj.manualSeats = {};
    stateObj.manualSeats[memberIdA] = pB.seatId;
    stateObj.manualSeats[memberIdB] = pA.seatId;
    const mA = stateObj.members.find(m => m.id === memberIdA);
    const mB = stateObj.members.find(m => m.id === memberIdB);
    if (mA && mA.pinned) mA.pinnedSlot = { x: pB.x, y: pB.y, trapIndex: pB.trapIndex };
    if (mB && mB.pinned) mB.pinnedSlot = { x: pA.x, y: pA.y, trapIndex: pA.trapIndex };
    return true;
  }

  function moveMemberToSeatInState(stateObj, memberId, targetSeatId, layoutOverride = null) {
    const layout = layoutOverride || computeLayout(stateObj);
    const seat = layout.seatById[targetSeatId];
    if (!seat || seat.blocked) return false;
    const occupant = layout.placementBySeatId[targetSeatId];
    if (occupant && occupant.memberId !== memberId) {
      return swapMemberSeatsInState(stateObj, memberId, occupant.memberId, layout);
    }
    if (!stateObj.manualSeats || typeof stateObj.manualSeats !== 'object') stateObj.manualSeats = {};
    stateObj.manualSeats[memberId] = targetSeatId;
    const m = stateObj.members.find(x => x.id === memberId);
    if (m && m.pinned) m.pinnedSlot = { x: seat.x, y: seat.y, trapIndex: seat.trapIndex };
    return true;
  }

  function setPurpleFlagInState(stateObj, x, y, enabled = true, label = '') {
    const grid = getGridSpec(stateObj.config);
    stateObj.purpleFlag = {
      enabled: Boolean(enabled),
      x: Math.round(clamp(x, 0, grid.cols - 1)),
      y: Math.round(clamp(y, 0, grid.rows - 1)),
      trapIndex: grid.trapCount === 2 && x >= 13 ? 1 : 0,
      label: String(label || (stateObj.purpleFlag && stateObj.purpleFlag.label) || '').trim().slice(0, 24)
    };
    return stateObj.purpleFlag;
  }

  function addMarkerPinInState(stateObj, x, y, label) {
    const grid = getGridSpec(stateObj.config);
    const gx = Math.round(clamp(x, 0, grid.cols - 1));
    const gy = Math.round(clamp(y, 0, grid.rows - 1));
    if (!Array.isArray(stateObj.markers)) stateObj.markers = [];
    const cleanLabel = String(label || '').trim().slice(0, 18) || (getLang() === 'en' ? 'TP Here' : 'نقل هنا');
    const existing = stateObj.markers.find(mk => mk.x === gx && mk.y === gy);
    if (existing) {
      existing.label = cleanLabel;
      return existing;
    }
    const pin = {
      id: `pin_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
      x: gx,
      y: gy,
      label: cleanLabel
    };
    stateObj.markers.push(pin);
    if (stateObj.markers.length > 24) stateObj.markers.shift();
    return pin;
  }

  function moveMarkerPinInState(stateObj, pinId, x, y) {
    if (!Array.isArray(stateObj.markers)) return false;
    const pin = stateObj.markers.find(mk => mk.id === pinId);
    if (!pin) return false;
    const grid = getGridSpec(stateObj.config);
    pin.x = Math.round(clamp(x, 0, grid.cols - 1));
    pin.y = Math.round(clamp(y, 0, grid.rows - 1));
    return true;
  }

  function removeMarkerPinInState(stateObj, pinId) {
    if (!Array.isArray(stateObj.markers)) return false;
    const before = stateObj.markers.length;
    stateObj.markers = stateObj.markers.filter(mk => mk.id !== pinId);
    return stateObj.markers.length !== before;
  }

  function getJoinerHeroesDisplay(stateObj) {
    const custom = String(stateObj?.config?.allowedJoinerHeroes || '').trim();
    if (custom) return custom;
    return getLang() === 'en' ? DEFAULT_JOINER_HEROES_EN : DEFAULT_JOINER_HEROES_AR;
  }

  function buildTrapOrdersText(stateObj, layoutOverride = null) {
    const isEn = getLang() === 'en';
    const layout = layoutOverride || computeLayout(stateObj);
    const alliance = stateObj.allianceName || (isEn ? 'Alliance' : 'التحالف');
    const timeNote = String(stateObj.config.trapTimeNote || '').trim();
    const joinerHeroes = getJoinerHeroesDisplay(stateObj);

    const ring1 = layout.placements
      .filter(p => p.trapIndex === 0 && p.ring === 1)
      .sort((a, b) => (a.isOrthogonal !== b.isOrthogonal ? (a.isOrthogonal ? -1 : 1) : a.orderIndex - b.orderIndex));
    const ortho8 = ring1.filter(p => p.isOrthogonal);
    const corner4 = ring1.filter(p => p.isCorner);

    const lines = [
      isEn
        ? `LEVIATHAN TRAP ORDERS — ${alliance}`
        : `أوامر فخ ليفياثان — ${alliance}`,
      isEn
        ? `Cadence: Every 2 calendar days • Duration: 30m${timeNote ? ` • Next: ${timeNote}` : ''}`
        : `الموعد: كل يومين تقويميين • المدة: 30 دقيقة${timeNote ? ` • القادم: ${timeNote}` : ''}`,
      isEn
        ? `Grid: ${layout.stats.count} Active (R1:12 | R2:20 | R3:28 | R4:36 | R5:4+40 Reserve)`
        : `الشبكة: ${layout.stats.count} نشط (ح1: 12 | ح2: 20 | ح3: 28 | ح4: 36 | ح5: 4+40 احتياط)`,
      '----------------------------------------',
      isEn
        ? `RING 1 ORTHOGONAL 8 (Dist 1.58 — Active Rally Leads):`
        : `الحلقة 1 المتعامدة (8 مقاعد • مسافة 1.58 — قادة الحشد):`
    ];

    ortho8.forEach((p, idx) => {
      lines.push(`${idx + 1}. ${getMemberDisplayName(p.member, idx + 1)} (${p.x},${p.y})`);
    });

    lines.push(isEn
      ? `RING 1 CORNERS 4 (Dist 2.12 — Top Joiners):`
      : `الحلقة 1 الزوايا (4 مقاعد • مسافة 2.12 — أقوى المنضمين):`);

    corner4.forEach((p, idx) => {
      lines.push(`${idx + 9}. ${getMemberDisplayName(p.member, idx + 9)} (${p.x},${p.y})`);
    });

    lines.push('----------------------------------------');
    lines.push(isEn
      ? `Slot 1: Damage-boost heroes only (top 4 skill levels): ${joinerHeroes}`
      : `الخانة 1: أبطال زيادة الضرر فقط (أعلى 4 مهارات بالمستوى): ${joinerHeroes}`);

    if (stateObj.purpleFlag && stateObj.purpleFlag.enabled) {
      lines.push(isEn
        ? `RALLY POINT (Teleport Anchor): (${stateObj.purpleFlag.x},${stateObj.purpleFlag.y})`
        : `نقطة التجمع (العلم البنفسجي): (${stateObj.purpleFlag.x},${stateObj.purpleFlag.y})`);
    }
    if (Array.isArray(stateObj.markers) && stateObj.markers.length > 0) {
      const mStr = stateObj.markers.slice(0, 6).map(mk => `${mk.label} (${mk.x},${mk.y})`).join(' | ');
      lines.push(isEn ? `GUIDE PINS: ${mStr}` : `علامات الإرشاد: ${mStr}`);
    }
    lines.push('TactikOps | https://tactikops.pages.dev');
    return lines.join('\n');
  }

  function buildSwapAnnouncementText(stateObj, diffObj) {
    const alliance = stateObj.allianceName || (getLang() === 'en' ? 'Alliance' : 'التحالف');
    const lines = [
      t('war.copySwapsHeader', { alliance }),
      '----------------------------------------'
    ];
    diffObj.swaps.forEach(sw => {
      lines.push(`${sw.index}. ${t('war.diffPairLine', {
        a: sw.aName,
        ax: sw.aFrom.x,
        ay: sw.aFrom.y,
        b: sw.bName,
        bx: sw.bFrom.x,
        by: sw.bFrom.y,
        gain: sw.gainPct
      })}`);
    });
    lines.push('----------------------------------------');
    lines.push(t('war.copySwapsFooter', {
      distPct: diffObj.distImprovementPct,
      attPct: diffObj.attImprovementPct
    }));
    lines.push('https://tactikops.pages.dev');
    return lines.join('\n');
  }

  // -------------------------------------------------------------------
  // 6. DEMO 100-MEMBER ALLIANCE (FULL 12/20/28/36/44 GRID) & CSV PARSER
  // -------------------------------------------------------------------
  function buildDemoAlliance(nowDate = new Date(), targetCount = 100) {
    const total = Math.max(12, Math.min(140, Math.floor(Number(targetCount) || 100)));
    const d0 = shiftUtcDateStr(0, nowDate);
    const d2 = shiftUtcDateStr(-2, nowDate);
    const d5 = shiftUtcDateStr(-5, nowDate);
    const d9 = shiftUtcDateStr(-9, nowDate);
    const d16 = shiftUtcDateStr(-16, nowDate);
    const d20 = shiftUtcDateStr(-20, nowDate);

    const leadNames = [
      'أبو فهد | AbuFahd', 'سلطان | Sultan', 'Vanguard-K', 'صقر | Saqr',
      'نواف | Nawaf', 'Kestrel-01', 'فيصل | Faisal', 'IronLead-8'
    ];
    const joinerPrefixes = [
      'بدر', 'راشد', 'طلال', 'ماجد', 'خالد', 'سالم', 'عمر', 'زياد', 'فهد', 'ناصر',
      'تركي', 'سعد', 'مشعل', 'وليد', 'ياسر', 'عادل', 'حمد', 'بندر', 'ريان', 'مهند',
      'Apex', 'Shadow', 'Cobalt', 'Rift', 'Pulse', 'Viper', 'Hawk', 'Aegis', 'Titan', 'Nova'
    ];

    const rawMembers = [];
    // 8 Active Rally Leads -> fill all 8 Ring-1 Orthogonal seats (~1.58)
    for (let i = 0; i < Math.min(8, total); i++) {
      rawMembers.push({
        id: `m${String(i + 1).padStart(3, '0')}`,
        name: leadNames[i],
        role: 'rally_lead',
        powerM: Number((198 - i * 4.2).toFixed(1)),
        marchCap: 208000 - i * 2500,
        troopTier: 'T10',
        buildQuality: 96 - i * 2,
        trapAttendancePct: 99 - i,
        duelEfficiency: Number((2.2 - i * 0.06).toFixed(2)),
        shift: i % 2 === 0 ? 1 : 2,
        lastVerified: i < 5 ? d0 : d2,
        pinned: false,
        ledger: i === 0 ? [{ id: 'l1', type: 'credit', delta: 4, reason: 'قيادة حشود الفخ', date: d2, expiresDays: 14 }] : []
      });
    }

    // Remaining active joiners + 8 outer reserves
    const reserveCount = total >= 40 ? 8 : Math.min(3, Math.max(0, total - 8));
    const joinerCount = Math.max(0, total - rawMembers.length - reserveCount);

    for (let j = 0; j < joinerCount; j++) {
      const idx = rawMembers.length + 1;
      const baseName = joinerPrefixes[j % joinerPrefixes.length];
      const suffix = j >= joinerPrefixes.length ? `-${Math.floor(j / joinerPrefixes.length) + 1}` : '';
      const frac = j / Math.max(1, joinerCount);
      rawMembers.push({
        id: `m${String(idx).padStart(3, '0')}`,
        name: `${baseName}${suffix}`,
        role: 'joiner',
        powerM: Number((156 - frac * 68).toFixed(1)),
        marchCap: Math.round(182000 - frac * 46000),
        troopTier: frac < 0.25 ? 'T10' : (frac < 0.8 ? 'T9' : 'T8'),
        buildQuality: Math.round(88 - frac * 32),
        trapAttendancePct: Math.round(97 - frac * 39),
        duelEfficiency: Number((1.92 - frac * 0.85).toFixed(2)),
        shift: j % 2 === 0 ? 1 : 2,
        lastVerified: frac < 0.45 ? d0 : (frac < 0.72 ? d2 : (frac < 0.9 ? d5 : d9)),
        pinned: false,
        ledger: []
      });
    }

    for (let r = 0; r < reserveCount; r++) {
      const idx = rawMembers.length + 1;
      rawMembers.push({
        id: `m${String(idx).padStart(3, '0')}`,
        name: `احتياط-${r + 1} | Res-${r + 1}`,
        role: 'reserve',
        powerM: Number((82 - r * 3.1).toFixed(1)),
        marchCap: 128000 - r * 2500,
        troopTier: 'T8',
        buildQuality: 54 - r * 2,
        trapAttendancePct: Math.max(20, 42 - r * 3),
        duelEfficiency: Number((0.88 - r * 0.05).toFixed(2)),
        shift: r % 2 === 0 ? 1 : 2,
        lastVerified: r < 4 ? d16 : d20,
        pinned: false,
        ledger: r === 0 ? [{ id: 'l5', type: 'debit', delta: 4, reason: 'غياب 3 فخوخ', date: d2, expiresDays: 14 }] : []
      });
    }

    const stateObj = createDefaultState();
    stateObj.allianceName = getLang() === 'en' ? 'Example Alliance' : 'مثال التحالف';
    stateObj.config.trapTimeNote = '';
    stateObj.obstacles = {};
    stateObj.purpleFlag = {
      enabled: true,
      x: 5,
      y: 3,
      trapIndex: 0,
      label: getLang() === 'en' ? 'Rally Point' : 'نقطة التجمع'
    };
    stateObj.markers = [
      { id: 'pin_1', x: 6, y: 4, label: getLang() === 'en' ? 'Lead' : 'قائد' },
      { id: 'pin_2', x: 4, y: 6, label: getLang() === 'en' ? 'TP Here' : 'نقل هنا' }
    ];
    stateObj.members = rawMembers.map(m => sanitizeMember({ ...m, isNeutral: false, hasRealMetrics: true }, 14));

    const opt = computeLayout(stateObj, nowDate);
    const prev = {};
    opt.placements.forEach(p => {
      prev[p.memberId] = { x: p.x, y: p.y, trapIndex: p.trapIndex, seatId: p.seatId };
    });

    // Scramble 5 inner/outer pairs so Min-Teleport Diff surfaces crisp high-gain swaps
    const lastIdx = rawMembers.length - 1;
    const scramblePairs = [
      [rawMembers[1]?.id, rawMembers[lastIdx]?.id],
      [rawMembers[2]?.id, rawMembers[lastIdx - 1]?.id],
      [rawMembers[4]?.id, rawMembers[lastIdx - 2]?.id],
      [rawMembers[8]?.id, rawMembers[lastIdx - 3]?.id],
      [rawMembers[9]?.id, rawMembers[lastIdx - 4]?.id]
    ];
    scramblePairs.forEach(([idA, idB]) => {
      if (idA && idB && prev[idA] && prev[idB]) {
        const tmp = prev[idA];
        prev[idA] = prev[idB];
        prev[idB] = tmp;
      }
    });
    stateObj.previousLayout = prev;
    return stateObj;
  }

  function parseCsvRows(rawText, defaultDecayDays = 14) {
    const lines = String(rawText || '').split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    const parsed = [];

    lines.forEach(line => {
      const sep = line.includes('\t') ? '\t' : (line.includes('|') ? '|' : ',');
      const cols = line.split(sep).map(c => c.trim());
      if (cols.length < 2) return;
      const firstLow = cols[0].toLowerCase();
      if (firstLow === 'name' || firstLow === 'الاسم' || firstLow === 'player') return;

      const roleRaw = String(cols[1] || '').toLowerCase();
      let role = 'joiner';
      if (/lead|rally|قائد|حشد/.test(roleRaw)) role = 'rally_lead';
      else if (/res|احتياط|sub/.test(roleRaw)) role = 'reserve';

      let powerVal = parseFloat(normalizeDigits(cols[2] || '80').replace(/[^0-9.]/g, ''));
      if (!Number.isFinite(powerVal)) powerVal = 80;
      if (powerVal > 50000) powerVal = powerVal / 1e6; // auto-convert raw power to Millions

      let marchVal = parseFloat(normalizeDigits(cols[3] || '150000').replace(/[^0-9.]/g, ''));
      if (!Number.isFinite(marchVal)) marchVal = 150000;
      if (marchVal > 0 && marchVal < 1000 && /k/i.test(cols[3] || '')) marchVal *= 1000;

      const tierMatch = String(cols[4] || 'T9').toUpperCase().match(/T(?:10|[1-9])/);
      const troopTier = tierMatch ? tierMatch[0] : 'T9';

      const buildQuality = parseFloat(normalizeDigits(cols[5] || '70').replace(/[^0-9.]/g, ''));
      const trapAttendancePct = parseFloat(normalizeDigits(cols[6] || '80').replace(/[^0-9.]/g, ''));
      const duelEfficiency = parseFloat(normalizeDigits(cols[7] || '1.2').replace(/[^0-9.]/g, ''));
      const shiftRaw = normalizeDigits(cols[8] || '1');
      const shift = /2/.test(shiftRaw) ? 2 : 1;
      const lastVerified = /^\d{4}-\d{2}-\d{2}$/.test(cols[9] || '') ? cols[9] : getUtcDateStr();

      parsed.push(sanitizeMember({
        name: cols[0],
        role,
        powerM: powerVal,
        marchCap: marchVal,
        troopTier,
        buildQuality: Number.isFinite(buildQuality) ? buildQuality : 70,
        trapAttendancePct: Number.isFinite(trapAttendancePct) ? trapAttendancePct : 80,
        duelEfficiency: Number.isFinite(duelEfficiency) ? duelEfficiency : 1.2,
        shift,
        lastVerified,
        pinned: false
      }, defaultDecayDays));
    });

    return parsed;
  }

  // -------------------------------------------------------------------
  // 7. MEMBER DIFF-ONLY COMPARISON HELPER
  // -------------------------------------------------------------------
  function computeMemberDiff(oldM, newM) {
    const fields = [
      { key: 'name', labelKey: 'war.fName' },
      { key: 'role', labelKey: 'war.fRole', fmt: v => getRoleLabel(v) },
      { key: 'powerM', labelKey: 'war.fPower', fmt: v => `${v}M` },
      { key: 'marchCap', labelKey: 'war.fMarchCap', fmt: v => fmtNum(v) },
      { key: 'troopTier', labelKey: 'war.fTier' },
      { key: 'buildQuality', labelKey: 'war.fBuild', fmt: v => `${v}/100` },
      { key: 'trapAttendancePct', labelKey: 'war.fAttendance', fmt: v => `${v}%` },
      { key: 'duelEfficiency', labelKey: 'war.fDuelEff', fmt: v => String(v) },
      { key: 'shift', labelKey: 'war.fShift', fmt: v => v === 2 ? t('war.shift2') : t('war.shift1') },
      { key: 'lastVerified', labelKey: 'war.fLastVerified' },
      { key: 'pinned', labelKey: 'war.fPinned', fmt: v => v ? 'ON' : 'OFF' }
    ];
    const diffs = [];
    fields.forEach(f => {
      if (String(oldM[f.key]) !== String(newM[f.key])) {
        const format = f.fmt || (v => String(v));
        diffs.push({
          key: f.key,
          label: t(f.labelKey),
          oldVal: format(oldM[f.key]),
          newVal: format(newM[f.key])
        });
      }
    });
    return diffs;
  }

  // -------------------------------------------------------------------
  // 8. CANVAS RENDERER (60FPS MATTE 90/9/1 + EXPORT PNG + 7S LOOP VIDEO)
  // -------------------------------------------------------------------
  const ARABIC_CHAR_RE = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/;

  function hasArabicText(str) {
    return ARABIC_CHAR_RE.test(String(str || ''));
  }

  function truncateText(ctx, str, maxW) {
    const s = String(str || '').trim();
    if (!s || ctx.measureText(s).width <= maxW) return s;
    const ell = '…';
    let out = s;
    while (out.length > 1 && ctx.measureText(`${out}${ell}`).width > maxW) {
      out = out.slice(0, -1).replace(/[\s\u064B-\u065F\u0670]+$/u, '');
    }
    return out ? `${out}${ell}` : ell;
  }

  function drawRtlLabelValue(ctx, rightX, y, label, value, opts = {}) {
    const gap = opts.gap ?? 4;
    const labelFont = opts.labelFont || '700 11.5px "IBM Plex Sans Arabic", "Cairo", sans-serif';
    const valueFont = opts.valueFont || '700 11.5px "JetBrains Mono", monospace';
    const labelColor = opts.labelColor || '#94A3B8';
    const valueColor = opts.valueColor || '#EAECEF';

    ctx.save();
    ctx.textBaseline = opts.baseline || 'alphabetic';
    ctx.direction = 'rtl';
    ctx.textAlign = 'right';
    ctx.font = labelFont;
    ctx.fillStyle = labelColor;
    ctx.fillText(label, rightX, y);
    const lw = ctx.measureText(label).width;

    ctx.direction = 'ltr';
    ctx.textAlign = 'right';
    ctx.font = valueFont;
    ctx.fillStyle = valueColor;
    ctx.fillText(value, rightX - lw - gap, y);
    const vw = ctx.measureText(value).width;
    ctx.restore();
    return lw + gap + vw;
  }

  function getCityPalette(placement, viewMode, isSelected, swapInfo) {
    const { member, score } = placement;
    if (isSelected) {
      return { fill: '#22150D', border: '#FF6B1A', text: '#EAECEF', badge: '#FF6B1A', lineWidth: 2.5 };
    }
    if (viewMode === 'rally') {
      if (member.role === 'rally_lead') {
        return { fill: '#1E140E', border: '#FF6B1A', text: '#EAECEF', badge: '#FFB067', lineWidth: 2 };
      }
      return { fill: '#0E1116', border: 'rgba(255,255,255,0.12)', text: '#8A919E', badge: '#8A919E', lineWidth: 1 };
    }
    if (viewMode === 'attendance') {
      if (member.trapAttendancePct < 50 || score.freshness.tier === 'stale') {
        return { fill: '#1A1113', border: '#94A3B8', text: '#B4BAC5', badge: '#F87171', lineWidth: 1.4 };
      }
      if (member.shift === 2) {
        return { fill: '#11161D', border: '#94A3B8', text: '#EAECEF', badge: '#CBD5E1', lineWidth: 1.5 };
      }
      return { fill: '#1A130E', border: '#FF6B1A', text: '#EAECEF', badge: '#FFB067', lineWidth: 1.5 };
    }
    if (viewMode === 'diff') {
      if (swapInfo) {
        return { fill: '#21150D', border: '#FF6B1A', text: '#EAECEF', badge: '#FFB067', lineWidth: 2 };
      }
      return { fill: '#0E1116', border: 'rgba(255,255,255,0.13)', text: '#8A919E', badge: '#8A919E', lineWidth: 1 };
    }
    // Default viewMode === 'mqs' (Strict 90/9/1 Matte Discipline)
    if (member.role === 'rally_lead') {
      return { fill: '#20150E', border: '#FF6B1A', text: '#EAECEF', badge: '#FF6B1A', lineWidth: 2 };
    }
    if (score.mqs >= 80) {
      return { fill: '#151921', border: '#FFB067', text: '#EAECEF', badge: '#FFB067', lineWidth: 1.5 };
    }
    if (score.mqs >= 60) {
      return { fill: '#11141B', border: '#64748B', text: '#EAECEF', badge: '#CBD5E1', lineWidth: 1.2 };
    }
    return { fill: '#0C0E13', border: 'rgba(255,255,255,0.14)', text: '#8A919E', badge: '#8A919E', lineWidth: 1 };
  }

  function drawTrapMapScene(ctx, boxX, boxY, boxW, boxH, layout, diffObj, phase, opts = {}) {
    const { gridSpec, placements, allSeatsByTrap } = layout;
    const viewMode = warState.config.viewMode;
    const selectedId = opts.selectedId ?? ui.selectedMemberId;

    const tile = Math.floor(Math.min(boxW / gridSpec.cols, boxH / gridSpec.rows));
    const mapW = tile * gridSpec.cols;
    const mapH = tile * gridSpec.rows;
    const ox = Math.floor(boxX + (boxW - mapW) / 2);
    const oy = Math.floor(boxY + (boxH - mapH) / 2);

    // Matte Charcoal Map Field
    ctx.fillStyle = '#07090C';
    ctx.fillRect(ox, oy, mapW, mapH);

    // Shade Ring-5 Reserve (40 backup seats) subtly distinct from 100 Default Active seats
    if (Array.isArray(allSeatsByTrap)) {
      allSeatsByTrap.forEach(seats => {
        seats.forEach(s => {
          const sx = ox + s.x * tile;
          const sy = oy + s.y * tile;
          if (s.isReserve) {
            ctx.fillStyle = 'rgba(255,255,255,0.015)';
            ctx.fillRect(sx + 1, sy + 1, tile - 2, tile - 2);
          } else if (s.isOrthogonal) {
            ctx.fillStyle = 'rgba(255,107,26,0.055)';
            ctx.fillRect(sx + 1, sy + 1, tile - 2, tile - 2);
          }
        });
      });
    }

    // Subtle Grid Lines (1x1 City Units — Contiguous Touching Cities)
    ctx.strokeStyle = 'rgba(255,255,255,0.055)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let c = 0; c <= gridSpec.cols; c++) {
      const gx = ox + c * tile + 0.5;
      ctx.moveTo(gx, oy);
      ctx.lineTo(gx, oy + mapH);
    }
    for (let r = 0; r <= gridSpec.rows; r++) {
      const gy = oy + r * tile + 0.5;
      ctx.moveTo(ox, gy);
      ctx.lineTo(ox + mapW, gy);
    }
    ctx.stroke();

    // Exact Concentric Square Ring Boundaries (R1=12, R2=20, R3=28, R4=36, R5=44)
    gridSpec.traps.forEach(tr => {
      const tcx = ox + tr.cx * tile;
      const tcy = oy + tr.cy * tile;
      [1, 2, 3, 4, 5].forEach(r => {
        const bx = ox + (tr.x - r) * tile;
        const by = oy + (tr.y - r) * tile;
        const bw = (2 + 2 * r) * tile;
        ctx.save();
        ctx.strokeStyle = r === 1
          ? 'rgba(255,107,26,0.34)'
          : r === 5
            ? 'rgba(148,163,184,0.16)'
            : 'rgba(148,163,184,0.11)';
        ctx.lineWidth = r === 1 ? 1.2 : 1;
        ctx.setLineDash(r === 1 ? [] : [3, 3]);
        ctx.strokeRect(bx + 0.5, by + 0.5, bw - 1, bw - 1);
        ctx.setLineDash([]);
        if (tile >= 24) {
          ctx.fillStyle = r === 1 ? 'rgba(255,176,103,0.82)' : 'rgba(138,145,158,0.65)';
          ctx.font = `700 ${Math.max(8, Math.floor(tile * 0.22))}px "JetBrains Mono", monospace`;
          ctx.textAlign = 'left';
          ctx.textBaseline = 'top';
          ctx.fillText(`R${r}`, bx + 3, by + 2);
        }
        ctx.restore();
      });

      // Calm Amber Radar Sweep (Matte 1% Amber, Zero Glow)
      const sweepRadius = 6 * tile;
      const sweepAngle = (phase * 0.55) % (Math.PI * 2);
      ctx.save();
      ctx.beginPath();
      ctx.rect(ox, oy, mapW, mapH);
      ctx.clip();
      ctx.beginPath();
      ctx.moveTo(tcx, tcy);
      ctx.arc(tcx, tcy, sweepRadius, sweepAngle - 0.38, sweepAngle);
      ctx.closePath();
      ctx.fillStyle = 'rgba(255, 107, 26, 0.042)';
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(tcx, tcy);
      ctx.lineTo(tcx + Math.cos(sweepAngle) * sweepRadius, tcy + Math.sin(sweepAngle) * sweepRadius);
      ctx.strokeStyle = 'rgba(255, 176, 103, 0.24)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.restore();
    });

    // Inner Gap Warning Highlights (from Gap & Displacement Detector)
    if (layout.diagnostics && layout.diagnostics.innerGaps && layout.diagnostics.innerGaps.length > 0) {
      layout.diagnostics.innerGaps.forEach(g => {
        const px = ox + g.x * tile;
        const py = oy + g.y * tile;
        ctx.save();
        ctx.fillStyle = 'rgba(248, 113, 113, 0.14)';
        ctx.fillRect(px + 2, py + 2, tile - 4, tile - 4);
        ctx.strokeStyle = '#F87171';
        ctx.lineWidth = 1.2;
        ctx.setLineDash([3, 2]);
        ctx.strokeRect(px + 2, py + 2, tile - 4, tile - 4);
        ctx.restore();
      });
    }

    // Permanent Obstacles (Mountain / Banner / HQ — Pure Matte Geometric Symbols)
    for (const key of Object.keys(warState.obstacles)) {
      const kind = warState.obstacles[key];
      const [kx, ky] = key.split(',').map(Number);
      if (kx < 0 || ky < 0 || kx >= gridSpec.cols || ky >= gridSpec.rows) continue;
      const px = ox + kx * tile;
      const py = oy + ky * tile;

      ctx.fillStyle = '#181C23';
      ctx.fillRect(px + 1, py + 1, tile - 2, tile - 2);
      ctx.strokeStyle = '#64748B';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(px + 1.5, py + 1.5, tile - 3, tile - 3);

      ctx.strokeStyle = '#CBD5E1';
      ctx.fillStyle = '#CBD5E1';
      if (kind === 'mountain') {
        ctx.beginPath();
        ctx.moveTo(px + tile * 0.18, py + tile * 0.8);
        ctx.lineTo(px + tile * 0.5, py + tile * 0.22);
        ctx.lineTo(px + tile * 0.82, py + tile * 0.8);
        ctx.closePath();
        ctx.stroke();
      } else if (kind === 'banner') {
        ctx.beginPath();
        ctx.moveTo(px + tile * 0.3, py + tile * 0.2);
        ctx.lineTo(px + tile * 0.3, py + tile * 0.82);
        ctx.moveTo(px + tile * 0.3, py + tile * 0.22);
        ctx.lineTo(px + tile * 0.78, py + tile * 0.36);
        ctx.lineTo(px + tile * 0.3, py + tile * 0.52);
        ctx.stroke();
      } else {
        ctx.strokeRect(px + tile * 0.24, py + tile * 0.24, tile * 0.52, tile * 0.52);
        ctx.fillRect(px + tile * 0.42, py + tile * 0.42, tile * 0.16, tile * 0.16);
      }
    }

    // Matte Flow Lines for Ring-1 Leads & Selected Member (Keeps 100-seat map razor clean)
    placements.forEach(p => {
      const isSel = selectedId && p.memberId === selectedId;
      const isLead = p.ring === 1 && (p.member.role === 'rally_lead' || p.isOrthogonal);
      if (!isSel && !isLead) return;
      const tr = gridSpec.traps[p.trapIndex] || gridSpec.traps[0];
      const sx = ox + p.cx * tile;
      const sy = oy + p.cy * tile;
      const tx = ox + tr.cx * tile;
      const ty = oy + tr.cy * tile;
      const speed = 28 / Math.max(1.5, p.dist);

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(tx, ty);
      ctx.strokeStyle = isSel ? 'rgba(255,107,26,0.78)' : 'rgba(255,107,26,0.34)';
      ctx.lineWidth = isSel ? 1.8 : 1.1;
      ctx.setLineDash([4, 4]);
      ctx.lineDashOffset = -(phase * speed);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    });

    // 2x2 Trap Core Anchor(s)
    gridSpec.traps.forEach(tr => {
      const px = ox + tr.x * tile;
      const py = oy + tr.y * tile;
      const pw = tr.size * tile;
      const ph = tr.size * tile;

      ctx.fillStyle = '#1D120B';
      ctx.fillRect(px + 1, py + 1, pw - 2, ph - 2);
      ctx.strokeStyle = '#FF6B1A';
      ctx.lineWidth = 2;
      ctx.strokeRect(px + 1.5, py + 1.5, pw - 3, ph - 3);

      const mcx = px + pw / 2;
      const mcy = py + ph / 2;
      const dRad = Math.min(pw, ph) * 0.30;
      ctx.strokeStyle = '#FFB067';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(mcx, mcy - dRad);
      ctx.lineTo(mcx + dRad, mcy);
      ctx.lineTo(mcx, mcy + dRad);
      ctx.lineTo(mcx - dRad, mcy);
      ctx.closePath();
      ctx.stroke();

      ctx.save();
      ctx.direction = 'ltr';
      ctx.fillStyle = '#EAECEF';
      ctx.font = `800 ${Math.max(10, Math.floor(tile * 0.34))}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(gridSpec.trapCount === 2 ? (getLang() === 'en' ? `T${tr.index + 1}` : `ف${tr.index + 1}`) : (getLang() === 'en' ? 'TRAP' : 'الفخ'), mcx, mcy - tile * 0.14);
      ctx.fillStyle = '#FFB067';
      ctx.font = `700 ${Math.max(8, Math.floor(tile * 0.22))}px "JetBrains Mono", monospace`;
      ctx.fillText('2×2', mcx, mcy + tile * 0.2);
      ctx.restore();
    });

    // City Blocks (1x1 City Units — Contiguous 100-Member Packing)
    const drag = ui.dragState;
    placements.forEach(p => {
      const px = ox + p.x * tile;
      const py = oy + p.y * tile;
      const cw = tile;
      const ch = tile;
      const isSel = selectedId && p.memberId === selectedId;
      const isSwapSrc = ui.swapSourceId && p.memberId === ui.swapSourceId;
      const isDragSrc = drag && drag.kind === 'member' && drag.moved && drag.id === p.memberId;
      const swapInfo = diffObj && diffObj.swapByMemberId ? diffObj.swapByMemberId[p.memberId] : null;
      const pal = getCityPalette(p, viewMode, isSel || isSwapSrc, swapInfo);

      ctx.save();
      if (isDragSrc) ctx.globalAlpha = 0.45;
      ctx.fillStyle = pal.fill;
      ctx.fillRect(px + 1, py + 1, cw - 2, ch - 2);
      ctx.strokeStyle = isSwapSrc ? '#34D399' : pal.border;
      ctx.lineWidth = isSwapSrc ? 2.2 : pal.lineWidth;
      ctx.strokeRect(px + 1, py + 1, cw - 2, ch - 2);

      // Ring-1 Orthogonal micro-notch (1.58 priority seat)
      if (p.isOrthogonal) {
        ctx.fillStyle = '#FF6B1A';
        ctx.fillRect(px + 2, py + 2, Math.max(4, tile * 0.16), 2.5);
      }

      // Pin / Manual Swap corner notch
      if (p.pinnedActive) {
        ctx.fillStyle = p.manualActive ? '#34D399' : '#FF6B1A';
        ctx.beginPath();
        ctx.moveTo(px + cw - 1, py + 1);
        ctx.lineTo(px + cw - 8, py + 1);
        ctx.lineTo(px + cw - 1, py + 8);
        ctx.closePath();
        ctx.fill();
      }

      const showRealMetric = Boolean(p.member.hasRealMetrics);
      const metricStr = !showRealMetric
        ? `#${p.orderIndex + 1}`
        : (viewMode === 'rally'
            ? `${Math.round(p.member.powerM)}M`
            : viewMode === 'attendance'
              ? `${p.member.trapAttendancePct}%`
              : `${p.score.mqs}`);

      const numSize = Math.max(8, Math.floor(tile * 0.30));
      const nameSize = Math.max(7, Math.floor(tile * 0.22));

      ctx.direction = 'ltr';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = pal.badge;
      ctx.font = `700 ${numSize}px "JetBrains Mono", monospace`;
      ctx.fillText(metricStr, px + cw / 2, py + ch * 0.40);

      if (tile >= 26) {
        const shortName = getMemberDisplayName(p.member, p.orderIndex + 1);
        const isRtlName = hasArabicText(shortName) || (getLang() === 'ar' && !/^[A-Za-z0-9]/.test(shortName));
        ctx.direction = isRtlName ? 'rtl' : 'ltr';
        ctx.textAlign = 'center';
        ctx.fillStyle = pal.text;
        ctx.font = `600 ${nameSize}px "IBM Plex Sans Arabic", "Cairo", sans-serif`;
        ctx.fillText(truncateText(ctx, shortName, cw - 4), px + cw / 2, py + ch * 0.74);
      }

      if (isSel) {
        const b = Math.max(5, Math.floor(tile * 0.28));
        ctx.strokeStyle = '#FF6B1A';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(px - 2, py - 2 + b); ctx.lineTo(px - 2, py - 2); ctx.lineTo(px - 2 + b, py - 2);
        ctx.moveTo(px + cw + 2 - b, py - 2); ctx.lineTo(px + cw + 2, py - 2); ctx.lineTo(px + cw + 2, py - 2 + b);
        ctx.moveTo(px - 2, py + ch + 2 - b); ctx.lineTo(px - 2, py + ch + 2); ctx.lineTo(px - 2 + b, py + ch + 2);
        ctx.moveTo(px + cw + 2 - b, py + ch + 2); ctx.lineTo(px + cw + 2, py + ch + 2); ctx.lineTo(px + cw + 2, py + ch + 2 - b);
        ctx.stroke();
      }
      ctx.restore();
    });

    // Active Drag Target Preview (Drag & Drop Seat Swap / Pin / Purple Flag)
    if (drag && drag.moved && Number.isFinite(drag.curGx) && Number.isFinite(drag.curGy)) {
      const tx = ox + drag.curGx * tile;
      const ty = oy + drag.curGy * tile;
      ctx.save();
      ctx.strokeStyle = drag.kind === 'purple_flag' ? '#A855F7' : '#FF6B1A';
      ctx.lineWidth = 2.2;
      ctx.setLineDash([4, 2]);
      ctx.strokeRect(tx + 1, ty + 1, tile - 2, tile - 2);
      ctx.restore();
    }

    // Leader Tool 1: Purple Alliance Rally / Teleport Flag (Corner Icon + Bottom-Seam Tag, Zero Score Overlap)
    const pf = warState.purpleFlag;
    if (pf && pf.enabled) {
      const pfx = ox + ((drag && drag.kind === 'purple_flag' && drag.moved) ? drag.curGx : pf.x) * tile;
      const pfy = oy + ((drag && drag.kind === 'purple_flag' && drag.moved) ? drag.curGy : pf.y) * tile;
      const cx = pfx + tile * 0.5;
      ctx.save();
      // Matte Purple Beacon Frame (zero glow)
      ctx.strokeStyle = '#A855F7';
      ctx.lineWidth = 2;
      ctx.strokeRect(pfx + 1.5, pfy + 1.5, tile - 3, tile - 3);
      // Compact Corner Flag Glyph (strictly top-left so center score stays unobstructed)
      const poleX = pfx + 4.5;
      const topY = pfy + 3.5;
      const flagH = Math.max(7, Math.min(10, tile * 0.24));
      const flagW = Math.max(5.5, Math.min(8, tile * 0.19));
      ctx.strokeStyle = '#F3E8FF';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(poleX, topY);
      ctx.lineTo(poleX, topY + flagH);
      ctx.stroke();
      ctx.fillStyle = '#9333EA';
      ctx.beginPath();
      ctx.moveTo(poleX, topY);
      ctx.lineTo(poleX + flagW, topY + flagH * 0.28);
      ctx.lineTo(poleX, topY + flagH * 0.56);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#E9D5FF';
      ctx.lineWidth = 0.8;
      ctx.stroke();
      // Compact badge tag tucked cleanly on bottom seam (clear of score numbers)
      if (tile >= 24) {
        const tag = pf.label || (getLang() === 'en' ? 'TP' : 'تجمع');
        const tagFont = Math.max(7, Math.min(9.5, Math.floor(tile * 0.19)));
        ctx.font = `700 ${tagFont}px "IBM Plex Sans Arabic", "Cairo", sans-serif`;
        const lbl = truncateText(ctx, tag, Math.max(36, tile * 1.45));
        const tw = Math.min(tile * 1.55, ctx.measureText(lbl).width + 8);
        const bh = 11;
        const bx = Math.max(ox + 2, Math.min(ox + mapW - tw - 2, cx - tw / 2));
        const by = Math.min(oy + mapH - bh - 1, pfy + tile - 5);
        ctx.fillStyle = '#4C1D95';
        ctx.fillRect(bx, by, tw, bh);
        ctx.strokeStyle = '#A855F7';
        ctx.lineWidth = 1;
        ctx.strokeRect(bx, by, tw, bh);
        ctx.direction = hasArabicText(lbl) ? 'rtl' : 'ltr';
        ctx.fillStyle = '#F3E8FF';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(lbl, bx + tw / 2, by + bh / 2 + 0.5);
      }
      ctx.restore();
    }

    // Leader Tool 2: Draggable Leader Marker Pins (Top-Seam Pill + Corner Tick, Zero Score Overlap)
    if (Array.isArray(warState.markers) && warState.markers.length > 0) {
      warState.markers.forEach(mk => {
        const mx = ((drag && drag.kind === 'marker' && drag.id === mk.id && drag.moved) ? drag.curGx : mk.x);
        const my = ((drag && drag.kind === 'marker' && drag.id === mk.id && drag.moved) ? drag.curGy : mk.y);
        const px = ox + mx * tile;
        const py = oy + my * tile;
        ctx.save();
        // Compact Amber Corner Marker at top-right rim (keeps centered score clear)
        const cornerX = px + tile - 5;
        const cornerY = py + 3;
        ctx.fillStyle = '#FFB067';
        ctx.beginPath();
        ctx.moveTo(cornerX, cornerY + 5);
        ctx.lineTo(cornerX - 3.5, cornerY);
        ctx.lineTo(cornerX + 3.5, cornerY);
        ctx.closePath();
        ctx.fill();

        // Short Label Pill tucked on top seam (inter-row clearance band)
        const pinFont = Math.max(7, Math.min(9.5, Math.floor(tile * 0.19)));
        ctx.font = `700 ${pinFont}px "IBM Plex Sans Arabic", "Cairo", sans-serif`;
        const lbl = truncateText(ctx, mk.label, Math.max(40, tile * 1.45));
        const tw = ctx.measureText(lbl).width + 8;
        const bh = 11;
        const bx = Math.max(ox + 2, Math.min(ox + mapW - tw - 2, px + tile * 0.5 - tw / 2));
        const by = Math.max(oy + 1, py - 5);
        ctx.fillStyle = '#18130D';
        ctx.fillRect(bx, by, tw, bh);
        ctx.strokeStyle = '#FF6B1A';
        ctx.lineWidth = 1;
        ctx.strokeRect(bx, by, tw, bh);
        ctx.direction = hasArabicText(lbl) ? 'rtl' : 'ltr';
        ctx.fillStyle = '#FFB067';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(lbl, bx + tw / 2, by + bh / 2 + 0.5);
        ctx.restore();
      });
    }

    // In Min-Teleport Diff mode, draw crisp matte swap connector lines between Swap Pairs
    if (viewMode === 'diff' && diffObj && diffObj.swaps.length > 0) {
      diffObj.swaps.forEach(sw => {
        const ax = ox + sw.aFrom.cx * tile;
        const ay = oy + sw.aFrom.cy * tile;
        const bx = ox + sw.bFrom.cx * tile;
        const by = oy + sw.bFrom.cy * tile;

        ctx.save();
        ctx.strokeStyle = '#FF6B1A';
        ctx.lineWidth = 1.8;
        ctx.setLineDash([6, 4]);
        ctx.lineDashOffset = -(phase * 22);
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(bx, by);
        ctx.stroke();
        ctx.setLineDash([]);

        const mx = (ax + bx) / 2;
        const my = (ay + by) / 2;
        ctx.fillStyle = '#FF6B1A';
        ctx.fillRect(mx - 9, my - 8, 18, 16);
        ctx.fillStyle = '#050608';
        ctx.font = '700 10px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`S${sw.index}`, mx, my);
        ctx.restore();
      });
    }

    // Outer crisp map border
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(ox + 0.5, oy + 0.5, mapW - 1, mapH - 1);

    return { ox, oy, tile, mapW, mapH };
  }

  let lastCanvasGeom = null;

  function renderLiveCanvasFrame(ts) {
    const canvas = document.getElementById('war-hive-canvas');
    if (!canvas || !ui.active || ui.step !== 2) {
      ui.rafId = null;
      return;
    }

    const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (ts && ui.lastFrameTs) {
      const dt = Math.min(0.05, (ts - ui.lastFrameTs) / 1000);
      if (!reducedMotion) ui.animPhase += dt;
    }
    ui.lastFrameTs = ts || performance.now();

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const cssW = Math.max(300, Math.floor(canvas.clientWidth || 760));
    const aspect = warState.config.trapCount === 2 ? (12 / 25) : 0.96;
    const cssH = Math.max(320, Math.min(640, Math.round(cssW * aspect)));
    if (canvas.width !== Math.round(cssW * dpr) || canvas.height !== Math.round(cssH * dpr)) {
      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssH * dpr);
      canvas.style.height = `${cssH}px`;
    }

    const ctx = canvas.getContext('2d');
    if (ctx && ui.cachedLayout) {
      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.fillStyle = '#050608';
      ctx.fillRect(0, 0, cssW, cssH);
      lastCanvasGeom = drawTrapMapScene(ctx, 8, 8, cssW - 16, cssH - 16, ui.cachedLayout, ui.cachedDiff, ui.animPhase);
      ctx.restore();
    }

    if (!reducedMotion) {
      ui.rafId = window.requestAnimationFrame(renderLiveCanvasFrame);
    } else {
      ui.rafId = null;
    }
  }

  function startAnimLoop() {
    stopAnimLoop();
    if (!ui.active || ui.step !== 2) return;
    ui.lastFrameTs = performance.now();
    ui.rafId = window.requestAnimationFrame(renderLiveCanvasFrame);
  }

  function stopAnimLoop() {
    if (ui.rafId !== null) {
      window.cancelAnimationFrame(ui.rafId);
      ui.rafId = null;
    }
  }

  function getCanvasGridCoords(event) {
    const canvas = document.getElementById('war-hive-canvas');
    if (!canvas || !lastCanvasGeom || !ui.cachedLayout) return null;
    const rect = canvas.getBoundingClientRect();
    const cx = event.clientX - rect.left;
    const cy = event.clientY - rect.top;
    const { ox, oy, tile } = lastCanvasGeom;
    const gx = Math.floor((cx - ox) / tile);
    const gy = Math.floor((cy - oy) / tile);
    const { gridSpec } = ui.cachedLayout;
    if (gx < 0 || gy < 0 || gx >= gridSpec.cols || gy >= gridSpec.rows) return null;
    return { gx, gy, cx, cy };
  }

  function getActiveMarkerLabel() {
    if (ui.markerPreset === 'custom' && ui.markerCustomLabel.trim()) {
      return ui.markerCustomLabel.trim().slice(0, 18);
    }
    if (ui.markerPreset === 'lead') return t('war.pinPresetLead');
    if (ui.markerPreset === 'alert') return t('war.pinPresetAlert');
    return t('war.pinPresetTp');
  }

  function handleCanvasPointerDown(event) {
    const pos = getCanvasGridCoords(event);
    if (!pos || !ui.cachedLayout) return;
    const { gx, gy, cx, cy } = pos;
    const { placements } = ui.cachedLayout;

    // 1. Direct drag of Purple Flag
    const pf = warState.purpleFlag;
    if (pf && pf.enabled && pf.x === gx && pf.y === gy && (ui.obstacleBrush === 'none' || ui.obstacleBrush === 'purple_flag')) {
      ui.dragState = { kind: 'purple_flag', id: 'purple_flag', startX: cx, startY: cy, curGx: gx, curGy: gy, moved: false };
      return;
    }

    // 2. Direct drag of existing Marker Pin
    const hitPin = (warState.markers || []).find(mk => mk.x === gx && mk.y === gy);
    if (hitPin && (ui.obstacleBrush === 'none' || ui.obstacleBrush === 'marker_pin')) {
      ui.dragState = { kind: 'marker', id: hitPin.id, startX: cx, startY: cy, curGx: gx, curGy: gy, moved: false };
      return;
    }

    // 3. Direct Drag & Drop of any Member city (Inspect / Swap mode)
    if (ui.obstacleBrush === 'none') {
      const hitMem = placements.find(p => p.x === gx && p.y === gy);
      if (hitMem) {
        ui.dragState = { kind: 'member', id: hitMem.memberId, startX: cx, startY: cy, curGx: gx, curGy: gy, moved: false };
      }
    }
  }

  function handleCanvasPointerMove(event) {
    if (!ui.dragState) return;
    const pos = getCanvasGridCoords(event);
    if (!pos) return;
    const distPx = Math.hypot(pos.cx - ui.dragState.startX, pos.cy - ui.dragState.startY);
    if (distPx >= 6) {
      ui.dragState.moved = true;
    }
    ui.dragState.curGx = pos.gx;
    ui.dragState.curGy = pos.gy;
    if (ui.rafId === null) renderLiveCanvasFrame(performance.now());
  }

  function handleCanvasPointerUp(event) {
    const drag = ui.dragState;
    ui.dragState = null;
    if (!drag || !drag.moved) return;
    ui.suppressNextClick = true;

    const pos = getCanvasGridCoords(event) || { gx: drag.curGx, gy: drag.curGy };
    const { gx, gy } = pos;

    if (drag.kind === 'purple_flag') {
      setPurpleFlagInState(warState, gx, gy, true);
      persistState();
      recomputeAndRender();
      if (typeof window.showToast === 'function') window.showToast(t('war.purpleFlagMovedToast', { x: gx, y: gy }), 'success');
      return;
    }

    if (drag.kind === 'marker') {
      moveMarkerPinInState(warState, drag.id, gx, gy);
      persistState();
      recomputeAndRender();
      return;
    }

    if (drag.kind === 'member' && ui.cachedLayout) {
      const targetSeat = ui.cachedLayout.seatByCoord[`${gx},${gy}`];
      if (targetSeat && !targetSeat.blocked) {
        const ok = moveMemberToSeatInState(warState, drag.id, targetSeat.seatId, ui.cachedLayout);
        if (ok) {
          persistState();
          recomputeAndRender();
          if (typeof window.showToast === 'function') window.showToast(t('war.dragSwappedToast'), 'success');
        }
      }
    }
  }

  function handleCanvasClick(event) {
    if (ui.suppressNextClick) {
      ui.suppressNextClick = false;
      return;
    }
    const pos = getCanvasGridCoords(event);
    if (!pos || !ui.cachedLayout) return;
    const { gx, gy } = pos;
    const { gridSpec, placements, seatByCoord } = ui.cachedLayout;

    // Leader Tool: Purple Alliance Rally Flag (non-blocking)
    if (ui.obstacleBrush === 'purple_flag') {
      setPurpleFlagInState(warState, gx, gy, true);
      persistState();
      recomputeAndRender();
      if (typeof window.showToast === 'function') window.showToast(t('war.purpleFlagMovedToast', { x: gx, y: gy }), 'success');
      return;
    }

    // Leader Tool: Marker Pin (toggle / place with short label)
    if (ui.obstacleBrush === 'marker_pin') {
      const existing = (warState.markers || []).find(mk => mk.x === gx && mk.y === gy);
      if (existing) {
        removeMarkerPinInState(warState, existing.id);
      } else {
        addMarkerPinInState(warState, gx, gy, getActiveMarkerLabel());
      }
      persistState();
      recomputeAndRender();
      return;
    }

    // Permanent Obstacle Brush Mode (Mountain / Banner / HQ)
    if (['mountain', 'banner', 'hq'].includes(ui.obstacleBrush)) {
      const hitsTrap = gridSpec.traps.some(tr => gx >= tr.x && gx < tr.x + tr.size && gy >= tr.y && gy < tr.y + tr.size);
      if (hitsTrap) return;
      const key = `${gx},${gy}`;
      if (warState.obstacles[key] === ui.obstacleBrush) {
        delete warState.obstacles[key];
      } else {
        warState.obstacles[key] = ui.obstacleBrush;
      }
      persistState();
      recomputeAndRender();
      return;
    }

    // Click-to-Swap fallback (when user pressed Swap button on a selected member)
    if (ui.swapSourceId) {
      const targetSeat = seatByCoord[`${gx},${gy}`];
      if (targetSeat && !targetSeat.blocked) {
        const src = ui.swapSourceId;
        ui.swapSourceId = null;
        if (moveMemberToSeatInState(warState, src, targetSeat.seatId, ui.cachedLayout)) {
          persistState();
          recomputeAndRender();
          if (typeof window.showToast === 'function') window.showToast(t('war.dragSwappedToast'), 'success');
          return;
        }
      }
      ui.swapSourceId = null;
    }

    // Inspect / Select Member Seat (1x1 exact cell hit)
    const hit = placements.find(p => p.x === gx && p.y === gy);
    if (hit) {
      ui.selectedMemberId = hit.memberId;
      ui.searchQuery = hit.member.name;
      render();
    }
  }

  // Dedicated Share-Ready Export Canvas Renderer (Trap Orders PNG + 7s Loop Video)
  function renderExportFrame(ctx, W, H, layout, diffObj, phase) {
    const isAr = getLang() === 'ar';
    ctx.fillStyle = '#050608';
    ctx.fillRect(0, 0, W, H);

    // Outer frame + 1% amber architectural top rule
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.lineWidth = 2;
    ctx.strokeRect(20, 20, W - 40, H - 40);
    ctx.fillStyle = '#FF6B1A';
    ctx.fillRect(20, 20, W - 40, 5);

    // Header bar
    ctx.fillStyle = '#0B0D10';
    ctx.fillRect(36, 38, W - 72, 76);
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(36, 38, W - 72, 76);

    const alliance = warState.allianceName || (isAr ? 'فخ ليفياثان' : 'LEVIATHAN TRAP');
    const timeNote = String(warState.config.trapTimeNote || '').trim();
    const realMetrics = hasRealRosterData(warState);
    const cadenceStr = isAr
      ? `كل يومين تقويميين / 30د${timeNote ? ` • ${timeNote}` : ''} • ${layout.stats.count} مقعد (ح1: 12 | ح2: 20 | ح3: 28 | ح4: 36 | ح5: 4+40)`
      : `Every 2d / 30m${timeNote ? ` • ${timeNote}` : ''} • ${layout.stats.count} Seats (R1:12 | R2:20 | R3:28 | R4:36 | R5:4+40)`;

    ctx.save();
    ctx.direction = isAr ? 'rtl' : 'ltr';
    ctx.textAlign = isAr ? 'right' : 'left';
    const hx = isAr ? W - 56 : 56;
    ctx.fillStyle = '#EAECEF';
    ctx.font = '800 26px "Cairo", "IBM Plex Sans Arabic", sans-serif';
    ctx.fillText(truncateText(ctx, `${alliance}  —  ${isAr ? 'أوامر فخ ليفياثان' : 'LEVIATHAN TRAP ORDERS'}`, W - 260), hx, 72);

    ctx.fillStyle = '#FFB067';
    ctx.font = '600 14px "IBM Plex Sans Arabic", "JetBrains Mono", sans-serif';
    ctx.fillText(truncateText(ctx, cadenceStr, W - 130), hx, 100);
    ctx.restore();

    // Map Panel (left) + Ring-1 12 Seats & Allowed Joiner Heroes Panel (right)
    const sideW = 390;
    const mapAreaX = 36;
    const mapAreaY = 130;
    const mapAreaW = W - sideW - 90;
    const mapAreaH = H - 200;

    drawTrapMapScene(ctx, mapAreaX, mapAreaY, mapAreaW, mapAreaH, layout, diffObj, phase);

    const sideX = mapAreaX + mapAreaW + 18;
    const sideY = mapAreaY;
    ctx.fillStyle = '#0B0D10';
    ctx.fillRect(sideX, sideY, sideW, mapAreaH);
    ctx.strokeStyle = 'rgba(255,255,255,0.09)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(sideX, sideY, sideW, mapAreaH);

    // Allowed 1st-Slot Joiner Heroes Box
    let ry = sideY + 24;
    ctx.save();
    ctx.fillStyle = '#18110C';
    ctx.fillRect(sideX + 14, sideY + 12, sideW - 28, 72);
    ctx.strokeStyle = 'rgba(255,107,26,0.55)';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(sideX + 14, sideY + 12, sideW - 28, 72);
    ctx.direction = isAr ? 'rtl' : 'ltr';
    ctx.textAlign = isAr ? 'right' : 'left';
    const lx = isAr ? sideX + sideW - 24 : sideX + 24;
    ctx.fillStyle = '#FF6B1A';
    ctx.font = '800 12.5px "Cairo", "IBM Plex Sans Arabic", sans-serif';
    ctx.fillText(isAr ? 'الخانة 1: أبطال زيادة الضرر فقط (أعلى 4 مهارات بالمستوى):' : 'Slot 1: Damage-boost heroes only (top 4 skill levels):', lx, ry + 8);
    ctx.fillStyle = '#EAECEF';
    ctx.font = '700 13px "IBM Plex Sans Arabic", sans-serif';
    ctx.fillText(truncateText(ctx, getJoinerHeroesDisplay(warState), sideW - 50), lx, ry + 34);
    ctx.restore();

    // Ring-1 12 Seats (8 Orthogonal 1.58 + 4 Corners 2.12)
    ry = sideY + 106;
    ctx.save();
    ctx.direction = isAr ? 'rtl' : 'ltr';
    ctx.textAlign = isAr ? 'right' : 'left';
    ctx.fillStyle = '#FFB067';
    ctx.font = '800 15px "Cairo", "IBM Plex Sans Arabic", sans-serif';
    ctx.fillText(isAr ? 'المقاعد الـ 12 بالحلقة 1 (8 متعامدة 1.58 + 4 زوايا 2.12)' : 'RING 1 — 12 SEATS (8 ORTHO 1.58 + 4 CORNERS 2.12)', lx, ry);
    ctx.restore();
    ry += 22;

    const ring1List = layout.placements
      .filter(p => p.trapIndex === 0 && p.ring === 1)
      .sort((a, b) => (a.isOrthogonal !== b.isOrthogonal ? (a.isOrthogonal ? -1 : 1) : a.orderIndex - b.orderIndex))
      .slice(0, 12);

    ring1List.forEach((p, idx) => {
      if (ry > sideY + mapAreaH - 64) return;
      ctx.fillStyle = p.isOrthogonal ? '#1A130D' : '#12151A';
      ctx.fillRect(sideX + 14, ry - 12, sideW - 28, 30);
      ctx.strokeStyle = p.isOrthogonal ? 'rgba(255,107,26,0.55)' : 'rgba(255,255,255,0.08)';
      ctx.lineWidth = 1;
      ctx.strokeRect(sideX + 14, ry - 12, sideW - 28, 30);

      const rawName = getMemberDisplayName(p.member, idx + 1);
      const nameIsRtl = hasArabicText(rawName) || (isAr && !/^[A-Za-z0-9]/.test(rawName));

      ctx.save();
      if (isAr) {
        // Right: Rank + Distance (LTR numeric)
        ctx.direction = 'ltr';
        ctx.textAlign = 'right';
        ctx.fillStyle = p.isOrthogonal ? '#FF6B1A' : '#94A3B8';
        ctx.font = '700 11px "JetBrains Mono", monospace';
        ctx.fillText(`${String(idx + 1).padStart(2, '0')} ${p.isOrthogonal ? '1.58' : '2.12'}`, sideX + sideW - 22, ry + 5);

        // Middle: Member Name (natural RTL for Arabic, LTR for Latin)
        ctx.direction = nameIsRtl ? 'rtl' : 'ltr';
        ctx.textAlign = 'right';
        ctx.fillStyle = '#EAECEF';
        ctx.font = '700 12.5px "IBM Plex Sans Arabic", "Cairo", sans-serif';
        ctx.fillText(truncateText(ctx, rawName, realMetrics ? 142 : 200), sideX + sideW - 88, ry + 5);

        // Left: Coordinates (LTR) + Optional Real Score ONLY when leader entered real metrics
        ctx.direction = 'ltr';
        ctx.textAlign = 'left';
        ctx.fillStyle = '#94A3B8';
        ctx.font = '700 11px "JetBrains Mono", monospace';
        ctx.fillText(`(${p.x},${p.y})`, sideX + 22, ry + 5);

        if (realMetrics && p.member.hasRealMetrics) {
          drawRtlLabelValue(ctx, sideX + 152, ry + 5, 'تقييم', String(p.score.mqs), {
            gap: 4,
            labelFont: '700 11px "IBM Plex Sans Arabic", sans-serif',
            valueFont: '700 11.5px "JetBrains Mono", monospace',
            labelColor: p.isOrthogonal ? '#FFB067' : '#94A3B8',
            valueColor: p.isOrthogonal ? '#FFB067' : '#CBD5E1'
          });
        }
      } else {
        ctx.direction = 'ltr';
        ctx.textAlign = 'left';
        ctx.fillStyle = p.isOrthogonal ? '#FF6B1A' : '#94A3B8';
        ctx.font = '700 11px "JetBrains Mono", monospace';
        ctx.fillText(`${String(idx + 1).padStart(2, '0')} ${p.isOrthogonal ? '1.58' : '2.12'}`, sideX + 22, ry + 5);

        ctx.direction = nameIsRtl ? 'rtl' : 'ltr';
        ctx.textAlign = 'left';
        ctx.fillStyle = '#EAECEF';
        ctx.font = '700 12.5px "IBM Plex Sans Arabic", "Cairo", sans-serif';
        const labelName = truncateText(ctx, rawName, realMetrics ? 150 : 205);
        ctx.fillText(labelName, sideX + 86, ry + 5);

        ctx.direction = 'ltr';
        ctx.textAlign = 'right';
        ctx.fillStyle = p.isOrthogonal ? '#FFB067' : '#94A3B8';
        ctx.font = '700 11.5px "JetBrains Mono", monospace';
        ctx.fillText(realMetrics && p.member.hasRealMetrics ? `(${p.x},${p.y}) MQS ${p.score.mqs}` : `(${p.x},${p.y})`, sideX + sideW - 22, ry + 5);
      }
      ctx.restore();
      ry += 35;
    });

    // Purple Flag & Ring Legend at bottom of side panel
    const legY = sideY + mapAreaH - 36;
    ctx.save();
    if (isAr) {
      ctx.fillStyle = '#A855F7';
      ctx.fillRect(sideX + sideW - 24, legY, 10, 10);
      if (warState.purpleFlag && warState.purpleFlag.enabled) {
        drawRtlLabelValue(ctx, sideX + sideW - 30, legY + 9, 'علم', `(${warState.purpleFlag.x},${warState.purpleFlag.y})`, {
          gap: 4,
          labelFont: '700 11.5px "IBM Plex Sans Arabic", sans-serif',
          valueFont: '700 11.5px "JetBrains Mono", monospace',
          labelColor: '#E9D5FF',
          valueColor: '#E9D5FF'
        });
      } else {
        ctx.direction = 'rtl';
        ctx.textAlign = 'right';
        ctx.fillStyle = '#E9D5FF';
        ctx.font = '700 11.5px "IBM Plex Sans Arabic", sans-serif';
        ctx.fillText('علم: مطفأ', sideX + sideW - 30, legY + 9);
      }

      let curX = sideX + 196;
      const wGaps = drawRtlLabelValue(ctx, curX, legY + 9, 'فجوات', String(layout.diagnostics.innerGapCount), {
        gap: 4,
        labelFont: '700 11.5px "IBM Plex Sans Arabic", sans-serif',
        valueFont: '700 11.5px "JetBrains Mono", monospace',
        labelColor: '#94A3B8',
        valueColor: '#CBD5E1'
      });
      curX -= (wGaps + 10);
      ctx.direction = 'ltr';
      ctx.textAlign = 'right';
      ctx.fillStyle = '#64748B';
      ctx.font = '700 11.5px "JetBrains Mono", monospace';
      ctx.fillText('•', curX, legY + 9);
      curX -= 12;
      drawRtlLabelValue(ctx, curX, legY + 9, 'عوائق', String(layout.diagnostics.blockedDefaultCount), {
        gap: 4,
        labelFont: '700 11.5px "IBM Plex Sans Arabic", sans-serif',
        valueFont: '700 11.5px "JetBrains Mono", monospace',
        labelColor: '#94A3B8',
        valueColor: '#CBD5E1'
      });
    } else {
      ctx.direction = 'ltr';
      ctx.textAlign = 'left';
      ctx.fillStyle = '#A855F7';
      ctx.fillRect(sideX + 14, legY, 10, 10);
      ctx.fillStyle = '#E9D5FF';
      ctx.font = '700 11.5px "JetBrains Mono", monospace';
      const pfTxt = warState.purpleFlag && warState.purpleFlag.enabled
        ? `FLAG (${warState.purpleFlag.x},${warState.purpleFlag.y})`
        : 'FLAG OFF';
      ctx.fillText(pfTxt, sideX + 30, legY + 9);

      ctx.textAlign = 'right';
      ctx.fillStyle = '#94A3B8';
      ctx.fillText(`GAPS ${layout.diagnostics.innerGapCount} • OBS ${layout.diagnostics.blockedDefaultCount}`, sideX + sideW - 14, legY + 9);
    }
    ctx.restore();

    // Subtle Footer Signature Watermark
    ctx.save();
    ctx.direction = 'ltr';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#8A919E';
    ctx.font = '700 15px "JetBrains Mono", monospace';
    ctx.fillText('TACTIKOPS  •  tactikops.pages.dev', 36, H - 36);

    if (isAr) {
      let fx = W - 36;
      const w1 = drawRtlLabelValue(ctx, fx, H - 36, 'المقاعد', `${layout.stats.count}/100`, {
        gap: 5,
        labelFont: '700 13px "IBM Plex Sans Arabic", sans-serif',
        valueFont: '700 13px "JetBrains Mono", monospace',
        labelColor: 'rgba(255,176,103,0.88)',
        valueColor: '#FFB067'
      });
      if (realMetrics) {
        fx -= (w1 + 12);
        ctx.direction = 'ltr';
        ctx.textAlign = 'right';
        ctx.fillStyle = 'rgba(255,176,103,0.55)';
        ctx.font = '700 13px "JetBrains Mono", monospace';
        ctx.fillText('•', fx, H - 36);
        fx -= 14;

        const w2 = drawRtlLabelValue(ctx, fx, H - 36, 'متوسط التقييم', `${layout.stats.avgMqs}/100`, {
          gap: 5,
          labelFont: '700 13px "IBM Plex Sans Arabic", sans-serif',
          valueFont: '700 13px "JetBrains Mono", monospace',
          labelColor: 'rgba(255,176,103,0.88)',
          valueColor: '#FFB067'
        });
        fx -= (w2 + 12);
        ctx.direction = 'ltr';
        ctx.textAlign = 'right';
        ctx.fillStyle = 'rgba(255,176,103,0.55)';
        ctx.font = '700 13px "JetBrains Mono", monospace';
        ctx.fillText('•', fx, H - 36);
        fx -= 14;

        drawRtlLabelValue(ctx, fx, H - 36, 'حضور القادة', `${layout.stats.ring1Att}%`, {
          gap: 5,
          labelFont: '700 13px "IBM Plex Sans Arabic", sans-serif',
          valueFont: '700 13px "JetBrains Mono", monospace',
          labelColor: 'rgba(255,176,103,0.88)',
          valueColor: '#FFB067'
        });
      }
    } else {
      ctx.textAlign = 'right';
      ctx.fillStyle = 'rgba(255,176,103,0.78)';
      ctx.font = '600 13px "JetBrains Mono", monospace';
      const footerRight = realMetrics
        ? `SEATS ${layout.stats.count}/100  •  AVG MQS ${layout.stats.avgMqs}/100  •  R1 ATT ${layout.stats.ring1Att}%`
        : `SEATS ${layout.stats.count}/100`;
      ctx.fillText(footerRight, W - 36, H - 36);
    }
    ctx.restore();
  }

  function exportPng() {
    const drawAndExport = () => {
      const layout = ui.cachedLayout || computeLayout(warState);
      const diffObj = ui.cachedDiff || computeMinTeleportDiff(warState, layout);
      const expCanvas = document.createElement('canvas');
      expCanvas.width = 1520;
      expCanvas.height = 980;
      const ctx = expCanvas.getContext('2d');
      if (!ctx) return;

      renderExportFrame(ctx, expCanvas.width, expCanvas.height, layout, diffObj, ui.animPhase);
      if (typeof window.exportCanvasPngSafe === 'function') {
        window.exportCanvasPngSafe(expCanvas, 'tactikops-leviathan-trap-orders.png', t('war.pngDownloaded'));
        return;
      }
      if (typeof expCanvas.toBlob === 'function') {
        expCanvas.toBlob(blob => {
          if (!blob) return;
          const objectUrl = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = objectUrl;
          a.download = 'tactikops-leviathan-trap-orders.png';
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          setTimeout(() => { try { URL.revokeObjectURL(objectUrl); } catch {} }, 60000);
          if (typeof window.showToast === 'function') window.showToast(t('war.pngDownloaded'), 'success');
        }, 'image/png');
      }
    };

    if (typeof window.ensureCanvasFontsQuick === 'function') {
      window.ensureCanvasFontsQuick(drawAndExport);
    } else {
      drawAndExport();
    }
  }

  function copyTrapOrdersText() {
    const layout = ui.cachedLayout || computeLayout(warState);
    const text = buildTrapOrdersText(warState, layout);
    if (typeof window.copyTextSafe === 'function') {
      window.copyTextSafe(text, t('war.ordersCopiedToast'));
    } else if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => {
        if (typeof window.showToast === 'function') window.showToast(t('war.ordersCopiedToast'), 'success');
      }).catch(() => {});
    }
    return text;
  }

  async function exportTrapOrdersBundle() {
    copyTrapOrdersText();
    await exportPng();
  }

  function pickVideoMime() {
    if (typeof window.MediaRecorder === 'undefined' || typeof MediaRecorder.isTypeSupported !== 'function') {
      return null;
    }
    const candidates = [
      { mime: 'video/mp4;codecs=avc1.42E01E', ext: 'mp4', isMp4: true },
      { mime: 'video/mp4', ext: 'mp4', isMp4: true },
      { mime: 'video/webm;codecs=vp9', ext: 'webm', isMp4: false },
      { mime: 'video/webm;codecs=vp8', ext: 'webm', isMp4: false },
      { mime: 'video/webm', ext: 'webm', isMp4: false }
    ];
    for (const c of candidates) {
      try {
        if (MediaRecorder.isTypeSupported(c.mime)) return c;
      } catch {}
    }
    return null;
  }

  async function exportLoopVideo() {
    if (ui.recording) return;
    const mimePick = pickVideoMime();
    const testCanvas = document.createElement('canvas');
    if (!mimePick || typeof testCanvas.captureStream !== 'function') {
      ui.videoNotice = t('war.videoUnsupported');
      render();
      if (typeof window.showToast === 'function') window.showToast(t('war.videoUnsupported'), 'info');
      return;
    }

    try {
      if (document.fonts && document.fonts.ready) await document.fonts.ready;
    } catch {}

    const layout = ui.cachedLayout || computeLayout(warState);
    const diffObj = ui.cachedDiff || computeMinTeleportDiff(warState, layout);

    const expCanvas = document.createElement('canvas');
    expCanvas.width = 1280;
    expCanvas.height = 840;
    const ctx = expCanvas.getContext('2d');
    if (!ctx) return;

    const DURATION_MS = 7000;
    const stream = expCanvas.captureStream(30);
    const chunks = [];
    let recorder;
    try {
      recorder = new MediaRecorder(stream, { mimeType: mimePick.mime, videoBitsPerSecond: 3000000 });
    } catch {
      ui.videoNotice = t('war.videoUnsupported');
      render();
      return;
    }

    ui.recording = true;
    ui.recordSecLeft = 7;
    ui.videoNotice = mimePick.isMp4 ? '' : t('war.videoCompatNote');
    render();

    recorder.ondataavailable = ev => {
      if (ev.data && ev.data.size > 0) chunks.push(ev.data);
    };

    const donePromise = new Promise(resolve => {
      recorder.onstop = () => resolve();
    });

    recorder.start(250);
    const startTs = performance.now();

    function pumpFrame(now) {
      const elapsed = now - startTs;
      const phase = (elapsed / 1000) * 1.4;
      renderExportFrame(ctx, expCanvas.width, expCanvas.height, layout, diffObj, phase);
      const secLeft = Math.max(0, Math.ceil((DURATION_MS - elapsed) / 1000));
      if (secLeft !== ui.recordSecLeft) {
        ui.recordSecLeft = secLeft;
        const btn = document.getElementById('war-export-video-btn');
        if (btn) btn.textContent = t('war.recordingVideoBtn', { sec: secLeft });
      }
      if (elapsed < DURATION_MS && recorder.state === 'recording') {
        window.requestAnimationFrame(pumpFrame);
      } else if (recorder.state === 'recording') {
        recorder.stop();
      }
    }
    window.requestAnimationFrame(pumpFrame);

    await donePromise;
    stream.getTracks().forEach(tr => tr.stop());
    ui.recording = false;
    ui.recordSecLeft = 0;

    const blob = new Blob(chunks, { type: mimePick.mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tactikops-trap-hive-loop.${mimePick.ext}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1500);

    render();
    if (typeof window.showToast === 'function') {
      window.showToast(mimePick.isMp4 ? t('war.videoMp4Ready') : t('war.videoWebmReady'), 'success');
    }
  }

  // -------------------------------------------------------------------
  // 9. ACTIONS (DEMO, CRUD, DIFF MODAL, LEDGER, CSV, JSON BACKUP)
  // -------------------------------------------------------------------
  function recomputeAndRender() {
    ui.cachedLayout = computeLayout(warState);
    ui.cachedDiff = computeMinTeleportDiff(warState, ui.cachedLayout);
    render();
  }

  function loadDemoAlliance(count = 100) {
    warState = buildDemoAlliance(new Date(), count);
    persistState();
    ui.selectedMemberId = null;
    ui.swapSourceId = null;
    ui.searchQuery = '';
    recomputeAndRender();
    if (typeof window.showToast === 'function') window.showToast(t('war.demoLoadedToast'), 'success');
  }

  function clearRoster() {
    warState = createDefaultState();
    persistState();
    ui.selectedMemberId = null;
    ui.swapSourceId = null;
    ui.searchQuery = '';
    recomputeAndRender();
    if (typeof window.showToast === 'function') window.showToast(t('war.rosterClearedToast'), 'info');
  }

  function onAllianceNameInput(val) {
    warState.allianceName = String(val || '').slice(0, 36);
    persistState();
  }

  function onTrapTimeNoteInput(val) {
    warState.config.trapTimeNote = String(val || '').slice(0, 48);
    persistState();
  }

  function onJoinerHeroesInput(val) {
    warState.config.allowedJoinerHeroes = String(val || '').slice(0, 140);
    persistState();
  }

  function setSubtab(tab) {
    if (!['map', 'roster', 'weights'].includes(tab)) return;
    ui.subtab = tab;
    render();
  }

  function setTrapCount(n) {
    warState.config.trapCount = Number(n) === 2 ? 2 : 1;
    persistState();
    recomputeAndRender();
  }

  function setTrapSize() {
    warState.config.trapSize = 2;
    persistState();
    recomputeAndRender();
  }

  function setViewMode(mode) {
    if (!['mqs', 'rally', 'attendance', 'diff'].includes(mode)) return;
    warState.config.viewMode = mode;
    persistState();
    recomputeAndRender();
  }

  function setShiftFocus(val) {
    warState.config.shiftFocus = ['all', '1', '2'].includes(String(val)) ? String(val) : 'all';
    persistState();
    recomputeAndRender();
  }

  function setObstacleBrush(brush) {
    if (!['none', 'purple_flag', 'marker_pin', 'mountain', 'banner', 'hq'].includes(brush)) return;
    ui.obstacleBrush = brush;
    ui.swapSourceId = null;
    render();
  }

  function togglePurpleFlagEnabled() {
    if (!warState.purpleFlag) warState.purpleFlag = { enabled: true, x: 5, y: 3, trapIndex: 0, label: '' };
    warState.purpleFlag.enabled = !warState.purpleFlag.enabled;
    persistState();
    recomputeAndRender();
  }

  function setMarkerPreset(preset) {
    if (!['tp', 'lead', 'alert', 'custom'].includes(preset)) return;
    ui.markerPreset = preset;
    ui.obstacleBrush = 'marker_pin';
    render();
  }

  function onMarkerCustomInput(val) {
    ui.markerCustomLabel = String(val || '').slice(0, 18);
    ui.markerPreset = 'custom';
  }

  function clearMarkerPins() {
    warState.markers = [];
    persistState();
    recomputeAndRender();
  }

  function startClickSwap(memberId) {
    ui.swapSourceId = ui.swapSourceId === memberId ? null : memberId;
    ui.obstacleBrush = 'none';
    render();
  }

  function autoFillGaps() {
    warState.manualSeats = {};
    persistState();
    recomputeAndRender();
    if (typeof window.showToast === 'function') window.showToast(t('war.gapsFilledToast'), 'success');
  }

  function clearObstacles() {
    warState.obstacles = {};
    persistState();
    recomputeAndRender();
  }

  function onFindSearchInput(val) {
    ui.searchQuery = String(val || '');
    const q = ui.searchQuery.trim().toLowerCase();
    if (!q) {
      ui.selectedMemberId = null;
    } else {
      const match = warState.members.find(m => m.name.toLowerCase().includes(q));
      ui.selectedMemberId = match ? match.id : null;
    }
    const out = document.getElementById('war-find-output');
    const clearBtn = document.getElementById('war-find-clear-btn');
    if (clearBtn) clearBtn.classList.toggle('hidden', !ui.searchQuery);
    if (out && ui.cachedLayout && ui.cachedDiff) {
      out.innerHTML = renderFindOutputInner(ui.cachedLayout, ui.cachedDiff);
      if (ui.rafId === null && ui.active && ui.step === 2) {
        renderLiveCanvasFrame(performance.now());
      }
      return;
    }
    render();
  }

  function clearFindSearch() {
    ui.searchQuery = '';
    ui.selectedMemberId = null;
    render();
  }

  function selectMemberFromSearch(memberId) {
    const m = warState.members.find(x => x.id === memberId);
    if (!m) return;
    ui.selectedMemberId = m.id;
    ui.searchQuery = m.name;
    render();
  }

  function saveBaselineLayout() {
    const layout = ui.cachedLayout || computeLayout(warState);
    const nextPrev = {};
    layout.placements.forEach(p => {
      nextPrev[p.memberId] = { x: p.x, y: p.y, trapIndex: p.trapIndex };
    });
    warState.previousLayout = nextPrev;
    persistState();
    recomputeAndRender();
    if (typeof window.showToast === 'function') window.showToast(t('war.baselineSavedToast'), 'success');
  }

  function applySwapsToBaseline() {
    const diffObj = ui.cachedDiff;
    if (!diffObj || diffObj.swaps.length === 0) return;
    diffObj.swaps.forEach(sw => {
      const a = warState.previousLayout[sw.aId];
      const b = warState.previousLayout[sw.bId];
      if (a && b) {
        warState.previousLayout[sw.aId] = { ...b };
        warState.previousLayout[sw.bId] = { ...a };
      }
    });
    persistState();
    recomputeAndRender();
    if (typeof window.showToast === 'function') window.showToast(t('war.diffAppliedToast'), 'success');
  }

  function copySwapAnnouncement() {
    const diffObj = ui.cachedDiff;
    if (!diffObj || diffObj.swaps.length === 0) return;
    const text = buildSwapAnnouncementText(warState, diffObj);
    if (typeof window.copyTextSafe === 'function') {
      window.copyTextSafe(text, t('war.diffCopiedToast'));
    } else if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => {
        if (typeof window.showToast === 'function') window.showToast(t('war.diffCopiedToast'), 'success');
      }).catch(() => {});
    }
  }

  function togglePinMember(memberId) {
    const m = warState.members.find(x => x.id === memberId);
    if (!m) return;
    if (m.pinned) {
      m.pinned = false;
      m.pinnedSlot = null;
    } else {
      m.pinned = true;
      const placed = ui.cachedLayout && ui.cachedLayout.placementByMember[m.id];
      m.pinnedSlot = placed ? { x: placed.x, y: placed.y, trapIndex: placed.trapIndex } : null;
    }
    persistState();
    recomputeAndRender();
  }

  function deleteMember(memberId) {
    warState.members = warState.members.filter(m => m.id !== memberId);
    delete warState.previousLayout[memberId];
    if (ui.selectedMemberId === memberId) ui.selectedMemberId = null;
    persistState();
    recomputeAndRender();
    if (typeof window.showToast === 'function') window.showToast(t('war.memberDeletedToast'), 'info');
  }

  function onWeightChange(key, val) {
    if (!Object.prototype.hasOwnProperty.call(DEFAULT_WEIGHTS, key)) return;
    warState.weights[key] = Math.round(clamp(normalizeDigits(val), 0, 100));
    persistState();
    recomputeAndRender();
  }

  function onLedgerDecayChange(val) {
    warState.config.ledgerDecayDays = Math.round(clamp(normalizeDigits(val), 1, 90));
    persistState();
    recomputeAndRender();
  }

  function resetWeights() {
    warState.weights = { ...DEFAULT_WEIGHTS };
    warState.config.ledgerDecayDays = 14;
    persistState();
    recomputeAndRender();
  }

  // Member Add/Edit + Diff-Only Review Modal
  function openMemberModal(memberId = null) {
    ui.editingMemberId = memberId;
    if (memberId) {
      const existing = warState.members.find(m => m.id === memberId);
      if (!existing) return;
      ui.memberDraft = { ...existing };
    } else {
      ui.memberDraft = sanitizeMember({
        name: '',
        role: 'joiner',
        powerM: 110,
        marchCap: 155000,
        troopTier: 'T9',
        buildQuality: 75,
        trapAttendancePct: 85,
        duelEfficiency: 1.4,
        shift: 1,
        lastVerified: getUtcDateStr(),
        pinned: false
      }, warState.config.ledgerDecayDays);
      ui.memberDraft.name = '';
    }
    ui.modal = 'member';
    render();
  }

  function closeWarModal() {
    if (!ui.modal) return;
    ui.modal = null;
    ui.editingMemberId = null;
    ui.memberDraft = null;
    ui.memberDiffRows = [];
    ui.ledgerMemberId = null;
    render();
  }

  function readMemberFormDraft() {
    const get = id => document.getElementById(id)?.value ?? '';
    const existing = ui.editingMemberId ? warState.members.find(m => m.id === ui.editingMemberId) : null;
    const pinnedChecked = Boolean(document.getElementById('war-f-pinned')?.checked);
    const placed = existing && ui.cachedLayout ? ui.cachedLayout.placementByMember[existing.id] : null;
    const pinnedSlot = pinnedChecked
      ? (existing && existing.pinnedSlot ? existing.pinnedSlot : (placed ? { x: placed.x, y: placed.y, trapIndex: placed.trapIndex } : null))
      : null;

    return sanitizeMember({
      id: existing ? existing.id : undefined,
      name: String(get('war-f-name')).trim() || 'Commander',
      role: get('war-f-role'),
      powerM: parseFloat(normalizeDigits(get('war-f-power'))),
      marchCap: parseInt(normalizeDigits(get('war-f-march')), 10),
      troopTier: get('war-f-tier'),
      buildQuality: parseInt(normalizeDigits(get('war-f-build')), 10),
      trapAttendancePct: parseInt(normalizeDigits(get('war-f-att')), 10),
      duelEfficiency: parseFloat(normalizeDigits(get('war-f-duel'))),
      shift: parseInt(get('war-f-shift'), 10),
      lastVerified: get('war-f-ver'),
      pinned: pinnedChecked,
      pinnedSlot,
      ledger: existing ? existing.ledger : []
    }, warState.config.ledgerDecayDays);
  }

  function submitMemberForm(e) {
    if (e && typeof e.preventDefault === 'function') e.preventDefault();
    const draft = readMemberFormDraft();
    ui.memberDraft = draft;

    if (ui.editingMemberId) {
      const existing = warState.members.find(m => m.id === ui.editingMemberId);
      if (existing) {
        ui.memberDiffRows = computeMemberDiff(existing, draft);
        const beforeScores = computeRosterScores(warState.members, warState.weights, warState.config.ledgerDecayDays).scoresById;
        const simulatedMembers = warState.members.map(m => m.id === existing.id ? draft : m);
        const afterScores = computeRosterScores(simulatedMembers, warState.weights, warState.config.ledgerDecayDays).scoresById;
        ui.memberMqsBefore = beforeScores[existing.id]?.mqs ?? 0;
        ui.memberMqsAfter = afterScores[existing.id]?.mqs ?? 0;
        ui.modal = 'diff';
        render();
        return;
      }
    }

    // Adding new member directly (explicit real leader entry)
    draft.isNeutral = false;
    draft.hasRealMetrics = true;
    warState.members.push(draft);
    persistState();
    ui.modal = null;
    ui.memberDraft = null;
    recomputeAndRender();
    if (typeof window.showToast === 'function') window.showToast(t('war.memberSavedToast'), 'success');
  }

  function confirmMemberDiffSave() {
    if (!ui.editingMemberId || !ui.memberDraft) return;
    ui.memberDraft.isNeutral = false;
    ui.memberDraft.hasRealMetrics = true;
    warState.members = warState.members.map(m => m.id === ui.editingMemberId ? ui.memberDraft : m);
    persistState();
    ui.modal = null;
    ui.editingMemberId = null;
    ui.memberDraft = null;
    ui.memberDiffRows = [];
    recomputeAndRender();
    if (typeof window.showToast === 'function') window.showToast(t('war.memberSavedToast'), 'success');
  }

  function backToMemberEdit() {
    ui.modal = 'member';
    render();
  }

  // Ledger Modal ("له وعليه")
  function openLedgerModal(memberId) {
    if (!warState.members.some(m => m.id === memberId)) return;
    ui.ledgerMemberId = memberId;
    ui.modal = 'ledger';
    render();
  }

  function addLedgerEntry(e) {
    if (e && typeof e.preventDefault === 'function') e.preventDefault();
    const m = warState.members.find(x => x.id === ui.ledgerMemberId);
    if (!m) return;
    const type = document.getElementById('war-led-type')?.value === 'debit' ? 'debit' : 'credit';
    const delta = parseInt(normalizeDigits(document.getElementById('war-led-delta')?.value || '3'), 10);
    const expiresDays = parseInt(normalizeDigits(document.getElementById('war-led-days')?.value || String(warState.config.ledgerDecayDays)), 10);
    const reason = String(document.getElementById('war-led-reason')?.value || '').trim();
    if (!reason) return;

    m.ledger.unshift(sanitizeLedgerEntry({
      type,
      delta,
      expiresDays,
      reason,
      date: getUtcDateStr()
    }, warState.config.ledgerDecayDays));
    persistState();
    recomputeAndRender();
  }

  function deleteLedgerEntry(memberId, entryId) {
    const m = warState.members.find(x => x.id === memberId);
    if (!m) return;
    m.ledger = m.ledger.filter(e => e.id !== entryId);
    persistState();
    recomputeAndRender();
  }

  // CSV Modal
  function openCsvModal() {
    ui.modal = 'csv';
    render();
  }

  function submitCsvImport(e) {
    if (e && typeof e.preventDefault === 'function') e.preventDefault();
    const raw = document.getElementById('war-csv-textarea')?.value || '';
    const mode = document.getElementById('war-csv-mode')?.value === 'replace' ? 'replace' : 'merge';
    const rows = parseCsvRows(raw, warState.config.ledgerDecayDays).map(r => ({
      ...r,
      isNeutral: false,
      hasRealMetrics: true
    }));
    if (rows.length === 0) {
      if (typeof window.showToast === 'function') window.showToast(t('war.csvInvalidToast'), 'info');
      return;
    }

    if (mode === 'replace') {
      warState.members = rows;
      warState.previousLayout = {};
    } else {
      rows.forEach(r => {
        const idx = warState.members.findIndex(m => m.name.toLowerCase() === r.name.toLowerCase());
        if (idx >= 0) {
          warState.members[idx] = {
            ...warState.members[idx],
            ...r,
            id: warState.members[idx].id,
            pinned: warState.members[idx].pinned,
            pinnedSlot: warState.members[idx].pinnedSlot,
            ledger: warState.members[idx].ledger
          };
        } else {
          warState.members.push(r);
        }
      });
    }
    persistState();
    ui.modal = null;
    recomputeAndRender();
    if (typeof window.showToast === 'function') window.showToast(t('war.csvImportedToast', { count: rows.length }), 'success');
  }

  // JSON Backup Export & Restore
  function exportJsonBackup() {
    const payload = sanitizeState(warState);
    payload.exportedAt = new Date().toISOString();
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'tactikops-warroom-backup.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    if (typeof window.showToast === 'function') window.showToast(t('war.jsonExportedToast'), 'success');
  }

  function triggerJsonImport() {
    const inp = document.getElementById('war-json-file-input');
    if (inp) inp.click();
  }

  async function onJsonFileSelected(file) {
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.members)) {
        throw new Error('INVALID');
      }
      warState = sanitizeState(parsed);
      persistState();
      ui.selectedMemberId = null;
      recomputeAndRender();
      if (typeof window.showToast === 'function') window.showToast(t('war.jsonImportedToast'), 'success');
    } catch {
      if (typeof window.showToast === 'function') window.showToast(t('war.jsonInvalidToast'), 'info');
    } finally {
      const inp = document.getElementById('war-json-file-input');
      if (inp) inp.value = '';
    }
  }

  // -------------------------------------------------------------------
  // 10. UI RENDERING (ANTI-AI SLOP MATTE HUD, 90/9/1, ZERO EMOJIS)
  // -------------------------------------------------------------------
  function renderFreshnessBadge(fresh) {
    if (fresh.tier === 'fresh') {
      return `<span class="war-fresh-badge is-fresh">${esc(t('war.freshGood'))} (${esc(t('war.freshAgeDays', { days: fresh.ageDays }))})</span>`;
    }
    if (fresh.tier === 'aging') {
      return `<span class="war-fresh-badge is-aging">${esc(t('war.freshAging'))} (${esc(t('war.freshAgeDays', { days: fresh.ageDays }))})</span>`;
    }
    return `<span class="war-fresh-badge is-stale">${esc(t('war.freshStale'))} (${esc(t('war.freshAgeDays', { days: fresh.ageDays }))})</span>`;
  }

  function renderFindOutputInner(layout, diffObj) {
    const q = ui.searchQuery.trim().toLowerCase();
    const sel = ui.selectedMemberId ? layout.placementByMember[ui.selectedMemberId] : null;
    const matches = q
      ? warState.members.filter(m => m.name.toLowerCase().includes(q)).slice(0, 5)
      : [];

    let body = '';
    if (sel) {
      const swap = diffObj.swapByMemberId[sel.memberId];
      const freshLabel = sel.score.freshness.tier === 'fresh'
        ? t('war.freshGood')
        : sel.score.freshness.tier === 'aging' ? t('war.freshAging') : t('war.freshStale');
      const shiftLabel = sel.member.shift === 2 ? t('war.shift2') : t('war.shift1');
      const swapLine = swap
        ? t('war.findSwapNeeded', { other: swap.otherName, x: swap.toX, y: swap.toY })
        : t('war.findNoSwap');

      body = `
        <div class="war-find-result space-y-1.5">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <strong class="text-sm font-extrabold text-[#EAECEF]">${esc(sel.member.name)}</strong>
            <span class="mono-num text-xs font-bold text-accent-2">${esc(t('war.findCoord', { x: sel.x, y: sel.y, ring: sel.ring, dist: sel.dist.toFixed(1) }))}</span>
          </div>
          <p class="text-xs text-[#B4BAC5] mono-num">${esc(t('war.findScoreLine', { mqs: sel.score.mqs, fresh: freshLabel, shift: shiftLabel }))}</p>
          <p class="text-xs text-muted">${esc(sel.reasonText)}</p>
          <p class="text-xs font-bold ${swap ? 'text-accent-2' : 'text-[#34D399]'}">${esc(swapLine)}</p>
        </div>
      `;
    } else if (q && matches.length === 0) {
      body = `<p class="text-xs text-muted">${esc(t('war.findNoMatch'))}</p>`;
    }

    const pills = q && matches.length > 1
      ? `<div class="flex flex-wrap gap-1.5">${matches.map(m => `
          <button type="button" onclick="window.TACTIKOPS_WAR.selectMemberFromSearch('${m.id}')" class="quick-chip text-xs">${esc(m.name)}</button>
        `).join('')}</div>`
      : '';

    return `${pills}${body}`;
  }

  function renderFindCard(layout, diffObj) {
    return `
      <div class="tac-section space-y-2">
        <div class="flex items-center gap-2">
          <input id="war-find-input" type="text" value="${esc(ui.searchQuery)}" placeholder="${esc(t('war.findPlaceholder'))}" oninput="window.TACTIKOPS_WAR.onFindSearchInput(this.value)" class="tactik-input flex-1 px-3 py-2 text-xs sm:text-sm" />
          <button type="button" id="war-find-clear-btn" onclick="window.TACTIKOPS_WAR.clearFindSearch()" class="btn-ghost px-3 py-2 text-xs font-bold ${ui.searchQuery ? '' : 'hidden'}">${esc(t('war.findClear'))}</button>
        </div>
        <div id="war-find-output" class="space-y-2">${renderFindOutputInner(layout, diffObj)}</div>
      </div>
    `;
  }

  function renderDiffPanel(diffObj) {
    if (!diffObj.hasBaseline || diffObj.swaps.length === 0) {
      return `
        <div class="war-diff-box space-y-2">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 class="text-xs sm:text-sm font-extrabold text-[#EAECEF]">${esc(t('war.diffTitle'))}</h3>
              <p class="text-[11.5px] text-muted">${esc(t('war.diffEmpty'))}</p>
            </div>
            <button type="button" onclick="window.TACTIKOPS_WAR.saveBaselineLayout()" class="decision-action-btn">${esc(t('war.saveBaselineBtn'))}</button>
          </div>
        </div>
      `;
    }

    return `
      <div class="war-diff-box space-y-3">
        <div class="flex flex-wrap items-start justify-between gap-2">
          <div class="space-y-0.5">
            <h3 class="text-xs sm:text-sm font-extrabold text-[#EAECEF]">${esc(t('war.diffTitle'))}</h3>
            <p class="text-[11.5px] text-accent-2 font-semibold mono-num">
              ${esc(t('war.diffSummaryLine', {
                pairs: diffObj.swaps.length,
                teleports: diffObj.totalTeleports,
                distPct: diffObj.distImprovementPct,
                attPct: diffObj.attImprovementPct
              }))}
            </p>
          </div>
          <div class="flex flex-wrap items-center gap-1.5">
            <button type="button" id="war-copy-swaps-btn" onclick="window.TACTIKOPS_WAR.copySwapAnnouncement()" class="decision-action-btn is-leader">${esc(t('war.diffCopyBtn'))}</button>
            <button type="button" onclick="window.TACTIKOPS_WAR.applySwapsToBaseline()" class="decision-action-btn">${esc(t('war.diffApplyBtn'))}</button>
          </div>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
          ${diffObj.swaps.map(sw => `
            <div class="war-swap-row">
              <span class="mono-num text-[11px] font-bold text-accent shrink-0">S${sw.index}</span>
              <span class="text-xs text-[#EAECEF] min-w-0 truncate">${esc(t('war.diffPairLine', {
                a: sw.aName.split('|')[0].trim(),
                ax: sw.aFrom.x,
                ay: sw.aFrom.y,
                b: sw.bName.split('|')[0].trim(),
                bx: sw.bFrom.x,
                by: sw.bFrom.y,
                gain: sw.gainPct
              }))}</span>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }

  function renderMapSubtab(layout, diffObj) {
    const cfg = warState.config;
    const isAr = getLang() === 'ar';
    const obsCount = Object.keys(warState.obstacles).length;
    const pinCount = (warState.markers || []).length;
    const pf = warState.purpleFlag || { enabled: false, x: 5, y: 3 };
    const diag = layout.diagnostics || { innerGapCount: 0, blockedDefaultCount: 0, reserveUsedCount: 0, leadMisplacedCount: 0 };
    const manualCount = Object.keys(warState.manualSeats || {}).length;
    const ringSummary = isAr
      ? `ح1:${layout.ringOccupancy[1]}/12 • ح2:${layout.ringOccupancy[2]}/20 • ح3:${layout.ringOccupancy[3]}/28 • ح4:${layout.ringOccupancy[4]}/36 • ح5:${layout.ringOccupancy[5]}/44`
      : `R1:${layout.ringOccupancy[1]}/12 • R2:${layout.ringOccupancy[2]}/20 • R3:${layout.ringOccupancy[3]}/28 • R4:${layout.ringOccupancy[4]}/36 • R5:${layout.ringOccupancy[5]}/44`;

    return `
      <div class="space-y-3">
        <!-- Ring Capacity Telemetry -->
        <div class="war-ctrl-box flex flex-wrap items-center justify-between gap-2 text-[11px] mono-num">
          <span class="text-[#EAECEF] font-bold">${esc(ringSummary)}</span>
          <span class="text-accent-2 font-bold" dir="ltr">
            ${esc(t('war.distPriorityTag'))}
          </span>
        </div>

        <!-- Conditional Gap & Displacement Bar (Strictly Hidden When innerGapCount === 0 && blocked === 0) -->
        ${(diag.innerGapCount > 0 || diag.blockedDefaultCount > 0 || diag.leadMisplacedCount > 0) ? `
          <div class="war-ctrl-box flex flex-wrap items-center justify-between gap-2 text-xs">
            <div class="flex flex-wrap items-center gap-3 mono-num text-[11px]">
              ${diag.innerGapCount > 0 ? `<span class="text-[#F87171] font-bold">${esc(t('war.diagGaps', { count: diag.innerGapCount }))}</span>` : ''}
              ${diag.blockedDefaultCount > 0 ? `<span class="text-accent-2 font-bold">${esc(t('war.diagObsShift', { obs: diag.blockedDefaultCount, res: diag.reserveUsedCount }))}</span>` : ''}
              ${diag.leadMisplacedCount > 0 ? `<span class="text-[#F87171] font-bold">${esc(t('war.diagLeadWarn', { count: diag.leadMisplacedCount }))}</span>` : ''}
            </div>
            ${(diag.innerGapCount > 0 || manualCount > 0) ? `
              <button type="button" id="war-autofill-gaps-btn" onclick="window.TACTIKOPS_WAR.autoFillGaps()" class="decision-action-btn is-leader text-[11px]">${esc(t('war.autoFillGapsBtn'))}${diag.innerGapCount > 0 ? ` (${diag.innerGapCount})` : ''}</button>
            ` : ''}
          </div>
        ` : ''}

        <!-- Leader Tools: Drag-Swap, Purple Rally Flag (Non-Blocking), Leader Marker Pin, Permanent Obstacles -->
        <div class="war-ctrl-box space-y-2.5">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <span class="text-[11px] font-bold text-[#EAECEF]">${esc(t('war.leaderToolsTitle'))}</span>
            <span class="text-[10.5px] text-muted">${esc(t('war.dragSwapHint'))}</span>
          </div>
          <div class="flex flex-wrap items-center gap-1.5">
            <button type="button" id="war-tool-inspect" onclick="window.TACTIKOPS_WAR.setObstacleBrush('none')" class="war-chip ${ui.obstacleBrush === 'none' ? 'is-active' : ''}">${esc(t('war.obsNone'))}</button>
            <button type="button" id="war-tool-purple-flag" onclick="window.TACTIKOPS_WAR.setObstacleBrush('purple_flag')" class="war-chip war-chip-purple ${ui.obstacleBrush === 'purple_flag' ? 'is-active' : ''}">${esc(t('war.purpleFlagBtn'))}</button>
            <button type="button" id="war-tool-marker-pin" onclick="window.TACTIKOPS_WAR.setObstacleBrush('marker_pin')" class="war-chip ${ui.obstacleBrush === 'marker_pin' ? 'is-active' : ''}">${esc(t('war.markerPinBtn'))} ${pinCount > 0 ? `(${pinCount})` : ''}</button>
            <span class="text-white/15">|</span>
            <button type="button" id="war-obs-mountain" onclick="window.TACTIKOPS_WAR.setObstacleBrush('mountain')" class="war-chip ${ui.obstacleBrush === 'mountain' ? 'is-active' : ''}">${esc(t('war.obsMountain'))}</button>
            <button type="button" onclick="window.TACTIKOPS_WAR.setObstacleBrush('banner')" class="war-chip ${ui.obstacleBrush === 'banner' ? 'is-active' : ''}">${esc(t('war.obsBanner'))}</button>
            <button type="button" onclick="window.TACTIKOPS_WAR.setObstacleBrush('hq')" class="war-chip ${ui.obstacleBrush === 'hq' ? 'is-active' : ''}">${esc(t('war.obsHq'))}</button>
          </div>

          <!-- Purple Flag Toggle & Marker Pin Short Label Presets -->
          <div class="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/[0.06]">
            <div class="flex flex-wrap items-center gap-1.5">
              <button type="button" onclick="window.TACTIKOPS_WAR.togglePurpleFlagEnabled()" class="plan-action-btn ${pf.enabled ? 'is-active-cmp' : ''}">
                ${esc(pf.enabled ? t('war.purpleFlagOn', { x: pf.x, y: pf.y }) : t('war.purpleFlagOff'))}
              </button>
              <button type="button" onclick="window.TACTIKOPS_WAR.setMarkerPreset('tp')" class="war-chip ${ui.obstacleBrush === 'marker_pin' && ui.markerPreset === 'tp' ? 'is-active' : ''}">${esc(t('war.pinPresetTp'))}</button>
              <button type="button" onclick="window.TACTIKOPS_WAR.setMarkerPreset('lead')" class="war-chip ${ui.obstacleBrush === 'marker_pin' && ui.markerPreset === 'lead' ? 'is-active' : ''}">${esc(t('war.pinPresetLead'))}</button>
              <button type="button" onclick="window.TACTIKOPS_WAR.setMarkerPreset('alert')" class="war-chip ${ui.obstacleBrush === 'marker_pin' && ui.markerPreset === 'alert' ? 'is-active' : ''}">${esc(t('war.pinPresetAlert'))}</button>
              <input id="war-marker-custom" type="text" maxlength="16" value="${esc(ui.markerCustomLabel)}" placeholder="${esc(t('war.pinCustomPh'))}" oninput="window.TACTIKOPS_WAR.onMarkerCustomInput(this.value)" class="tactik-input w-28 px-2 py-1 text-[11px]" />
            </div>
            <div class="flex flex-wrap items-center gap-1.5">
              ${pinCount > 0 ? `<button type="button" onclick="window.TACTIKOPS_WAR.clearMarkerPins()" class="plan-action-btn is-danger text-[11px]">${esc(t('war.clearPinsBtn'))} (${pinCount})</button>` : ''}
              ${obsCount > 0 ? `<button type="button" onclick="window.TACTIKOPS_WAR.clearObstacles()" class="plan-action-btn is-danger text-[11px]">${esc(t('war.obsClear'))} (${obsCount})</button>` : ''}
            </div>
          </div>
        </div>

        <!-- Trap Orders Config (48h/30m + Allowed 1st-Slot Joiner Heroes ONLY) -->
        <div class="war-ctrl-box grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div>
            <label for="war-trap-time-note" class="text-[11px] font-bold text-muted block mb-1">${esc(t('war.trapTimeLabel'))}</label>
            <input id="war-trap-time-note" type="text" maxlength="48" value="${esc(cfg.trapTimeNote)}" placeholder="${esc(t('war.trapTimePh'))}" oninput="window.TACTIKOPS_WAR.onTrapTimeNoteInput(this.value)" class="tactik-input w-full px-2.5 py-1.5 text-xs" />
          </div>
          <div>
            <label for="war-joiner-heroes" class="text-[11px] font-bold text-accent-2 block mb-1">${esc(t('war.joinerHeroesLabel'))}</label>
            <input id="war-joiner-heroes" type="text" maxlength="140" value="${esc(cfg.allowedJoinerHeroes)}" placeholder="${esc(t('war.joinerHeroesPh'))}" oninput="window.TACTIKOPS_WAR.onJoinerHeroesInput(this.value)" class="tactik-input w-full px-2.5 py-1.5 text-xs" />
          </div>
        </div>

        <!-- Mode & View Switchers -->
        <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div class="war-ctrl-box space-y-2">
            <span class="text-[11px] font-bold text-muted block">${esc(t('war.trapCountLabel'))}</span>
            <div class="flex flex-wrap gap-1.5">
              <button type="button" id="war-trap-1" onclick="window.TACTIKOPS_WAR.setTrapCount(1)" class="war-chip ${cfg.trapCount === 1 ? 'is-active' : ''}">${esc(t('war.trapSingle'))}</button>
              <button type="button" id="war-trap-2" onclick="window.TACTIKOPS_WAR.setTrapCount(2)" class="war-chip ${cfg.trapCount === 2 ? 'is-active' : ''}">${esc(t('war.trapDual'))}</button>
              <span class="war-chip mono-num is-active">2×2 • 100/140</span>
            </div>
            ${cfg.trapCount === 1 ? `
              <div class="flex flex-wrap items-center gap-1.5 pt-1">
                <span class="text-[11px] text-muted">${esc(t('war.shiftFocusLabel'))}:</span>
                <button type="button" onclick="window.TACTIKOPS_WAR.setShiftFocus('all')" class="war-chip ${cfg.shiftFocus === 'all' ? 'is-active' : ''}">${esc(t('war.shiftAll'))}</button>
                <button type="button" onclick="window.TACTIKOPS_WAR.setShiftFocus('1')" class="war-chip ${cfg.shiftFocus === '1' ? 'is-active' : ''}">${esc(t('war.shift1'))}</button>
                <button type="button" onclick="window.TACTIKOPS_WAR.setShiftFocus('2')" class="war-chip ${cfg.shiftFocus === '2' ? 'is-active' : ''}">${esc(t('war.shift2'))}</button>
              </div>
            ` : ''}
          </div>

          <div class="war-ctrl-box space-y-2">
            <span class="text-[11px] font-bold text-muted block">${esc(t('war.viewModeLabel'))}</span>
            <div class="flex flex-wrap gap-1.5">
              <button type="button" id="war-view-mqs" onclick="window.TACTIKOPS_WAR.setViewMode('mqs')" class="war-chip ${cfg.viewMode === 'mqs' ? 'is-active' : ''}">${esc(t('war.viewMqs'))}</button>
              <button type="button" id="war-view-rally" onclick="window.TACTIKOPS_WAR.setViewMode('rally')" class="war-chip ${cfg.viewMode === 'rally' ? 'is-active' : ''}">${esc(t('war.viewRally'))}</button>
              <button type="button" id="war-view-att" onclick="window.TACTIKOPS_WAR.setViewMode('attendance')" class="war-chip ${cfg.viewMode === 'attendance' ? 'is-active' : ''}">${esc(t('war.viewAttendance'))}</button>
              <button type="button" id="war-view-diff" onclick="window.TACTIKOPS_WAR.setViewMode('diff')" class="war-chip ${cfg.viewMode === 'diff' ? 'is-active' : ''}">${esc(t('war.viewDiff'))}</button>
            </div>
          </div>
        </div>

        <!-- Find Your Spot -->
        ${renderFindCard(layout, diffObj)}

        <!-- Legend Strip + Baseline / Video -->
        <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted">
          <div class="flex flex-wrap items-center gap-3">
            <span class="inline-flex items-center gap-1.5"><span class="war-swatch" style="background:#FF6B1A"></span>${esc(t('war.legendTrap'))}</span>
            <span class="inline-flex items-center gap-1.5"><span class="war-swatch" style="background:#FFB067"></span>${esc(t('war.legendLead'))}</span>
            <span class="inline-flex items-center gap-1.5"><span class="war-swatch" style="background:#A855F7"></span>${esc(t('war.legendPurpleFlag'))}</span>
            <span class="inline-flex items-center gap-1.5"><span class="war-swatch" style="background:#CBD5E1"></span>${esc(t('war.legendHigh'))}</span>
            <span class="inline-flex items-center gap-1.5"><span class="war-swatch" style="background:#181C23;border:1px solid #64748B"></span>${esc(t('war.legendObs'))}</span>
          </div>
          <div class="flex flex-wrap items-center gap-1.5">
            <button type="button" onclick="window.TACTIKOPS_WAR.copyTrapOrdersText()" class="decision-action-btn is-leader">${esc(t('war.copyOrdersBtn'))}</button>
            <button type="button" onclick="window.TACTIKOPS_WAR.saveBaselineLayout()" class="decision-action-btn">${esc(t('war.saveBaselineBtn'))}</button>
            <button type="button" id="war-export-video-btn" onclick="window.TACTIKOPS_WAR.exportLoopVideo()" ${ui.recording ? 'disabled' : ''} class="decision-action-btn">
              ${esc(ui.recording ? t('war.recordingVideoBtn', { sec: ui.recordSecLeft }) : t('war.exportVideoBtn'))}
            </button>
          </div>
        </div>

        ${ui.videoNotice ? `
          <div class="pro-privacy-line flex flex-wrap items-center justify-between gap-2">
            <span class="text-xs text-[#B4BAC5]">${esc(ui.videoNotice)}</span>
            <button type="button" onclick="window.TACTIKOPS_WAR.exportPng()" class="decision-action-btn is-leader">${esc(t('war.exportPngBtn'))}</button>
          </div>
        ` : ''}

        <!-- Min-Teleport Diff Optimizer Panel -->
        ${renderDiffPanel(diffObj)}
      </div>
    `;
  }

  function renderRosterSubtab(layout) {
    if (warState.members.length === 0) {
      return `
        <div class="p-6 rounded bg-[#080A0D] border border-white/[0.07] text-center space-y-3">
          <strong class="text-sm font-extrabold text-[#EAECEF] block">${esc(t('war.emptyRosterTitle'))}</strong>
          <p class="text-xs text-muted">${esc(t('war.emptyRosterSub'))}</p>
          <button type="button" onclick="window.TACTIKOPS_WAR.loadDemoAlliance()" class="btn-molten py-2.5 px-5 text-sm">${esc(t('war.loadDemoBtn'))}</button>
        </div>
      `;
    }

    const sorted = [...layout.placements].sort((a, b) => (b.score.mqs - a.score.mqs) || (a.dist - b.dist));

    return `
      <div class="space-y-2.5">
        ${sorted.map((p, idx) => {
          const m = p.member;
          const sc = p.score;
          const ledMod = sc.ledgerEval.modifier;
          const ledTag = ledMod !== 0
            ? `<span class="mono-num text-[11px] font-bold ${ledMod > 0 ? 'text-[#34D399]' : 'text-[#F87171]'}" dir="ltr">${ledMod > 0 ? '+' : ''}${ledMod}</span>`
            : '';
          return `
            <article class="war-member-card ${m.pinned ? 'is-pinned' : ''}">
              <div class="flex flex-wrap items-start justify-between gap-2">
                <div class="min-w-0 space-y-1">
                  <div class="flex flex-wrap items-center gap-1.5">
                    <span class="mono-num text-[11px] text-muted">#${idx + 1}</span>
                    <strong class="text-sm font-extrabold text-[#EAECEF] truncate">${esc(m.name)}</strong>
                    <span class="cal-status-badge ${m.role === 'rally_lead' ? 'is-calibrated' : ''}">${esc(getRoleLabel(m.role))}</span>
                    <span class="cal-status-badge mono-num">${esc(m.troopTier)}</span>
                    <span class="cal-status-badge">${esc(m.shift === 2 ? t('war.shift2') : t('war.shift1'))}</span>
                    ${renderFreshnessBadge(sc.freshness)}
                    ${ledTag}
                  </div>
                  <p class="text-[11.5px] text-muted">${esc(p.reasonText)}</p>
                </div>

                <div class="flex items-center gap-2 shrink-0">
                  <div class="text-end">
                    <span class="mono-num text-lg font-extrabold ${sc.mqs >= 80 ? 'text-accent-2' : 'text-[#EAECEF]'}">${m.hasRealMetrics ? sc.mqs : '—'}</span>
                    <span class="mono-num text-[10px] text-muted block">${m.hasRealMetrics ? (getLang() === 'en' ? '/100 MQS' : '/100 تقييم') : (getLang() === 'en' ? 'Seat' : 'مقعد')}</span>
                  </div>
                </div>
              </div>

              <div class="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-2 border-t border-white/[0.06] text-[11px] mono-num">
                <div><span class="text-muted block">${esc(t('war.wPower'))}</span><strong class="text-[#EAECEF]">${m.hasRealMetrics ? `${m.powerM}M` : '—'}</strong></div>
                <div><span class="text-muted block">${esc(t('war.fMarchCap'))}</span><strong class="text-[#EAECEF]">${m.hasRealMetrics ? fmtNum(m.marchCap) : '—'}</strong></div>
                <div><span class="text-muted block">${esc(t('war.fBuild'))}</span><strong class="text-[#EAECEF]">${m.hasRealMetrics ? `${m.buildQuality}/100` : '—'}</strong></div>
                <div><span class="text-muted block">${esc(t('war.fAttendance'))}</span><strong class="${m.hasRealMetrics && m.trapAttendancePct < 50 ? 'text-[#F87171]' : 'text-[#EAECEF]'}">${m.hasRealMetrics ? `${m.trapAttendancePct}%` : '—'}</strong></div>
                <div><span class="text-muted block">${esc(t('war.findSeatLabel'))}</span><strong class="text-accent-2">${getLang() === 'en' ? `R${p.ring}` : `ح${p.ring}`} (${p.x},${p.y})</strong></div>
              </div>

              <div class="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/[0.06]">
                <div class="flex flex-wrap items-center gap-1.5">
                  <button type="button" onclick="window.TACTIKOPS_WAR.togglePinMember('${m.id}')" class="plan-action-btn ${m.pinned ? 'is-active-cmp' : ''}">
                    ${esc(m.pinned ? t('war.pinnedBtn') : t('war.pinBtn'))}
                  </button>
                  <button type="button" onclick="window.TACTIKOPS_WAR.openMemberModal('${m.id}')" class="plan-action-btn is-primary">
                    ${esc(t('war.editBtn'))}
                  </button>
                  <button type="button" onclick="window.TACTIKOPS_WAR.openLedgerModal('${m.id}')" class="plan-action-btn">
                    ${esc(t('war.ledgerBtn'))} (${m.ledger.length})
                  </button>
                </div>
                <button type="button" onclick="window.TACTIKOPS_WAR.deleteMember('${m.id}')" class="plan-action-btn is-danger">
                  ${esc(t('war.deleteBtn'))}
                </button>
              </div>
            </article>
          `;
        }).join('')}
      </div>
    `;
  }

  function renderWeightsSubtab(layout) {
    const w = warState.weights;
    const nw = layout.normalizedWeights.pct;
    const rows = [
      { key: 'power', label: t('war.wPower') },
      { key: 'build', label: t('war.wBuild') },
      { key: 'attendance', label: t('war.wAttendance') },
      { key: 'duelEff', label: t('war.wDuelEff') },
      { key: 'freshness', label: t('war.wFreshness') }
    ];
    return `
      <div class="tac-section space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 class="text-sm font-extrabold text-[#EAECEF]">${esc(t('war.weightsTitle'))}</h3>
            <p class="text-xs text-muted">${esc(t('war.weightsSub'))}</p>
          </div>
          <button type="button" onclick="window.TACTIKOPS_WAR.resetWeights()" class="btn-ghost py-1.5 px-3 text-xs font-bold">${esc(t('war.weightsResetBtn'))}</button>
        </div>

        <div class="space-y-3">
          ${rows.map(r => `
            <div class="war-weight-row">
              <div class="flex items-center justify-between gap-2 text-xs">
                <label for="war-w-${r.key}" class="font-bold text-[#EAECEF]">${esc(r.label)}</label>
                <span class="mono-num font-bold text-accent-2">${nw[r.key]}%</span>
              </div>
              <div class="flex items-center gap-3">
                <input id="war-w-${r.key}" type="range" min="0" max="60" value="${w[r.key]}" oninput="window.TACTIKOPS_WAR.onWeightChange('${r.key}', this.value)" class="flex-1 accent-[#FF6B1A] cursor-pointer" />
                <input type="number" min="0" max="100" value="${w[r.key]}" onchange="window.TACTIKOPS_WAR.onWeightChange('${r.key}', this.value)" class="tactik-input w-16 px-2 py-1 mono-num text-xs text-center" dir="ltr" />
              </div>
            </div>
          `).join('')}
        </div>

        <div class="pt-3 border-t border-white/[0.07] flex flex-wrap items-center justify-between gap-3">
          <label for="war-decay-days" class="text-xs font-bold text-[#EAECEF]">${esc(t('war.ledgerDecayLabel'))}</label>
          <input id="war-decay-days" type="number" min="1" max="90" value="${warState.config.ledgerDecayDays}" onchange="window.TACTIKOPS_WAR.onLedgerDecayChange(this.value)" class="tactik-input w-24 px-3 py-1.5 mono-num text-sm text-center" dir="ltr" />
        </div>
      </div>
    `;
  }

  function renderActiveModal() {
    if (!ui.modal) return '';

    if (ui.modal === 'member' && ui.memberDraft) {
      const d = ui.memberDraft;
      const isEdit = Boolean(ui.editingMemberId);
      return `
        <div class="fixed inset-0 z-[110] flex items-center justify-center tac-modal-backdrop p-4" onclick="if(event.target===this) window.TACTIKOPS_WAR.closeWarModal()">
          <div class="tac-modal p-5 max-w-lg w-full max-h-[90vh] overflow-y-auto relative space-y-4">
            <button type="button" onclick="window.TACTIKOPS_WAR.closeWarModal()" class="modal-close-btn">✕</button>
            <h3 class="font-display text-base font-extrabold text-[#EAECEF] pl-10 rtl-pl-10">${esc(isEdit ? t('war.memberModalEdit') : t('war.memberModalAdd'))}</h3>
            <form onsubmit="window.TACTIKOPS_WAR.submitMemberForm(event)" class="space-y-3">
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label class="text-xs font-bold text-[#B4BAC5] block mb-1">${esc(t('war.fName'))}</label>
                  <input id="war-f-name" type="text" maxlength="36" required value="${esc(d.name)}" class="tactik-input w-full px-3 py-2 text-sm" />
                </div>
                <div>
                  <label class="text-xs font-bold text-[#B4BAC5] block mb-1">${esc(t('war.fRole'))}</label>
                  <select id="war-f-role" class="tactik-input w-full px-3 py-2 text-sm">
                    <option value="rally_lead" ${d.role === 'rally_lead' ? 'selected' : ''}>${esc(t('war.roleRallyLead'))}</option>
                    <option value="joiner" ${d.role === 'joiner' ? 'selected' : ''}>${esc(t('war.roleJoiner'))}</option>
                    <option value="reserve" ${d.role === 'reserve' ? 'selected' : ''}>${esc(t('war.roleReserve'))}</option>
                  </select>
                </div>
                <div>
                  <label class="text-xs font-bold text-[#B4BAC5] block mb-1">${esc(t('war.fPower'))}</label>
                  <input id="war-f-power" type="text" dir="ltr" inputmode="decimal" value="${d.powerM}" class="tactik-input w-full px-3 py-2 mono-num text-sm" />
                </div>
                <div>
                  <label class="text-xs font-bold text-[#B4BAC5] block mb-1">${esc(t('war.fMarchCap'))}</label>
                  <input id="war-f-march" type="text" dir="ltr" inputmode="numeric" value="${d.marchCap}" class="tactik-input w-full px-3 py-2 mono-num text-sm" />
                </div>
                <div>
                  <label class="text-xs font-bold text-[#B4BAC5] block mb-1">${esc(t('war.fTier'))}</label>
                  <select id="war-f-tier" class="tactik-input w-full px-3 py-2 mono-num text-sm">
                    ${VALID_TIERS.map(tr => `<option value="${tr}" ${d.troopTier === tr ? 'selected' : ''}>${tr}</option>`).join('')}
                  </select>
                </div>
                <div>
                  <label class="text-xs font-bold text-[#B4BAC5] block mb-1">${esc(t('war.fBuild'))}</label>
                  <input id="war-f-build" type="text" dir="ltr" inputmode="numeric" value="${d.buildQuality}" class="tactik-input w-full px-3 py-2 mono-num text-sm" />
                </div>
                <div>
                  <label class="text-xs font-bold text-[#B4BAC5] block mb-1">${esc(t('war.fAttendance'))}</label>
                  <input id="war-f-att" type="text" dir="ltr" inputmode="numeric" value="${d.trapAttendancePct}" class="tactik-input w-full px-3 py-2 mono-num text-sm" />
                </div>
                <div>
                  <label class="text-xs font-bold text-[#B4BAC5] block mb-1">${esc(t('war.fDuelEff'))}</label>
                  <input id="war-f-duel" type="text" dir="ltr" inputmode="decimal" value="${d.duelEfficiency}" class="tactik-input w-full px-3 py-2 mono-num text-sm" />
                </div>
                <div>
                  <label class="text-xs font-bold text-[#B4BAC5] block mb-1">${esc(t('war.fShift'))}</label>
                  <select id="war-f-shift" class="tactik-input w-full px-3 py-2 text-sm">
                    <option value="1" ${d.shift === 1 ? 'selected' : ''}>${esc(t('war.shift1'))}</option>
                    <option value="2" ${d.shift === 2 ? 'selected' : ''}>${esc(t('war.shift2'))}</option>
                  </select>
                </div>
                <div>
                  <label class="text-xs font-bold text-[#B4BAC5] block mb-1">${esc(t('war.fLastVerified'))}</label>
                  <input id="war-f-ver" type="date" dir="ltr" value="${esc(d.lastVerified)}" class="tactik-input w-full px-3 py-2 mono-num text-sm" />
                </div>
              </div>

              <label class="flex items-center gap-2 text-xs font-bold text-[#EAECEF] cursor-pointer pt-1">
                <input id="war-f-pinned" type="checkbox" ${d.pinned ? 'checked' : ''} class="w-4 h-4 accent-[#FF6B1A]" />
                <span>${esc(t('war.fPinned'))}</span>
              </label>

              <div class="pt-2 border-t border-white/[0.07] flex items-center justify-end gap-2">
                <button type="button" onclick="window.TACTIKOPS_WAR.closeWarModal()" class="btn-ghost py-2 px-4 text-xs font-bold">${esc(t('modals.obCloseNoEdit'))}</button>
                <button type="submit" id="war-member-submit-btn" class="btn-molten py-2 px-5 text-xs sm:text-sm">${esc(isEdit ? t('war.reviewDiffBtn') : t('war.saveMemberBtn'))}</button>
              </div>
            </form>
          </div>
        </div>
      `;
    }

    if (ui.modal === 'diff' && ui.memberDraft) {
      const mqsDelta = ui.memberMqsAfter - ui.memberMqsBefore;
      return `
        <div class="fixed inset-0 z-[111] flex items-center justify-center tac-modal-backdrop p-4" onclick="if(event.target===this) window.TACTIKOPS_WAR.closeWarModal()">
          <div class="tac-modal p-5 max-w-lg w-full max-h-[90vh] overflow-y-auto relative space-y-4">
            <button type="button" onclick="window.TACTIKOPS_WAR.closeWarModal()" class="modal-close-btn">✕</button>
            <div class="pl-10 rtl-pl-10">
              <h3 class="font-display text-base font-extrabold text-[#EAECEF]">${esc(t('war.diffModalTitle'))}</h3>
              <p class="text-xs text-muted mt-0.5">${esc(t('war.diffModalSub'))}</p>
            </div>

            <div class="p-3 rounded bg-[#080A0D] border border-white/[0.08] flex items-center justify-between text-xs mono-num">
              <span class="text-muted">${esc(t('war.viewMqs'))}</span>
              <span class="font-bold text-[#EAECEF]" dir="ltr">${ui.memberMqsBefore} → ${ui.memberMqsAfter} (<span class="${mqsDelta >= 0 ? 'text-[#34D399]' : 'text-[#F87171]'}">${mqsDelta >= 0 ? '+' : ''}${mqsDelta}</span>)</span>
            </div>

            ${ui.memberDiffRows.length === 0
              ? `<p class="text-xs text-muted text-center py-3">${esc(t('war.diffNoChanges'))}</p>`
              : `
                <div class="war-diff-table">
                  <div class="war-diff-head">
                    <span>${esc(t('war.diffFieldCol'))}</span>
                    <span>${esc(t('war.diffOldCol'))}</span>
                    <span>${esc(t('war.diffNewCol'))}</span>
                  </div>
                  ${ui.memberDiffRows.map(r => `
                    <div class="war-diff-tr">
                      <span class="font-bold text-[#EAECEF]">${esc(r.label)}</span>
                      <span class="text-muted mono-num">${esc(r.oldVal)}</span>
                      <span class="text-accent-2 font-bold mono-num">${esc(r.newVal)}</span>
                    </div>
                  `).join('')}
                </div>
              `
            }

            <div class="pt-2 border-t border-white/[0.07] flex items-center justify-between gap-2">
              <button type="button" onclick="window.TACTIKOPS_WAR.backToMemberEdit()" class="btn-ghost py-2 px-4 text-xs font-bold">${esc(t('war.diffBackEdit'))}</button>
              <button type="button" id="war-diff-confirm-btn" onclick="window.TACTIKOPS_WAR.confirmMemberDiffSave()" class="btn-molten py-2 px-5 text-xs sm:text-sm">${esc(t('war.diffConfirmSave'))}</button>
            </div>
          </div>
        </div>
      `;
    }

    if (ui.modal === 'ledger' && ui.ledgerMemberId) {
      const m = warState.members.find(x => x.id === ui.ledgerMemberId);
      if (!m) return '';
      const evalObj = evaluateLedger(m.ledger, warState.config.ledgerDecayDays);
      return `
        <div class="fixed inset-0 z-[110] flex items-center justify-center tac-modal-backdrop p-4" onclick="if(event.target===this) window.TACTIKOPS_WAR.closeWarModal()">
          <div class="tac-modal p-5 max-w-lg w-full max-h-[90vh] overflow-y-auto relative space-y-4">
            <button type="button" onclick="window.TACTIKOPS_WAR.closeWarModal()" class="modal-close-btn">✕</button>
            <div class="pl-10 rtl-pl-10">
              <h3 class="font-display text-base font-extrabold text-[#EAECEF]">${esc(t('war.ledgerModalTitle', { name: m.name }))}</h3>
              <p class="text-xs text-muted mt-0.5">${esc(t('war.ledgerModalSub'))}</p>
            </div>

            <form onsubmit="window.TACTIKOPS_WAR.addLedgerEntry(event)" class="p-3 rounded bg-[#080A0D] border border-white/[0.07] space-y-2.5">
              <div class="grid grid-cols-3 gap-2">
                <div>
                  <label class="text-[11px] text-muted block mb-1">${esc(t('war.ledgerBtn'))}</label>
                  <select id="war-led-type" class="tactik-input w-full px-2 py-1.5 text-xs">
                    <option value="credit">${esc(t('war.ledgerTypeCredit'))}</option>
                    <option value="debit">${esc(t('war.ledgerTypeDebit'))}</option>
                  </select>
                </div>
                <div>
                  <label class="text-[11px] text-muted block mb-1">${esc(t('war.ledgerPoints'))}</label>
                  <input id="war-led-delta" type="number" min="1" max="10" value="3" dir="ltr" class="tactik-input w-full px-2 py-1.5 mono-num text-xs text-center" />
                </div>
                <div>
                  <label class="text-[11px] text-muted block mb-1">${esc(t('war.ledgerDays'))}</label>
                  <input id="war-led-days" type="number" min="1" max="90" value="${warState.config.ledgerDecayDays}" dir="ltr" class="tactik-input w-full px-2 py-1.5 mono-num text-xs text-center" />
                </div>
              </div>
              <input id="war-led-reason" type="text" maxlength="120" required placeholder="${esc(t('war.ledgerReasonPh'))}" class="tactik-input w-full px-3 py-2 text-xs" />
              <button type="submit" class="btn-molten w-full py-2 text-xs">${esc(t('war.ledgerAddBtn'))}</button>
            </form>

            <div class="space-y-2">
              <p class="text-xs font-bold text-accent-2 mono-num">${esc(t('war.ledgerActiveEffect', { val: `${evalObj.modifier >= 0 ? '+' : ''}${evalObj.modifier}` }))}</p>
              ${evalObj.entries.length === 0
                ? `<p class="text-xs text-muted">${esc(t('war.ledgerEmpty'))}</p>`
                : evalObj.entries.map(e => `
                  <div class="p-2.5 rounded bg-[#080A0D] border border-white/[0.07] flex items-center justify-between gap-2 text-xs">
                    <div class="min-w-0">
                      <div class="flex items-center gap-2">
                        <span class="mono-num font-bold ${e.type === 'credit' ? 'text-[#34D399]' : 'text-[#F87171]'}">${e.type === 'credit' ? '+' : '-'}${e.delta}</span>
                        <span class="text-[#EAECEF] truncate">${esc(e.reason)}</span>
                      </div>
                      <span class="mono-num text-[11px] text-muted">${esc(e.date)} • ${e.expired ? esc(t('war.ledgerExpired')) : `${e.activeDelta >= 0 ? '+' : ''}${e.activeDelta} (${e.remainingDays}d)`}</span>
                    </div>
                    <button type="button" onclick="window.TACTIKOPS_WAR.deleteLedgerEntry('${m.id}', '${e.id}')" class="plan-action-btn is-danger shrink-0">${esc(t('war.deleteBtn'))}</button>
                  </div>
                `).join('')
              }
            </div>
          </div>
        </div>
      `;
    }

    if (ui.modal === 'csv') {
      return `
        <div class="fixed inset-0 z-[110] flex items-center justify-center tac-modal-backdrop p-4" onclick="if(event.target===this) window.TACTIKOPS_WAR.closeWarModal()">
          <div class="tac-modal p-5 max-w-xl w-full max-h-[90vh] overflow-y-auto relative space-y-4">
            <button type="button" onclick="window.TACTIKOPS_WAR.closeWarModal()" class="modal-close-btn">✕</button>
            <div class="pl-10 rtl-pl-10">
              <h3 class="font-display text-base font-extrabold text-[#EAECEF]">${esc(t('war.csvModalTitle'))}</h3>
              <p class="text-xs text-muted mt-0.5">${esc(t('war.csvModalSub'))}</p>
            </div>
            <form onsubmit="window.TACTIKOPS_WAR.submitCsvImport(event)" class="space-y-3">
              <textarea id="war-csv-textarea" rows="7" placeholder="${esc(t('war.csvPlaceholder'))}" class="tactik-input w-full px-3 py-2 mono-num text-xs"></textarea>
              <div class="flex flex-wrap items-center justify-between gap-2">
                <select id="war-csv-mode" class="tactik-input px-3 py-2 text-xs">
                  <option value="merge">${esc(t('war.csvModeMerge'))}</option>
                  <option value="replace">${esc(t('war.csvModeReplace'))}</option>
                </select>
                <div class="flex items-center gap-2">
                  <button type="button" onclick="window.TACTIKOPS_WAR.closeWarModal()" class="btn-ghost py-2 px-4 text-xs font-bold">${esc(t('modals.obCloseNoEdit'))}</button>
                  <button type="submit" class="btn-molten py-2 px-5 text-xs sm:text-sm">${esc(t('war.csvImportBtn'))}</button>
                </div>
              </div>
            </form>
          </div>
        </div>
      `;
    }

    return '';
  }

  function renderAttendanceHeatmap(layout) {
    const placements = (layout && Array.isArray(layout.placements)) ? layout.placements : [];
    const totalSquares = 100;
    const avgAtt = placements.length
      ? Math.round(placements.reduce((s, p) => s + (p.member.trapAttendancePct || 0), 0) / placements.length)
      : 0;
    const highCount = placements.filter(p => (p.member.trapAttendancePct || 0) >= 85).length;

    if (!hasRealRosterData(warState)) return '';
    const isAr = getLang() === 'ar';
    const cells = [];
    for (let i = 0; i < totalSquares; i++) {
      const p = placements[i];
      if (!p) {
        cells.push(`<span class="war-heat-cell is-empty" title="#${i + 1}"></span>`);
        continue;
      }
      const att = p.member.trapAttendancePct || 0;
      const lvl = att >= 85 ? 'is-l4' : (att >= 70 ? 'is-l3' : (att >= 50 ? 'is-l2' : 'is-l1'));
      const sel = ui.selectedMemberId === p.memberId ? 'is-selected' : '';
      const tip = `${getMemberDisplayName(p.member, i + 1)} • ${isAr ? `ح${p.ring}` : `R${p.ring}`} • ${att}% • ${p.score.mqs}/100`;
      cells.push(
        `<button type="button" onclick="window.TACTIKOPS_WAR.selectMemberFromSearch('${p.memberId}')" class="war-heat-cell ${lvl} ${sel}" title="${esc(tip)}" aria-label="${esc(tip)}"></button>`
      );
    }

    return `
      <div id="war-attendance-heatmap" class="war-heatmap-box space-y-2">
        <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
          <strong class="font-extrabold text-[#EAECEF]">${esc(t('v23.warHeatmapTitle'))}</strong>
          <span class="mono-num text-[11px] text-accent-2">${isAr ? `المتوسط ${avgAtt}% • ≥85%: ${highCount}/${placements.length}` : `AVG ${avgAtt}% • ≥85%: ${highCount}/${placements.length}`}</span>
        </div>
        <div class="war-heatmap-grid" dir="ltr">${cells.join('')}</div>
        <div class="flex flex-wrap items-center justify-between gap-2 text-[10.5px] text-muted">
          <span>${esc(t('v23.warHeatmapSub'))}</span>
          <span class="inline-flex items-center gap-1.5 mono-num" dir="ltr">
            <span class="war-heat-legend is-l1"></span>&lt;50%
            <span class="war-heat-legend is-l2"></span>50–69%
            <span class="war-heat-legend is-l3"></span>70–84%
            <span class="war-heat-legend is-l4"></span>≥85%
          </span>
        </div>
      </div>
    `;
  }

  function renderMqsRadialSpotlight(layout, diffObj) {
    if (!hasRealRosterData(warState) || !layout || !layout.placements || layout.placements.length === 0) return '';
    const sel = ui.selectedMemberId ? layout.placementByMember[ui.selectedMemberId] : null;
    if (!sel) {
      return `
        <div class="war-mqs-spotlight justify-between">
          <span class="text-xs text-muted">${esc(t('visual.warSpotlightHint'))}</span>
          <span class="mono-num text-[11px] font-bold text-accent-2">0–100</span>
        </div>
      `;
    }

    const sc = sel.score;
    const m = sel.member;
    const swap = diffObj && diffObj.swapByMemberId ? diffObj.swapByMemberId[sel.memberId] : null;
    const radius = 32;
    const circ = 2 * Math.PI * radius; // ~201.06
    const targetDash = (circ * (1 - clamp(sc.mqs, 0, 100) / 100)).toFixed(2);
    const ringColor = sc.mqs >= 80 ? '#FF6B1A' : (sc.mqs >= 60 ? '#FFB067' : '#94A3B8');
    const comps = [
      { label: t('war.wPower'), val: sc.components.power },
      { label: t('war.fBuild').split(' ')[0], val: sc.components.build },
      { label: t('war.fAttendance').split(' ')[0], val: sc.components.attendance },
      { label: getLang() === 'en' ? 'Duel' : 'المبارزة', val: sc.components.duelEff },
      { label: t('war.freshGood'), val: sc.components.freshness }
    ];

    return `
      <div id="war-mqs-spotlight" class="war-mqs-spotlight">
        <div class="mqs-radial-wrap" aria-label="MQS ${sc.mqs}/100">
          <svg viewBox="0 0 78 78" class="mqs-radial-svg" aria-hidden="true">
            <circle cx="39" cy="39" r="${radius}" fill="none" stroke="rgba(255,255,255,0.08)" stroke-width="5.5" />
            <circle cx="39" cy="39" r="${radius}" fill="none" stroke="${ringColor}" stroke-width="5.5" stroke-linecap="butt" stroke-dasharray="${circ.toFixed(2)}" stroke-dashoffset="${targetDash}" data-gauge-start="${circ.toFixed(2)}" data-gauge-target="${targetDash}" />
          </svg>
          <div class="mqs-radial-center">
            <strong class="mono-num text-lg font-extrabold text-[#EAECEF] leading-none" data-roll-key="war-sel-mqs" data-roll-val="${sc.mqs}">${sc.mqs}</strong>
            <span class="mono-num text-[9.5px] text-muted">/100</span>
          </div>
        </div>

        <div class="flex-1 min-w-0 space-y-2">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="flex flex-wrap items-center gap-1.5 min-w-0">
              <strong class="text-sm font-extrabold text-[#EAECEF] truncate">${esc(m.name)}</strong>
              <span class="cal-status-badge ${m.role === 'rally_lead' ? 'is-calibrated' : ''}">${esc(getRoleLabel(m.role))}</span>
              ${renderFreshnessBadge(sc.freshness)}
            </div>
            <span class="mono-num text-[11px] font-bold text-accent-2">${esc(t('visual.warSpotlightRing', { ring: sel.ring, x: sel.x, y: sel.y }))} • ${sel.dist.toFixed(2)}</span>
          </div>

          <div class="flex flex-wrap items-center gap-1.5">
            <button type="button" onclick="window.TACTIKOPS_WAR.startClickSwap('${m.id}')" class="plan-action-btn ${ui.swapSourceId === m.id ? 'is-active-cmp' : 'is-primary'} text-[11px]">
              ${esc(ui.swapSourceId === m.id ? t('war.swapSelectTarget') : t('war.swapSeatBtn'))}
            </button>
            <button type="button" onclick="window.TACTIKOPS_WAR.togglePinMember('${m.id}')" class="plan-action-btn ${m.pinned ? 'is-active-cmp' : ''} text-[11px]">
              ${esc(m.pinned ? t('war.pinnedBtn') : t('war.pinBtn'))}
            </button>
          </div>

          <div class="mqs-sub-bars">
            ${comps.map(c => `
              <div class="space-y-1">
                <div class="flex items-center justify-between text-[10px] mono-num">
                  <span class="text-muted truncate">${esc(c.label)}</span>
                  <strong class="text-[#EAECEF]">${c.val}</strong>
                </div>
                <div class="kinetic-bar-track">
                  <div class="kinetic-bar-fill ${c.val >= 80 ? 'is-winner' : (c.val >= 60 ? 'is-ok' : '')}" data-bar-scale="${Math.max(0.04, c.val / 100).toFixed(3)}" style="transform: scaleX(${Math.max(0.04, c.val / 100).toFixed(3)})"></div>
                </div>
              </div>
            `).join('')}
          </div>

          ${swap ? `<p class="text-[11px] font-bold text-accent-2">${esc(t('war.findSwapNeeded', { other: swap.otherName, x: swap.toX, y: swap.toY }))}</p>` : ''}
        </div>
      </div>
    `;
  }

  function ensureAutoMembers(targetCount = 100) {
    // Zero-Demo Default: start with strictly neutral seats (NO fake names, NO fake MQS/attendance)
    if (warState.members.length === 0) {
      const fresh = buildNeutralAlliance(targetCount, new Date());
      if (warState.allianceName) fresh.allianceName = warState.allianceName;
      if (warState.config.trapTimeNote) fresh.config.trapTimeNote = warState.config.trapTimeNote;
      if (warState.config.allowedJoinerHeroes) fresh.config.allowedJoinerHeroes = warState.config.allowedJoinerHeroes;
      warState = fresh;
      persistState();
    }
  }

  function setTargetMemberCount(rawCount) {
    const count = Math.max(12, Math.min(100, Math.floor(Number(normalizeDigits(rawCount)) || 100)));
    ensureAutoMembers(count);
    const existing = Array.isArray(warState.members) ? [...warState.members] : [];
    const nowDate = new Date();
    if (count > existing.length) {
      // Preserve ALL leader-entered members; append neutral seats at the tail
      for (let i = existing.length + 1; i <= count; i++) {
        let nextNum = i;
        while (existing.some(m => m.id === `m${String(nextNum).padStart(3, '0')}`)) {
          nextNum++;
        }
        existing.push(createNeutralSeat(nextNum, nowDate));
      }
      warState.members = existing;
    } else if (count < existing.length) {
      // Trim from tail only, keeping all leader-entered members at the front intact
      warState.members = existing.slice(0, count);
    }
    persistState();
    recomputeAndRender();
  }

  function toggleMobileSeatsList() {
    ui.mobileSeatsOpen = !ui.mobileSeatsOpen;
    render();
  }

  function goToStep(stepNum) {
    ensureAutoMembers(100);
    ui.step = Math.max(1, Math.min(3, Number(stepNum) || 1));
    if (ui.step !== 2) {
      stopAnimLoop();
    }
    render();
    if (window.TACTIKOPS_UI && typeof window.TACTIKOPS_UI.smoothScrollToShell === 'function') {
      window.TACTIKOPS_UI.smoothScrollToShell('war-shell');
    }
  }

  function renameSelectedMember(rawName) {
    if (!ui.selectedMemberId) return;
    const m = warState.members.find(x => x.id === ui.selectedMemberId);
    if (!m) return;
    const clean = String(rawName || '').trim().slice(0, 36);
    if (!clean) return;
    m.name = clean;
    m.isNeutral = false;
    persistState();
    recomputeAndRender();
    if (typeof window.showToast === 'function') window.showToast(t('war.memberSavedToast'), 'success');
  }

  function submitQuickRename(e) {
    if (e && typeof e.preventDefault === 'function') e.preventDefault();
    const inp = document.getElementById('war-quick-rename-input');
    if (inp) renameSelectedMember(inp.value);
  }

  function toggleSimpleBrush(brush) {
    ui.obstacleBrush = ui.obstacleBrush === brush ? 'none' : brush;
    ui.swapSourceId = null;
    render();
  }

  function runCheckGaps() {
    const layout = ui.cachedLayout || computeLayout(warState);
    if (layout.diagnostics.innerGapCount > 0) {
      warState.manualSeats = {};
      persistState();
      recomputeAndRender();
      if (typeof window.showToast === 'function') window.showToast(t('v25.warGapsFound'), 'success');
    } else {
      if (typeof window.showToast === 'function') window.showToast(t('v25.warGapsClean'), 'success');
    }
  }

  function setWarCombatMode(mode) {
    ui.combatMode = mode === 'defense' ? 'defense' : 'trap';
    render();
  }

  function toggleWarJoinerHero(heroName) {
    const list = Array.isArray(ui.trapJoinerSel) ? [...ui.trapJoinerSel] : [];
    const idx = list.indexOf(heroName);
    if (idx >= 0) list.splice(idx, 1);
    else list.push(heroName);
    ui.trapJoinerSel = list;
    render();
  }

  function onWarGarrisonInput(side, field, rawVal) {
    const target = side === 'B' ? ui.garrisonB : ui.garrisonA;
    const n = parseFloat(normalizeDigits(rawVal).replace(/[^0-9.]/g, ''));
    target[field] = Number.isFinite(n) ? Math.max(0, Math.min(99999, n)) : 0;
    render();
  }

  function renderWarCombatPanel() {
    const data = window.TACTIKOPS_DATA;
    if (!data) return '';
    const isAr = getLang() === 'ar';

    // 1. Leviathan Trap Joiner Hero Checker (Damage-Boost Slot 1 Only)
    let trapCheckerHtml = '';
    if (typeof data.evaluateLeviathanJoiners === 'function') {
      const tiers = data.HERO_COMBAT_TIERS.leviathan;
      const sel = ui.trapJoinerSel || [];
      const evalRes = data.evaluateLeviathanJoiners(sel);
      const groupHtml = (label, arr, tierKey) => `
        <div class="space-y-1">
          <span class="text-[11px] font-bold ${tierKey === 'S' ? 'text-accent-2' : (tierKey === 'A' ? 'text-[#34D399]' : 'text-muted')}">${esc(label)}</span>
          <div class="flex flex-wrap gap-1.5">
            ${arr.map(name => `
              <button type="button" onclick="window.TACTIKOPS_WAR.toggleWarJoinerHero('${name}')" class="war-chip mono-num ${sel.includes(name) ? 'is-active' : ''}" dir="ltr">${esc(name)}</button>
            `).join('')}
          </div>
        </div>
      `;
      trapCheckerHtml = `
        <div class="tac-section space-y-2.5">
          <strong class="text-xs font-extrabold text-[#EAECEF] block">${esc(t('v23.combatTabTrap'))}</strong>
          <div class="space-y-2 p-2.5 rounded bg-[#080A0D] border border-white/[0.08]">
            ${groupHtml(t('v23.trapTierS'), tiers.S, 'S')}
            ${groupHtml(t('v23.trapTierA'), tiers.A, 'A')}
            ${groupHtml(t('v23.trapTierB'), tiers.B, 'B')}
          </div>
          <div class="p-2.5 rounded bg-[#15110E] border border-[#FF6B1A]/45 space-y-1">
            <p class="text-xs font-extrabold text-[#EAECEF]">${esc(evalRes.status)}</p>
            <p class="text-[11px] text-accent-2 font-semibold">${esc(evalRes.warning)}</p>
          </div>
        </div>
      `;
    }

    // 2. Strictly Separated War & Defense Garrison Defender Calculator
    let garrisonHtml = '';
    if (typeof data.compareGarrisonDefenders === 'function') {
      const cmp = data.compareGarrisonDefenders(ui.garrisonA, ui.garrisonB);
      garrisonHtml = `
        <div class="tac-section space-y-2.5">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <strong class="text-xs font-extrabold text-[#EAECEF]">${isAr ? 'للحرب والدفاع فقط — حاسبة مدافع الحامية' : 'War & Defense Only — Garrison Defender Calculator'}</strong>
            <span class="verify-chip is-expected">${isAr ? 'غير مرتبط بالفخ' : 'Not for Trap'}</span>
          </div>
          <div class="p-2.5 rounded bg-[#080A0D] border border-white/[0.08]">
            <span class="text-xs font-extrabold text-accent-2">${esc(t('v23.defHeroesLine'))}</span>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            ${['A', 'B'].map(side => {
              const obj = side === 'A' ? ui.garrisonA : ui.garrisonB;
              const tot = side === 'A' ? cmp.a.total : cmp.b.total;
              const win = cmp.winner === side;
              return `
                <div class="p-2.5 rounded bg-[#080A0D] border ${win ? 'border-[#FF6B1A]' : 'border-white/[0.08]'} space-y-1.5">
                  <div class="flex items-center justify-between text-xs">
                    <strong class="text-[#EAECEF]">${esc(side === 'A' ? t('v23.defPlayerA') : t('v23.defPlayerB'))}</strong>
                    <span class="mono-num font-extrabold ${win ? 'text-accent-2' : 'text-muted'}" dir="ltr">${tot}</span>
                  </div>
                  <label class="block text-[11px] text-muted">${esc(t('v23.defBattleTech'))}
                    <input type="text" dir="ltr" inputmode="decimal" value="${obj.battleTech}" oninput="window.TACTIKOPS_WAR.onWarGarrisonInput('${side}','battleTech',this.value)" class="tactik-input w-full mt-0.5 px-2 py-1.5 mono-num text-xs text-center" />
                  </label>
                  <label class="block text-[11px] text-muted">${esc(t('v23.defHero'))}
                    <input type="text" dir="ltr" inputmode="decimal" value="${obj.hero}" oninput="window.TACTIKOPS_WAR.onWarGarrisonInput('${side}','hero',this.value)" class="tactik-input w-full mt-0.5 px-2 py-1.5 mono-num text-xs text-center" />
                  </label>
                  <label class="block text-[11px] text-muted">${esc(t('v23.defHeroGear'))}
                    <input type="text" dir="ltr" inputmode="decimal" value="${obj.heroGear}" oninput="window.TACTIKOPS_WAR.onWarGarrisonInput('${side}','heroGear',this.value)" class="tactik-input w-full mt-0.5 px-2 py-1.5 mono-num text-xs text-center" />
                  </label>
                </div>
              `;
            }).join('')}
          </div>
          <p class="text-xs font-extrabold text-[#34D399]">${esc(cmp.summary)}</p>
        </div>
      `;
    }

    return `${trapCheckerHtml}${garrisonHtml}`;
  }

  function render() {
    const root = document.getElementById('war-root');
    if (!root) return;

    ensureAutoMembers(100);
    const layout = computeLayout(warState);
    const diffObj = computeMinTeleportDiff(warState, layout);
    ui.cachedLayout = layout;
    ui.cachedDiff = diffObj;

    const step = Math.max(1, Math.min(3, ui.step || 1));
    const isAr = getLang() === 'ar';
    const ring1List = layout.placements
      .filter(p => p.trapIndex === 0 && p.ring === 1)
      .sort((a, b) => (a.isOrthogonal !== b.isOrthogonal ? (a.isOrthogonal ? -1 : 1) : a.orderIndex - b.orderIndex))
      .slice(0, 12);

    const selPlacement = ui.selectedMemberId ? layout.placementByMember[ui.selectedMemberId] : null;
    const memberCount = warState.members.length || 100;

    const stepperHtml = `
      <nav class="guided-stepper-bar" aria-label="Leviathan Trap Steps">
        <button type="button" id="war-step-btn-1" onclick="window.TACTIKOPS_WAR.goToStep(1)" class="guided-step-btn ${step === 1 ? 'is-current' : (step > 1 ? 'is-done' : '')}" ${step === 1 ? 'aria-current="step"' : ''}>
          <span class="guided-step-num" dir="ltr">1</span>
          <span>${esc(t('v25.warStep1Label'))}</span>
        </button>
        <span class="guided-step-line ${step > 1 ? 'is-done' : ''}" aria-hidden="true"></span>
        <button type="button" id="war-step-btn-2" onclick="window.TACTIKOPS_WAR.goToStep(2)" class="guided-step-btn ${step === 2 ? 'is-current' : (step > 2 ? 'is-done' : '')}" ${step === 2 ? 'aria-current="step"' : ''}>
          <span class="guided-step-num" dir="ltr">2</span>
          <span>${esc(t('v25.warStep2Label'))}</span>
        </button>
        <span class="guided-step-line ${step > 2 ? 'is-done' : ''}" aria-hidden="true"></span>
        <button type="button" id="war-step-btn-3" onclick="window.TACTIKOPS_WAR.goToStep(3)" class="guided-step-btn ${step === 3 ? 'is-current' : ''}" ${step === 3 ? 'aria-current="step"' : ''}>
          <span class="guided-step-num" dir="ltr">3</span>
          <span>${esc(t('v25.warStep3Label'))}</span>
        </button>
      </nav>
    `;

    let stepBodyHtml = '';

    if (step === 1) {
      stepBodyHtml = `
        <div class="space-y-5">
          <div class="space-y-1">
            <h2 class="font-display text-lg sm:text-xl font-extrabold text-[#EAECEF]">${esc(t('v25.warStep1Title'))}</h2>
            <p class="text-xs font-bold text-accent-2">${esc(t('v25.warScheduleDefault'))}</p>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div class="space-y-1.5">
              <label for="war-step1-alliance" class="text-xs font-bold text-[#B4BAC5] block">${esc(t('war.allianceNameLabel'))}</label>
              <input id="war-step1-alliance" type="text" maxlength="36" value="${esc(warState.allianceName)}" placeholder="${esc(t('war.allianceNamePh'))}" oninput="window.TACTIKOPS_WAR.onAllianceNameInput(this.value)" class="tactik-input w-full px-3 py-2.5 text-sm font-bold min-h-[46px]" />
            </div>
            <div class="space-y-1.5">
              <label for="war-step1-time" class="text-xs font-bold text-[#B4BAC5] block">${esc(t('v25.trapTimeEditLabel'))}</label>
              <input id="war-step1-time" type="text" maxlength="48" value="${esc(warState.config.trapTimeNote)}" placeholder="${isAr ? '19:00 بتوقيت السيرفر (كل يومين / 30د)' : '19:00 Server Time (Every 2d / 30m)'}" oninput="window.TACTIKOPS_WAR.onTrapTimeNoteInput(this.value)" class="tactik-input w-full px-3 py-2.5 text-sm font-bold min-h-[46px]" />
            </div>
          </div>

          <div class="tac-section space-y-3">
            <div class="flex items-center justify-between gap-2">
              <span class="text-sm font-extrabold text-[#EAECEF]">${esc(t('v25.warMemberCountLabel'))}</span>
              <span class="mono-num text-sm font-extrabold text-accent-2 ltr-num" dir="ltr">${memberCount}</span>
            </div>
            <div class="grid grid-cols-3 gap-2">
              ${[50, 75, 100].map(cnt => `
                <button type="button" onclick="window.TACTIKOPS_WAR.setTargetMemberCount(${cnt})" class="guided-choice-btn is-centered min-h-[52px] ${memberCount === cnt ? 'is-active' : ''}">
                  <strong class="mono-num text-base font-extrabold text-[#EAECEF] ltr-num" dir="ltr">${cnt}</strong>
                  <span class="text-[11px] text-muted">${isAr ? 'عضو' : 'members'}</span>
                </button>
              `).join('')}
            </div>
            <p class="text-xs text-muted">${esc(t('v25.warAutoFillHint'))}</p>
          </div>

          <div class="pt-1 flex justify-end">
            <button type="button" id="war-step1-next" onclick="window.TACTIKOPS_WAR.goToStep(2)" class="btn-molten w-full sm:w-auto min-w-[200px] min-h-[48px] px-7 py-3 text-sm sm:text-base">
              ${esc(t('v25.warNextMapBtn'))}
            </button>
          </div>
        </div>
      `;
    } else if (step === 2) {
      const innerGapCount = layout.diagnostics ? layout.diagnostics.innerGapCount : 0;
      const activeToolHint = ui.obstacleBrush === 'purple_flag'
        ? (isAr ? 'اضغط على أي مربع في الخريطة لوضع نقطة التجمع (العلم البنفسجي).' : 'Tap any tile on the map to place the Rally Point (purple flag).')
        : (ui.obstacleBrush === 'marker_pin'
            ? (isAr ? 'اضغط على أي مربع في الخريطة لوضع علامة إرشاد للقائد.' : 'Tap any tile on the map to place a Guide Pin.')
            : (ui.obstacleBrush === 'mountain'
                ? (isAr ? 'اضغط على أي مربع لإضافة أو إزالة عائق جغرافي.' : 'Tap any tile to add or remove a terrain obstacle.')
                : ''));

      stepBodyHtml = `
        <div class="space-y-4">
          <div class="space-y-1.5">
            <h2 class="font-display text-lg sm:text-xl font-extrabold text-[#EAECEF]">${esc(t('v25.warStep2Title'))}</h2>
            <div class="flex flex-wrap items-center gap-2 text-xs">
              <span class="status-chip is-qa">${esc(t('v25.warLegendLeads'))}</span>
              <span class="status-chip">${esc(t('v25.warLegendCorners'))}</span>
              <span class="text-muted">${esc(t('v25.warLegendAutoRings'))}</span>
            </div>
          </div>

          <!-- Interactive 60fps Canvas Map -->
          <div class="war-canvas-wrap">
            <canvas id="war-hive-canvas"
              style="touch-action: none;"
              onpointerdown="window.TACTIKOPS_WAR.handleCanvasPointerDown(event)"
              onpointermove="window.TACTIKOPS_WAR.handleCanvasPointerMove(event)"
              onpointerup="window.TACTIKOPS_WAR.handleCanvasPointerUp(event)"
              onpointercancel="window.TACTIKOPS_WAR.handleCanvasPointerUp(event)"
              onclick="window.TACTIKOPS_WAR.handleCanvasClick(event)"></canvas>
          </div>

          <!-- Clean Everyday Map Tool Buttons: Rally Point | Guide Pin | Obstacle (+ Conditional Fill Gaps ONLY if innerGapCount > 0) -->
          <div class="grid ${innerGapCount > 0 ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-3'} gap-2">
            <button type="button" id="war-btn-purple-flag" onclick="window.TACTIKOPS_WAR.toggleSimpleBrush('purple_flag')" class="war-chip war-chip-purple min-h-[48px] justify-center text-xs font-extrabold ${ui.obstacleBrush === 'purple_flag' ? 'is-active' : ''}">
              ${isAr ? 'نقطة التجمع' : 'Rally Point'}
            </button>
            <button type="button" id="war-btn-leader-pin" onclick="window.TACTIKOPS_WAR.toggleSimpleBrush('marker_pin')" class="war-chip min-h-[48px] justify-center text-xs font-extrabold ${ui.obstacleBrush === 'marker_pin' ? 'is-active' : ''}">
              ${isAr ? 'علامة إرشاد' : 'Guide Pin'}
            </button>
            <button type="button" id="war-btn-obstacle" onclick="window.TACTIKOPS_WAR.toggleSimpleBrush('mountain')" class="war-chip min-h-[48px] justify-center text-xs font-extrabold ${ui.obstacleBrush === 'mountain' ? 'is-active' : ''}">
              ${isAr ? 'عائق' : 'Obstacle'}
            </button>
            ${innerGapCount > 0 ? `
              <button type="button" id="war-btn-check-gaps" onclick="window.TACTIKOPS_WAR.runCheckGaps()" class="war-chip min-h-[48px] justify-center text-xs font-extrabold border-[#FF6B1A] text-accent-2">
                ${isAr ? `سد الفراغات (${innerGapCount})` : `Fill Gaps (${innerGapCount})`}
              </button>
            ` : ''}
          </div>

          <!-- Conditional Tool Usage Hint (Shown ONLY when a map tool is active) -->
          ${activeToolHint ? `
            <p id="war-active-tool-hint" class="text-xs font-bold text-accent-2">${esc(activeToolHint)}</p>
          ` : ''}

          <!-- Quick Seat Rename Bar (When Any Seat Is Selected) -->
          ${selPlacement ? `
            <form onsubmit="window.TACTIKOPS_WAR.submitQuickRename(event)" class="p-3 rounded bg-[#080A0D] border border-[#FF6B1A]/60 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              <div class="min-w-0 shrink-0">
                <span class="text-[11px] font-bold text-accent-2 block">${esc(t('v25.warRenameSeatLabel'))}</span>
                <span class="mono-num text-[11px] text-muted ltr-num" dir="ltr">(${selPlacement.x},${selPlacement.y}) • ${selPlacement.isOrthogonal ? (isAr ? 'قائد' : 'Lead') : (isAr ? 'زاوية' : 'Corner')}</span>
              </div>
              <input id="war-quick-rename-input" type="text" maxlength="36" value="${esc(getMemberDisplayName(selPlacement.member, selPlacement.orderIndex + 1))}" placeholder="${esc(t('v25.warRenameSeatPh'))}" class="tactik-input flex-1 px-3 py-2 text-sm font-bold min-h-[44px]" />
              <button type="submit" class="btn-molten px-4 py-2 text-xs min-h-[44px]">${esc(t('v25.warSaveNameBtn'))}</button>
            </form>
          ` : ''}

          <!-- Mobile Toggle Button (<= 768px collapses 12-seat list; canvas tap-to-rename remains direct) -->
          <div class="md:hidden">
            <button type="button" id="war-mobile-seats-toggle" onclick="window.TACTIKOPS_WAR.toggleMobileSeatsList()" class="btn-ghost w-full min-h-[44px] px-4 py-2 text-xs font-bold">
              ${ui.mobileSeatsOpen
                ? (isAr ? 'إخفاء قائمة الـ 12 مقعداً' : 'Hide 12-seat list')
                : (isAr ? 'عرض قائمة الـ 12 مقعداً' : 'Show 12-seat list')}
            </button>
          </div>

          <!-- Quick-Tap 12 Inner Seats Grid (Always visible on md+, toggled on mobile <=768px) -->
          <div class="war-12-seats-grid ${ui.mobileSeatsOpen ? '' : 'hidden md:grid'}">
            ${ring1List.map((p, idx) => `
              <button type="button" onclick="window.TACTIKOPS_WAR.selectMemberFromSearch('${p.memberId}')" class="war-seat-pill-card ${p.isOrthogonal ? 'is-ortho' : ''} ${ui.selectedMemberId === p.memberId ? 'is-selected' : ''}">
                <span class="flex items-center justify-between gap-1 text-[10.5px]">
                  <span class="mono-num font-bold ${p.isOrthogonal ? 'text-accent-2' : 'text-muted'}" dir="ltr">#${idx + 1}</span>
                  <span class="${p.isOrthogonal ? 'text-accent-2 font-bold' : 'text-muted'}">${p.isOrthogonal ? (isAr ? 'قائد' : 'Lead') : (isAr ? 'زاوية' : 'Corner')}</span>
                </span>
                <strong class="text-xs font-extrabold text-[#EAECEF] truncate">${esc(getMemberDisplayName(p.member, idx + 1))}</strong>
              </button>
            `).join('')}
          </div>

          <div class="pt-2 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
            <button type="button" id="war-step2-back" onclick="window.TACTIKOPS_WAR.goToStep(1)" class="btn-ghost min-h-[48px] px-6 py-3 text-sm font-bold">
              ${esc(t('v25.backStepBtn'))}
            </button>
            <button type="button" id="war-step2-next" onclick="window.TACTIKOPS_WAR.goToStep(3)" class="btn-molten min-h-[48px] px-7 py-3 text-sm sm:text-base">
              ${esc(t('v25.warNextOrdersBtn'))}
            </button>
          </div>
        </div>
      `;
    } else {
      const timeDisplay = warState.config.trapTimeNote || t('v25.warScheduleDefault');
      stepBodyHtml = `
        <div class="space-y-4">
          <div class="result-hero-chamfer space-y-3">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <h2 class="font-display text-lg sm:text-xl font-extrabold text-[#EAECEF]">${esc(t('v25.warStep3Title'))}</h2>
              <span class="mono-num text-xs font-bold text-accent-2 ltr-num" dir="ltr">${layout.stats.count} / 100</span>
            </div>
            <p class="text-xs sm:text-sm font-bold text-[#C7CDD8]">${esc(warState.allianceName || (isAr ? 'التحالف' : 'Alliance'))} • ${esc(timeDisplay)}</p>

            <!-- Strict Trap-Only Slot 1 Damage-Boost Heroes (Zero Defense Hero Mixing) -->
            <div class="p-3 rounded bg-[#14100C] border border-[#FF6B1A]/45 space-y-1">
              <strong class="text-xs font-extrabold text-accent-2 block">${isAr ? 'الخانة 1: أبطال زيادة الضرر فقط (أعلى 4 مهارات بالمستوى):' : 'Slot 1: Damage-boost heroes only (top 4 skill levels):'}</strong>
              <p class="mono-num text-sm font-extrabold text-[#EAECEF] ltr-num" dir="ltr">${esc(getJoinerHeroesDisplay(warState))}</p>
            </div>

            <!-- 12 Inner Seats Preview -->
            <div class="grid grid-cols-2 sm:grid-cols-3 gap-1.5 pt-1">
              ${ring1List.map((p, idx) => `
                <div class="px-2.5 py-1.5 rounded bg-[#080A0D] border ${p.isOrthogonal ? 'border-[#FF6B1A]/40' : 'border-white/[0.08]'} flex items-center justify-between gap-1.5 text-xs">
                  <span class="truncate font-bold text-[#EAECEF]">${idx + 1}. ${esc(getMemberDisplayName(p.member, idx + 1))}</span>
                  <span class="mono-num text-[10.5px] text-muted ltr-num shrink-0" dir="ltr">(${p.x},${p.y})</span>
                </div>
              `).join('')}
            </div>
          </div>

          <!-- Two Prominent Primary Buttons (>= 48px) -->
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button type="button" id="war-export-orders-btn" onclick="window.TACTIKOPS_WAR.exportPng()" class="btn-molten min-h-[52px] px-5 py-3 text-sm sm:text-base">
              ${esc(t('v25.warDownloadPngBtn'))}
            </button>
            <button type="button" id="war-copy-orders-btn" onclick="window.TACTIKOPS_WAR.copyTrapOrdersText()" class="btn-plan-save min-h-[52px] px-5 py-3 text-sm sm:text-base">
              ${esc(t('v25.warCopyMsgBtn'))}
            </button>
          </div>

          <div class="flex justify-start">
            <button type="button" id="war-step3-back" onclick="window.TACTIKOPS_WAR.goToStep(2)" class="btn-ghost min-h-[48px] px-6 py-2.5 text-sm font-bold">
              ${esc(t('v25.backStepBtn'))}
            </button>
          </div>
        </div>
      `;
    }

    const hasRealMetrics = hasRealRosterData(warState);
    const advSummaryBadge = hasRealMetrics
      ? `${layout.stats.count}/100 • ${layout.stats.avgMqs}/100`
      : `${layout.stats.count}/100`;

    root.innerHTML = `
      <div class="tool-progress-track" aria-hidden="true">
        <div class="tool-progress-fill" style="width: ${Math.round((step / 3) * 100)}%"></div>
      </div>

      ${stepperHtml}

      <div class="p-4 sm:p-6 space-y-5">
        ${stepBodyHtml}

        <!-- Collapsed Drawer: Advanced Leader Tools -->
        <details id="war-controls-drawer" class="adv-drawer controls-drawer" ${ui.controlsOpen ? 'open' : ''} ontoggle="window.TACTIKOPS_WAR.onToggleControls(this.open)">
          <summary>
            <span class="text-xs sm:text-sm font-extrabold text-[#EAECEF]">${esc(t('v25.warAdvToolsTitle'))}</span>
            <span class="flex items-center gap-2 text-xs text-muted">
              <span class="mono-num text-[11px] text-accent-2 ltr-num" dir="ltr">${esc(advSummaryBadge)}</span>
              <svg class="w-4 h-4 adv-chevron" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                <path d="M5 7.5L10 12.5L15 7.5" stroke-linecap="square" />
              </svg>
            </span>
          </summary>
          <div class="adv-drawer-body space-y-4">
            <!-- Quick Roster/Backup Actions + Optional Try Example Button -->
            <div class="flex flex-wrap items-center gap-2">
              <button type="button" id="war-drawer-load-demo-btn" onclick="window.TACTIKOPS_WAR.loadDemoAlliance(100)" class="decision-action-btn">
                ${isAr ? 'تجربة مثال' : 'Try Example'}
              </button>
              <button type="button" id="war-add-member-btn" onclick="window.TACTIKOPS_WAR.openMemberModal(null)" class="decision-action-btn">
                ${esc(t('war.addMemberBtn'))}
              </button>
              <button type="button" id="war-import-csv-btn" onclick="window.TACTIKOPS_WAR.openCsvModal()" class="decision-action-btn">
                ${esc(t('war.importCsvBtn'))}
              </button>
              <button type="button" id="war-export-json-btn" onclick="window.TACTIKOPS_WAR.exportJsonBackup()" class="decision-action-btn">
                ${esc(t('war.exportJsonBtn'))}
              </button>
              <button type="button" id="war-import-json-btn" onclick="window.TACTIKOPS_WAR.triggerJsonImport()" class="decision-action-btn">
                ${esc(t('war.importJsonBtn'))}
              </button>
              <input id="war-json-file-input" type="file" accept="application/json,.json" onchange="window.TACTIKOPS_WAR.onJsonFileSelected(this.files && this.files[0])" class="hidden" />
            </div>

            <!-- Leviathan Joiner Checker + Strictly Separated War & Defense Garrison Calculator -->
            ${renderWarCombatPanel()}

            <!-- 100-Member Attendance Heatmap (Only when real metrics exist) -->
            ${renderAttendanceHeatmap(layout)}

            <!-- Member Score Radial Spotlight (Only when real metrics exist) -->
            ${renderMqsRadialSpotlight(layout, diffObj)}

            <!-- Sub-Tab Switcher: Fewest Teleports & Obstacles / Members & Score / Weights -->
            <div class="grid grid-cols-3 gap-1.5">
              <button type="button" id="war-subtab-map" onclick="window.TACTIKOPS_WAR.setSubtab('map')" class="mode-tab-btn text-xs ${ui.subtab === 'map' ? 'is-active' : ''}">${esc(t('war.diffTitle'))}</button>
              <button type="button" id="war-subtab-roster" onclick="window.TACTIKOPS_WAR.setSubtab('roster')" class="mode-tab-btn text-xs ${ui.subtab === 'roster' ? 'is-active' : ''}">${esc(t('war.subtabRoster'))} (${warState.members.length})</button>
              <button type="button" id="war-subtab-weights" onclick="window.TACTIKOPS_WAR.setSubtab('weights')" class="mode-tab-btn text-xs ${ui.subtab === 'weights' ? 'is-active' : ''}">${esc(t('war.subtabWeights'))}</button>
            </div>

            <div>
              ${ui.subtab === 'map'
                ? renderMapSubtab(layout, diffObj)
                : ui.subtab === 'roster'
                  ? renderRosterSubtab(layout)
                  : renderWeightsSubtab(layout)}
            </div>
          </div>
        </details>
      </div>

      ${renderActiveModal()}
    `;

    if (ui.active && step === 2) {
      startAnimLoop();
    } else {
      stopAnimLoop();
    }

    if (window.TACTIKOPS_MOTION) {
      window.TACTIKOPS_MOTION.hydrateCounters(root);
      window.TACTIKOPS_MOTION.hydrateRadialGauges(root);
      window.TACTIKOPS_MOTION.hydrateAnimatedBars(root);
    }
  }

  function exportCleanState() {
    return sanitizeState(warState);
  }

  function importCleanState(rawObj) {
    if (!rawObj || typeof rawObj !== 'object') return false;
    warState = sanitizeState(rawObj);
    persistState();
    ui.selectedMemberId = null;
    if (isQaUnlocked()) recomputeAndRender();
    return true;
  }

  function onToggleControls(isOpen) {
    ui.controlsOpen = Boolean(isOpen);
  }

  function setActive(isActive) {
    ui.active = Boolean(isActive);
    if (ui.active) {
      render();
    } else {
      stopAnimLoop();
    }
  }

  function getMiniSummary() {
    const unlocked = isQaUnlocked();
    const layout = unlocked ? (ui.cachedLayout || computeLayout(warState)) : null;
    const ring1 = layout
      ? layout.placements.filter(p => p.ring === 1).slice(0, 12).map(p => ({
          x: p.x,
          y: p.y,
          name: p.member.name,
          role: p.member.role,
          mqs: p.score.mqs,
          att: p.member.trapAttendancePct,
          dist: p.dist
        }))
      : [];
    return {
      unlocked,
      memberCount: warState.members.length,
      avgMqs: layout ? layout.stats.avgMqs : 0,
      ring1Att: layout ? layout.stats.ring1Att : 0,
      trapTimeNote: warState.config.trapTimeNote || '',
      ring1
    };
  }

  function rerender() {
    if (isQaUnlocked()) render();
  }

  return {
    hasQaUrlParam,
    isQaUnlocked,
    exitQaMode,
    render,
    rerender,
    getMiniSummary,
    setActive,
    goToStep,
    setTargetMemberCount,
    toggleMobileSeatsList,
    renameSelectedMember,
    submitQuickRename,
    toggleSimpleBrush,
    runCheckGaps,
    setWarCombatMode,
    toggleWarJoinerHero,
    onWarGarrisonInput,
    onToggleControls,
    loadDemoAlliance,
    clearRoster,
    onAllianceNameInput,
    onTrapTimeNoteInput,
    onJoinerHeroesInput,
    setSubtab,
    setTrapCount,
    setTrapSize,
    setViewMode,
    setShiftFocus,
    setObstacleBrush,
    togglePurpleFlagEnabled,
    setMarkerPreset,
    onMarkerCustomInput,
    clearMarkerPins,
    startClickSwap,
    autoFillGaps,
    clearObstacles,
    onFindSearchInput,
    clearFindSearch,
    selectMemberFromSearch,
    handleCanvasPointerDown,
    handleCanvasPointerMove,
    handleCanvasPointerUp,
    handleCanvasClick,
    saveBaselineLayout,
    applySwapsToBaseline,
    copySwapAnnouncement,
    copyTrapOrdersText,
    exportTrapOrdersBundle,
    togglePinMember,
    deleteMember,
    onWeightChange,
    onLedgerDecayChange,
    resetWeights,
    openMemberModal,
    closeWarModal,
    submitMemberForm,
    confirmMemberDiffSave,
    backToMemberEdit,
    openLedgerModal,
    addLedgerEntry,
    deleteLedgerEntry,
    openCsvModal,
    submitCsvImport,
    exportJsonBackup,
    triggerJsonImport,
    onJsonFileSelected,
    exportPng,
    exportLoopVideo,
    exportCleanState,
    importCleanState,
    // Pure Engine Exports for Automated Node.js Unit Verification
    __engine: {
      RING_CAPACITIES,
      TOTAL_GRID_CAPACITY,
      DEFAULT_ACTIVE_CAPACITY,
      createDefaultState,
      sanitizeState,
      sanitizeMember,
      computeFreshness,
      evaluateLedger,
      normalizeWeights,
      computeRosterScores,
      getGridSpec,
      generateTrapSlots,
      detectGapsAndDisplacements,
      computeLayout,
      computeMinTeleportDiff,
      swapMemberSeatsInState,
      moveMemberToSeatInState,
      setPurpleFlagInState,
      addMarkerPinInState,
      moveMarkerPinInState,
      removeMarkerPinInState,
      buildTrapOrdersText,
      buildNeutralAlliance,
      hasRealRosterData,
      buildDemoAlliance,
      parseCsvRows,
      computeMemberDiff,
      buildSwapAnnouncementText
    }
  };
})();
