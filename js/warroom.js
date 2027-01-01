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
    try {
      if (hasQaUrlParam()) {
        sessionStorage.setItem(QA_SESSION_KEY, '1');
        return true;
      }
      return sessionStorage.getItem(QA_SESSION_KEY) === '1';
    } catch {
      return hasQaUrlParam();
    }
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
      schema: 'tactikops_warroom_v1',
      allianceName: '',
      config: {
        trapCount: 1,       // 1 (default) | 2
        trapSize: 3,        // 3 (3x3 default) | 2 (2x2)
        citySize: 2,        // 2 (2x2)
        shiftFocus: 'all',  // 'all' | '1' | '2'
        viewMode: 'mqs',    // 'mqs' | 'rally' | 'attendance' | 'diff'
        ledgerDecayDays: 14 // 1..90
      },
      weights: { ...DEFAULT_WEIGHTS },
      obstacles: {},        // { "x,y": "mountain" | "banner" | "hq" }
      members: [],
      previousLayout: {}    // { [memberId]: { x, y, trapIndex } }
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
      ledger
    };
  }

  function sanitizeState(raw) {
    const def = createDefaultState();
    if (!raw || typeof raw !== 'object') return def;
    const clean = stripForbiddenKeys(raw);
    const cfgRaw = clean.config || {};
    const decayDays = Math.round(clamp(cfgRaw.ledgerDecayDays ?? 14, 1, 90));
    const config = {
      trapCount: Number(cfgRaw.trapCount) === 2 ? 2 : 1,
      trapSize: Number(cfgRaw.trapSize) === 2 ? 2 : 3,
      citySize: 2,
      shiftFocus: ['all', '1', '2'].includes(String(cfgRaw.shiftFocus)) ? String(cfgRaw.shiftFocus) : 'all',
      viewMode: ['mqs', 'rally', 'attendance', 'diff'].includes(cfgRaw.viewMode) ? cfgRaw.viewMode : 'mqs',
      ledgerDecayDays: decayDays
    };
    const wRaw = clean.weights || {};
    const weights = {
      power: Math.round(clamp(wRaw.power ?? DEFAULT_WEIGHTS.power, 0, 100)),
      build: Math.round(clamp(wRaw.build ?? DEFAULT_WEIGHTS.build, 0, 100)),
      attendance: Math.round(clamp(wRaw.attendance ?? DEFAULT_WEIGHTS.attendance, 0, 100)),
      duelEff: Math.round(clamp(wRaw.duelEff ?? DEFAULT_WEIGHTS.duelEff, 0, 100)),
      freshness: Math.round(clamp(wRaw.freshness ?? DEFAULT_WEIGHTS.freshness, 0, 100))
    };

    const obstacles = {};
    if (clean.obstacles && typeof clean.obstacles === 'object') {
      for (const k of Object.keys(clean.obstacles)) {
        if (/^\d{1,2},\d{1,2}$/.test(k) && ['mountain', 'banner', 'hq'].includes(clean.obstacles[k])) {
          obstacles[k] = clean.obstacles[k];
        }
      }
    }

    const members = Array.isArray(clean.members)
      ? clean.members.slice(0, 120).map(m => sanitizeMember(m, decayDays))
      : [];

    const validIds = new Set(members.map(m => m.id));
    const previousLayout = {};
    if (clean.previousLayout && typeof clean.previousLayout === 'object') {
      for (const mid of Object.keys(clean.previousLayout)) {
        if (!validIds.has(mid)) continue;
        const pos = clean.previousLayout[mid];
        if (pos && Number.isFinite(Number(pos.x)) && Number.isFinite(Number(pos.y))) {
          previousLayout[mid] = {
            x: Math.floor(Number(pos.x)),
            y: Math.floor(Number(pos.y)),
            trapIndex: Number(pos.trapIndex) === 1 ? 1 : 0
          };
        }
      }
    }

    return {
      schema: 'tactikops_warroom_v1',
      allianceName: String(clean.allianceName || '').trim().slice(0, 36),
      config,
      weights,
      obstacles,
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
    controlsOpen: false,
    subtab: 'map',           // 'map' | 'roster' | 'weights'
    obstacleBrush: 'none',   // 'none' | 'mountain' | 'banner' | 'hq'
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
  // 4. TRAP HIVE GEOMETRY & SMART DISTRIBUTION ALGORITHM
  // -------------------------------------------------------------------
  function getGridSpec(config) {
    const trapCount = config.trapCount === 2 ? 2 : 1;
    const trapSize = config.trapSize === 2 ? 2 : 3;
    const citySize = 2;

    if (trapCount === 1) {
      const cols = 22;
      const rows = 22;
      const tx = trapSize === 3 ? 9 : 10;
      const ty = trapSize === 3 ? 9 : 10;
      return {
        cols,
        rows,
        trapCount,
        trapSize,
        citySize,
        traps: [{
          index: 0,
          shift: 0,
          x: tx,
          y: ty,
          size: trapSize,
          cx: tx + trapSize / 2,
          cy: ty + trapSize / 2,
          minX: 0,
          maxX: cols - citySize
        }]
      };
    }

    const cols = 30;
    const rows = 20;
    const t0x = trapSize === 3 ? 6 : 7;
    const t0y = trapSize === 3 ? 8 : 9;
    const t1x = trapSize === 3 ? 21 : 21;
    const t1y = trapSize === 3 ? 8 : 9;

    return {
      cols,
      rows,
      trapCount,
      trapSize,
      citySize,
      traps: [
        {
          index: 0,
          shift: 1,
          x: t0x,
          y: t0y,
          size: trapSize,
          cx: t0x + trapSize / 2,
          cy: t0y + trapSize / 2,
          minX: 0,
          maxX: 13
        },
        {
          index: 1,
          shift: 2,
          x: t1x,
          y: t1y,
          size: trapSize,
          cx: t1x + trapSize / 2,
          cy: t1y + trapSize / 2,
          minX: 15,
          maxX: cols - citySize
        }
      ]
    };
  }

  function buildBlockedSet(gridSpec, obstacles) {
    const blocked = new Set();
    gridSpec.traps.forEach(tr => {
      for (let dx = 0; dx < tr.size; dx++) {
        for (let dy = 0; dy < tr.size; dy++) {
          blocked.add(`${tr.x + dx},${tr.y + dy}`);
        }
      }
    });
    if (obstacles && typeof obstacles === 'object') {
      for (const k of Object.keys(obstacles)) {
        if (obstacles[k]) blocked.add(k);
      }
    }
    return blocked;
  }

  function canPlaceCity(x, y, gridSpec, occupied) {
    if (x < 0 || y < 0 || x + 1 >= gridSpec.cols || y + 1 >= gridSpec.rows) return false;
    for (let dx = 0; dx < 2; dx++) {
      for (let dy = 0; dy < 2; dy++) {
        if (occupied.has(`${x + dx},${y + dy}`)) return false;
      }
    }
    return true;
  }

  function markCityOccupied(x, y, occupied) {
    for (let dx = 0; dx < 2; dx++) {
      for (let dy = 0; dy < 2; dy++) {
        occupied.add(`${x + dx},${y + dy}`);
      }
    }
  }

  function classifyRing(dist) {
    if (dist <= 3.35) return 1;
    if (dist <= 5.85) return 2;
    if (dist <= 8.35) return 3;
    return 4;
  }

  function generateTrapSlots(gridSpec, obstacles, reservedCityAnchors = []) {
    const baseBlocked = buildBlockedSet(gridSpec, obstacles);
    const occupied = new Set(baseBlocked);

    // Reserve valid pinned city coordinates first so candidate slots never collide with them
    const validPinnedMap = new Map();
    reservedCityAnchors.forEach(pin => {
      if (canPlaceCity(pin.x, pin.y, gridSpec, occupied)) {
        markCityOccupied(pin.x, pin.y, occupied);
        validPinnedMap.set(pin.memberId, pin);
      }
    });

    const slotsByTrap = gridSpec.traps.map(() => []);

    gridSpec.traps.forEach(tr => {
      const list = slotsByTrap[tr.index];
      const tx = tr.x;
      const ty = tr.y;

      // Exact Pinwheel Ring-1 Anchors (Zero Overlap, 4-Fold Symmetric Cardinal + Diagonal)
      const ring1Anchors = tr.size === 3
        ? [
            { x: tx, y: ty - 2, cardinal: 'N' },
            { x: tx + 1, y: ty + 3, cardinal: 'S' },
            { x: tx + 3, y: ty, cardinal: 'E' },
            { x: tx - 2, y: ty + 1, cardinal: 'W' },
            { x: tx + 2, y: ty - 2, cardinal: null },
            { x: tx + 3, y: ty + 2, cardinal: null },
            { x: tx - 1, y: ty + 3, cardinal: null },
            { x: tx - 2, y: ty - 1, cardinal: null }
          ]
        : [
            { x: tx, y: ty - 2, cardinal: 'N' },
            { x: tx, y: ty + 2, cardinal: 'S' },
            { x: tx + 2, y: ty, cardinal: 'E' },
            { x: tx - 2, y: ty, cardinal: 'W' },
            { x: tx + 2, y: ty - 2, cardinal: null },
            { x: tx + 2, y: ty + 2, cardinal: null },
            { x: tx - 2, y: ty + 2, cardinal: null },
            { x: tx - 2, y: ty - 2, cardinal: null }
          ];

      ring1Anchors.forEach(a => {
        if (a.x >= tr.minX && a.x <= tr.maxX && canPlaceCity(a.x, a.y, gridSpec, occupied)) {
          markCityOccupied(a.x, a.y, occupied);
          const cx = a.x + 1;
          const cy = a.y + 1;
          const dist = Number(Math.hypot(cx - tr.cx, cy - tr.cy).toFixed(2));
          list.push({
            slotKey: `t${tr.index}_${a.x}_${a.y}`,
            trapIndex: tr.index,
            x: a.x,
            y: a.y,
            cx,
            cy,
            dist,
            ring: 1,
            cardinal: a.cardinal
          });
        }
      });

      // Greedy closest-Euclidean 2x2 packing outward across remaining territory
      const candidates = [];
      for (let x = tr.minX; x <= tr.maxX; x++) {
        for (let y = 0; y <= gridSpec.rows - 2; y++) {
          const cx = x + 1;
          const cy = y + 1;
          const dist = Math.hypot(cx - tr.cx, cy - tr.cy);
          const angle = Math.atan2(cy - tr.cy, cx - tr.cx);
          candidates.push({ x, y, cx, cy, dist, angle });
        }
      }
      candidates.sort((a, b) => (a.dist - b.dist) || (a.angle - b.angle));

      candidates.forEach(c => {
        if (canPlaceCity(c.x, c.y, gridSpec, occupied)) {
          markCityOccupied(c.x, c.y, occupied);
          const dist = Number(c.dist.toFixed(2));
          list.push({
            slotKey: `t${tr.index}_${c.x}_${c.y}`,
            trapIndex: tr.index,
            x: c.x,
            y: c.y,
            cx: c.cx,
            cy: c.cy,
            dist,
            ring: classifyRing(dist),
            cardinal: null
          });
        }
      });

      list.sort((a, b) => (a.dist - b.dist) || (a.y - b.y) || (a.x - b.x));
    });

    return { slotsByTrap, validPinnedMap, baseBlocked };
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

    // Prepare pinned slots requested by pinned members
    const requestedPins = [];
    stateObj.members.forEach(m => {
      if (m.pinned && m.pinnedSlot) {
        const tIdx = cfg.trapCount === 2 ? (m.pinnedSlot.trapIndex === 1 ? 1 : 0) : 0;
        requestedPins.push({
          memberId: m.id,
          x: m.pinnedSlot.x,
          y: m.pinnedSlot.y,
          trapIndex: tIdx
        });
      }
    });

    const { slotsByTrap, validPinnedMap, baseBlocked } = generateTrapSlots(
      gridSpec,
      stateObj.obstacles,
      requestedPins
    );

    const placements = [];
    const placementByMember = {};

    function assign(member, slot, reasonKey, reasonVars) {
      const sc = scoresById[member.id];
      const item = {
        memberId: member.id,
        member,
        score: sc,
        trapIndex: slot.trapIndex,
        x: slot.x,
        y: slot.y,
        cx: slot.cx,
        cy: slot.cy,
        dist: slot.dist,
        ring: slot.ring,
        cardinal: slot.cardinal || null,
        pinnedActive: Boolean(member.pinned),
        reasonKey,
        reasonVars,
        reasonText: t(reasonKey, reasonVars)
      };
      placements.push(item);
      placementByMember[member.id] = item;
    }

    // 1. Place valid pinned members into their locked coordinates
    const placedIds = new Set();
    stateObj.members.forEach(m => {
      const pin = validPinnedMap.get(m.id);
      if (!pin) return;
      const tr = gridSpec.traps[pin.trapIndex] || gridSpec.traps[0];
      const cx = pin.x + 1;
      const cy = pin.y + 1;
      const dist = Number(Math.hypot(cx - tr.cx, cy - tr.cy).toFixed(2));
      assign(m, {
        trapIndex: tr.index,
        x: pin.x,
        y: pin.y,
        cx,
        cy,
        dist,
        ring: classifyRing(dist),
        cardinal: null
      }, 'war.reasonPinned', {
        role: getRoleLabel(m.role),
        att: m.trapAttendancePct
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

    // 2. Distribute per trap: Symmetric Cardinal Rally Leads -> Closest Core Joiners -> Outer Reserves
    gridSpec.traps.forEach(tr => {
      const available = [...slotsByTrap[tr.index]];
      const bucket = trapBuckets[tr.index];

      bucket.leads.sort((a, b) => (scoresById[b.id].mqs - scoresById[a.id].mqs) || (b.powerM - a.powerM));
      bucket.core.sort(sortByQuality);
      bucket.outer.sort((a, b) => sortByQuality(a.member, b.member));

      // Place top Rally Leads symmetrically on N, S, E, W Ring-1 cardinals
      const cardinalOrder = ['N', 'S', 'E', 'W'];
      bucket.leads.forEach((lead, idx) => {
        let slotIdx = -1;
        if (idx < 4) {
          for (const dir of cardinalOrder) {
            const found = available.findIndex(s => s.cardinal === dir);
            if (found >= 0) {
              slotIdx = found;
              break;
            }
          }
        }
        if (slotIdx < 0 && available.length > 0) slotIdx = 0;
        if (slotIdx >= 0) {
          const slot = available.splice(slotIdx, 1)[0];
          assign(lead, slot, 'war.reasonLeadRing1', {
            pow: lead.powerM,
            mqs: scoresById[lead.id].mqs
          });
        }
      });

      // Fill closest Euclidean slots with highest-MQS Active Core Joiners
      bucket.core.forEach(joiner => {
        if (available.length === 0) return;
        const slot = available.shift();
        assign(joiner, slot, 'war.reasonCoreJoiner', {
          ring: slot.ring,
          dist: slot.dist.toFixed(1),
          mqs: scoresById[joiner.id].mqs,
          att: joiner.trapAttendancePct
        });
      });

      // Relegate Reserves / Low-Attendance / Off-Shift to outer rings (Ring >= 3 preferred)
      bucket.outer.forEach(entry => {
        if (available.length === 0) return;
        let slotIdx = available.findIndex(s => s.ring >= 3);
        if (slotIdx < 0) slotIdx = available.length - 1;
        const slot = available.splice(slotIdx, 1)[0];
        const cause = t(entry.causeKey, { att: entry.member.trapAttendancePct });
        assign(entry.member, slot, 'war.reasonReserveOuter', { cause });
      });
    });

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

    return {
      gridSpec,
      baseBlocked,
      scoresById,
      normalizedWeights,
      placements,
      placementByMember,
      stats: { count, avgMqs, ring1Att, staleCount }
    };
  }

  // -------------------------------------------------------------------
  // 5. MIN-TELEPORT DIFF OPTIMIZER (TOP 3–8 SWAP PAIRS)
  // -------------------------------------------------------------------
  function computeMemberPriority(member, scoreObj, cfg) {
    const roleMult = member.role === 'rally_lead' ? 1.32 : (member.role === 'reserve' ? 0.55 : 1.0);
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

    // Build baseline list for unpinned members who exist in previousLayout
    const baseSeats = [];
    stateObj.members.forEach(m => {
      const p = prev[m.id];
      if (!p) return;
      const tIdx = cfg.trapCount === 2 ? (p.trapIndex === 1 ? 1 : 0) : 0;
      const tr = traps[tIdx] || traps[0];
      const cx = p.x + 1;
      const cy = p.y + 1;
      const dist = Math.max(1.5, Number(Math.hypot(cx - tr.cx, cy - tr.cy).toFixed(2)));
      const ring = classifyRing(dist);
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

    // Score all candidate disjoint swaps among unpinned members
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

    // Compute exact aggregate Distance & Ring 1-2 Attendance improvement from applying chosen swaps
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
  // 6. DEMO 20-MEMBER ALLIANCE & CSV PARSER
  // -------------------------------------------------------------------
  function buildDemoAlliance(nowDate = new Date()) {
    const d0 = shiftUtcDateStr(0, nowDate);
    const d2 = shiftUtcDateStr(-2, nowDate);
    const d5 = shiftUtcDateStr(-5, nowDate);
    const d9 = shiftUtcDateStr(-9, nowDate);
    const d16 = shiftUtcDateStr(-16, nowDate);
    const d20 = shiftUtcDateStr(-20, nowDate);

    const rawMembers = [
      // 4 Rally Leads (2 Shift 1, 2 Shift 2)
      { id: 'm01', name: 'أبو فهد | AbuFahd', role: 'rally_lead', powerM: 196.4, marchCap: 205000, troopTier: 'T10', buildQuality: 95, trapAttendancePct: 98, duelEfficiency: 2.15, shift: 1, lastVerified: d0, pinned: true, pinnedSlot: { x: 9, y: 7, trapIndex: 0 }, ledger: [{ id: 'l1', type: 'credit', delta: 4, reason: 'قيادة حشود الفخ 3 أسابيع متتالية', date: d2, expiresDays: 14 }] },
      { id: 'm02', name: 'سلطان | Sultan', role: 'rally_lead', powerM: 182.0, marchCap: 198000, troopTier: 'T10', buildQuality: 91, trapAttendancePct: 94, duelEfficiency: 1.95, shift: 1, lastVerified: d2, pinned: false, ledger: [] },
      { id: 'm03', name: 'Vanguard-K', role: 'rally_lead', powerM: 174.5, marchCap: 192000, troopTier: 'T10', buildQuality: 89, trapAttendancePct: 92, duelEfficiency: 1.88, shift: 2, lastVerified: d0, pinned: false, ledger: [{ id: 'l2', type: 'credit', delta: 3, reason: 'Top SvS rally opener', date: d0, expiresDays: 14 }] },
      { id: 'm04', name: 'صقر الشمال | Saqr', role: 'rally_lead', powerM: 165.2, marchCap: 188000, troopTier: 'T10', buildQuality: 86, trapAttendancePct: 88, duelEfficiency: 1.72, shift: 2, lastVerified: d5, pinned: false, ledger: [] },
      // 13 Joiners (mix of Fresh, Aging, Stale, High & Mid MQS)
      { id: 'm05', name: 'نواف | Nawaf', role: 'joiner', powerM: 148.0, marchCap: 176000, troopTier: 'T10', buildQuality: 85, trapAttendancePct: 96, duelEfficiency: 1.90, shift: 1, lastVerified: d0, pinned: false, ledger: [] },
      { id: 'm06', name: 'Kestrel-07', role: 'joiner', powerM: 141.5, marchCap: 172000, troopTier: 'T9', buildQuality: 82, trapAttendancePct: 93, duelEfficiency: 1.84, shift: 2, lastVerified: d2, pinned: false, ledger: [] },
      { id: 'm07', name: 'بدر | Badr', role: 'joiner', powerM: 136.2, marchCap: 170000, troopTier: 'T9', buildQuality: 80, trapAttendancePct: 91, duelEfficiency: 1.75, shift: 1, lastVerified: d0, pinned: false, ledger: [{ id: 'l3', type: 'credit', delta: 2, reason: 'دعم حشود سريع', date: d2, expiresDays: 14 }] },
      { id: 'm08', name: 'IronPulse', role: 'joiner', powerM: 132.8, marchCap: 168000, troopTier: 'T9', buildQuality: 78, trapAttendancePct: 90, duelEfficiency: 1.68, shift: 2, lastVerified: d2, pinned: false, ledger: [] },
      { id: 'm09', name: 'فيصل | Faisal', role: 'joiner', powerM: 129.0, marchCap: 164000, troopTier: 'T9', buildQuality: 77, trapAttendancePct: 87, duelEfficiency: 1.62, shift: 1, lastVerified: d5, pinned: false, ledger: [] },
      { id: 'm10', name: 'ShadowOps', role: 'joiner', powerM: 124.4, marchCap: 162000, troopTier: 'T9', buildQuality: 76, trapAttendancePct: 85, duelEfficiency: 1.58, shift: 2, lastVerified: d0, pinned: false, ledger: [] },
      { id: 'm11', name: 'راشد | Rashid', role: 'joiner', powerM: 118.5, marchCap: 158000, troopTier: 'T9', buildQuality: 74, trapAttendancePct: 84, duelEfficiency: 1.52, shift: 1, lastVerified: d2, pinned: true, pinnedSlot: { x: 11, y: 7, trapIndex: 0 }, ledger: [] },
      { id: 'm12', name: 'ApexLine', role: 'joiner', powerM: 115.0, marchCap: 155000, troopTier: 'T9', buildQuality: 72, trapAttendancePct: 80, duelEfficiency: 1.46, shift: 2, lastVerified: d5, pinned: false, ledger: [] },
      { id: 'm13', name: 'طلال | Talal', role: 'joiner', powerM: 109.6, marchCap: 152000, troopTier: 'T9', buildQuality: 70, trapAttendancePct: 76, duelEfficiency: 1.40, shift: 1, lastVerified: d9, pinned: false, ledger: [] },
      { id: 'm14', name: 'Cobalt-9', role: 'joiner', powerM: 104.2, marchCap: 148000, troopTier: 'T9', buildQuality: 68, trapAttendancePct: 72, duelEfficiency: 1.32, shift: 2, lastVerified: d9, pinned: false, ledger: [] },
      { id: 'm15', name: 'ماجد | Majed', role: 'joiner', powerM: 98.5, marchCap: 144000, troopTier: 'T8', buildQuality: 65, trapAttendancePct: 68, duelEfficiency: 1.24, shift: 1, lastVerified: d5, pinned: false, ledger: [] },
      { id: 'm16', name: 'RiftWalker', role: 'joiner', powerM: 94.0, marchCap: 140000, troopTier: 'T8', buildQuality: 62, trapAttendancePct: 62, duelEfficiency: 1.15, shift: 2, lastVerified: d16, pinned: false, ledger: [{ id: 'l4', type: 'debit', delta: 3, reason: 'تأخر متكرر عن انضمام الحشد', date: d5, expiresDays: 14 }] },
      { id: 'm17', name: 'خالد | Khalid', role: 'joiner', powerM: 89.2, marchCap: 136000, troopTier: 'T8', buildQuality: 60, trapAttendancePct: 55, duelEfficiency: 1.05, shift: 1, lastVerified: d16, pinned: false, ledger: [] },
      // 3 Reserves / Low attendance (should relegate to Outer Rings)
      { id: 'm18', name: 'DriftZero', role: 'joiner', powerM: 86.0, marchCap: 132000, troopTier: 'T8', buildQuality: 56, trapAttendancePct: 38, duelEfficiency: 0.90, shift: 2, lastVerified: d16, pinned: false, ledger: [{ id: 'l5', type: 'debit', delta: 4, reason: 'غياب 3 فخوخ متتالية', date: d2, expiresDays: 14 }] },
      { id: 'm19', name: 'عمر | Omar', role: 'reserve', powerM: 81.4, marchCap: 128000, troopTier: 'T8', buildQuality: 54, trapAttendancePct: 32, duelEfficiency: 0.82, shift: 1, lastVerified: d20, pinned: false, ledger: [] },
      { id: 'm20', name: 'Outpost-R', role: 'reserve', powerM: 76.0, marchCap: 122000, troopTier: 'T8', buildQuality: 50, trapAttendancePct: 25, duelEfficiency: 0.75, shift: 2, lastVerified: d20, pinned: false, ledger: [] }
    ];

    const stateObj = createDefaultState();
    stateObj.allianceName = getLang() === 'en' ? '[OPS] Vanguard' : '[KSA] صقور المنارة';
    stateObj.obstacles = {
      '6,6': 'mountain',
      '15,6': 'banner',
      '14,14': 'hq'
    };
    stateObj.members = rawMembers.map(m => sanitizeMember(m, 14));

    // Compute optimal layout first, then create a realistic slightly scrambled previousLayout
    // (swapping 5 outer/low-attendance members into inner slots so Min-Teleport Diff finds 5 crisp swaps!)
    const opt = computeLayout(stateObj, nowDate);
    const prev = {};
    opt.placements.forEach(p => {
      prev[p.memberId] = { x: p.x, y: p.y, trapIndex: p.trapIndex };
    });

    const scramblePairs = [
      ['m02', 'm19'],
      ['m03', 'm20'],
      ['m05', 'm18'],
      ['m06', 'm17'],
      ['m07', 'm16']
    ];
    scramblePairs.forEach(([idA, idB]) => {
      if (prev[idA] && prev[idB]) {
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
  function truncateText(ctx, str, maxW) {
    const s = String(str || '');
    if (ctx.measureText(s).width <= maxW) return s;
    let out = s;
    while (out.length > 2 && ctx.measureText(`${out}.`).width > maxW) {
      out = out.slice(0, -1);
    }
    return `${out}.`;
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
    const { gridSpec, placements } = layout;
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

    // Subtle Grid Lines
    ctx.strokeStyle = 'rgba(255,255,255,0.045)';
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

    // Subtle Concentric Ring Guides + Ring Labels (R1, R2, R3)
    gridSpec.traps.forEach(tr => {
      const tcx = ox + tr.cx * tile;
      const tcy = oy + tr.cy * tile;
      [3.35, 5.85, 8.35].forEach((radTiles, rIdx) => {
        const radPx = radTiles * tile;
        ctx.save();
        ctx.beginPath();
        ctx.rect(ox, oy, mapW, mapH);
        ctx.clip();
        ctx.strokeStyle = rIdx === 0 ? 'rgba(255,107,26,0.22)' : 'rgba(148,163,184,0.11)';
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.arc(tcx, tcy, radPx, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        if (tile >= 16) {
          ctx.fillStyle = rIdx === 0 ? 'rgba(255,176,103,0.75)' : 'rgba(138,145,158,0.65)';
          ctx.font = `700 ${Math.max(9, Math.floor(tile * 0.34))}px "JetBrains Mono", monospace`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(`R${rIdx + 1}`, tcx, Math.max(oy + 10, tcy - radPx + 8));
        }
        ctx.restore();
      });

      // Calm Circular Amber Radar Sweep over Trap Hive (Matte 1% Amber, Zero Glow)
      const sweepRadius = 8.4 * tile;
      const sweepAngle = (phase * 0.65) % (Math.PI * 2);
      const sweepSpan = 0.42;
      ctx.save();
      ctx.beginPath();
      ctx.rect(ox, oy, mapW, mapH);
      ctx.clip();
      ctx.beginPath();
      ctx.moveTo(tcx, tcy);
      ctx.arc(tcx, tcy, sweepRadius, sweepAngle - sweepSpan, sweepAngle);
      ctx.closePath();
      ctx.fillStyle = 'rgba(255, 107, 26, 0.048)';
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(tcx, tcy);
      ctx.lineTo(tcx + Math.cos(sweepAngle) * sweepRadius, tcy + Math.sin(sweepAngle) * sweepRadius);
      ctx.strokeStyle = 'rgba(255, 176, 103, 0.28)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.restore();
    });

    // Obstacles (Mountain / Banner / HQ — Pure Matte Geometric Symbols)
    for (const key of Object.keys(warState.obstacles)) {
      const kind = warState.obstacles[key];
      const [kx, ky] = key.split(',').map(Number);
      if (kx < 0 || ky < 0 || kx >= gridSpec.cols || ky >= gridSpec.rows) continue;
      const px = ox + kx * tile;
      const py = oy + ky * tile;

      ctx.fillStyle = '#181C23';
      ctx.fillRect(px + 1, py + 1, tile - 2, tile - 2);
      ctx.strokeStyle = '#64748B';
      ctx.lineWidth = 1;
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

    // Matte Flow Lines (Calm Animated Movement Paths from Cities to Trap)
    placements.forEach(p => {
      const tr = gridSpec.traps[p.trapIndex] || gridSpec.traps[0];
      const sx = ox + p.cx * tile;
      const sy = oy + p.cy * tile;
      const tx = ox + tr.cx * tile;
      const ty = oy + tr.cy * tile;

      const isSel = selectedId && p.memberId === selectedId;
      const isLead = p.member.role === 'rally_lead';
      const speed = 36 / Math.max(2.0, p.dist); // closer bases pulse faster

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(tx, ty);
      ctx.strokeStyle = isSel
        ? 'rgba(255,107,26,0.75)'
        : isLead
          ? 'rgba(255,107,26,0.34)'
          : p.ring <= 2
            ? 'rgba(180,186,197,0.19)'
            : 'rgba(138,145,158,0.10)';
      ctx.lineWidth = isSel ? 1.8 : (isLead ? 1.3 : 1);
      ctx.setLineDash([5, 6]);
      ctx.lineDashOffset = -(phase * speed);
      ctx.stroke();
      ctx.setLineDash([]);

      // Dual-tick matte march pulse packets along path
      const baseProg = ((phase * speed * 0.018) + (p.x * 0.17 + p.y * 0.11)) % 1;
      const dx = sx + (tx - sx) * baseProg;
      const dy = sy + (ty - sy) * baseProg;
      ctx.fillStyle = isSel || isLead ? '#FF6B1A' : 'rgba(180,186,197,0.48)';
      ctx.fillRect(dx - 1.75, dy - 1.75, 3.5, 3.5);
      if (isLead || isSel) {
        const p2 = (baseProg + 0.5) % 1;
        ctx.fillStyle = 'rgba(255, 176, 103, 0.65)';
        ctx.fillRect(sx + (tx - sx) * p2 - 1.25, sy + (ty - sy) * p2 - 1.25, 2.5, 2.5);
      }
      ctx.restore();
    });

    // Traps (Center Anchor(s))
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

      // Sharp inner tactical diamond
      const mcx = px + pw / 2;
      const mcy = py + ph / 2;
      const dRad = Math.min(pw, ph) * 0.28;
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
      ctx.font = `700 ${Math.max(10, Math.floor(tile * 0.42))}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const label = gridSpec.trapCount === 2 ? `T${tr.index + 1}` : 'TRAP';
      ctx.fillText(label, mcx, mcy);
      ctx.restore();
    });

    // City Blocks (2x2 Member Bases)
    placements.forEach(p => {
      const px = ox + p.x * tile;
      const py = oy + p.y * tile;
      const cw = tile * 2;
      const ch = tile * 2;
      const isSel = selectedId && p.memberId === selectedId;
      const swapInfo = diffObj && diffObj.swapByMemberId ? diffObj.swapByMemberId[p.memberId] : null;
      const pal = getCityPalette(p, viewMode, isSel, swapInfo);

      ctx.fillStyle = pal.fill;
      ctx.fillRect(px + 1.5, py + 1.5, cw - 3, ch - 3);
      ctx.strokeStyle = pal.border;
      ctx.lineWidth = pal.lineWidth;
      ctx.strokeRect(px + 1.5, py + 1.5, cw - 3, ch - 3);

      // Pin corner notch indicator
      if (p.pinnedActive) {
        ctx.fillStyle = '#FF6B1A';
        ctx.beginPath();
        ctx.moveTo(px + 1.5, py + 1.5);
        ctx.lineTo(px + 10, py + 1.5);
        ctx.lineTo(px + 1.5, py + 10);
        ctx.closePath();
        ctx.fill();
      }

      // Metric value line + short name
      const metricStr = viewMode === 'rally'
        ? `${p.member.powerM}M`
        : viewMode === 'attendance'
          ? `${p.member.trapAttendancePct}%`
          : `${p.score.mqs}`;

      const nameSize = Math.max(8, Math.floor(tile * 0.36));
      const numSize = Math.max(9, Math.floor(tile * 0.44));

      ctx.save();
      ctx.direction = 'ltr';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = pal.badge;
      ctx.font = `700 ${numSize}px "JetBrains Mono", monospace`;
      ctx.fillText(metricStr, px + cw / 2, py + ch * 0.38);

      ctx.fillStyle = pal.text;
      ctx.font = `600 ${nameSize}px "IBM Plex Sans Arabic", "Cairo", sans-serif`;
      const shortName = p.member.name.split('|')[0].trim();
      ctx.fillText(truncateText(ctx, shortName, cw - 6), px + cw / 2, py + ch * 0.72);
      ctx.restore();

      // Target Reticle on Selected Member ("Find Your Spot")
      if (isSel) {
        const b = Math.max(5, Math.floor(tile * 0.35));
        ctx.strokeStyle = '#FF6B1A';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(px - 3, py - 3 + b); ctx.lineTo(px - 3, py - 3); ctx.lineTo(px - 3 + b, py - 3);
        ctx.moveTo(px + cw + 3 - b, py - 3); ctx.lineTo(px + cw + 3, py - 3); ctx.lineTo(px + cw + 3, py - 3 + b);
        ctx.moveTo(px - 3, py + ch + 3 - b); ctx.lineTo(px - 3, py + ch + 3); ctx.lineTo(px - 3 + b, py + ch + 3);
        ctx.moveTo(px + cw + 3 - b, py + ch + 3); ctx.lineTo(px + cw + 3, py + ch + 3); ctx.lineTo(px + cw + 3, py + ch + 3 - b);
        ctx.stroke();
      }
    });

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

        // Swap index pill at midpoint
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
    if (!canvas || !ui.active || ui.subtab !== 'map') {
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
    const aspect = warState.config.trapCount === 2 ? (20 / 30) : 0.92;
    const cssH = Math.max(300, Math.min(620, Math.round(cssW * aspect)));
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
    if (!ui.active || ui.subtab !== 'map') return;
    ui.lastFrameTs = performance.now();
    ui.rafId = window.requestAnimationFrame(renderLiveCanvasFrame);
  }

  function stopAnimLoop() {
    if (ui.rafId !== null) {
      window.cancelAnimationFrame(ui.rafId);
      ui.rafId = null;
    }
  }

  function handleCanvasClick(event) {
    const canvas = document.getElementById('war-hive-canvas');
    if (!canvas || !lastCanvasGeom || !ui.cachedLayout) return;
    const rect = canvas.getBoundingClientRect();
    const cx = event.clientX - rect.left;
    const cy = event.clientY - rect.top;
    const { ox, oy, tile } = lastCanvasGeom;
    const gx = Math.floor((cx - ox) / tile);
    const gy = Math.floor((cy - oy) / tile);
    const { gridSpec, placements } = ui.cachedLayout;
    if (gx < 0 || gy < 0 || gx >= gridSpec.cols || gy >= gridSpec.rows) return;

    // Obstacle Brush Mode
    if (ui.obstacleBrush !== 'none') {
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

    // Inspect / Select Member Seat
    const hit = placements.find(p => gx >= p.x && gx <= p.x + 1 && gy >= p.y && gy <= p.y + 1);
    if (hit) {
      ui.selectedMemberId = hit.memberId;
      ui.searchQuery = hit.member.name;
      render();
    }
  }

  // Dedicated Share-Ready Export Canvas Renderer (Used for High-Res PNG & 7s Loop Video)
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
    ctx.fillRect(36, 38, W - 72, 74);
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(36, 38, W - 72, 74);

    const alliance = warState.allianceName || (isAr ? 'غرفة عمليات التحالف' : 'ALLIANCE WAR ROOM');
    const modeMap = {
      mqs: t('war.viewMqs'),
      rally: t('war.viewRally'),
      attendance: t('war.viewAttendance'),
      diff: t('war.viewDiff')
    };
    const trapLabel = warState.config.trapCount === 2 ? t('war.trapDual') : t('war.trapSingle');

    ctx.save();
    ctx.direction = isAr ? 'rtl' : 'ltr';
    ctx.textAlign = isAr ? 'right' : 'left';
    const hx = isAr ? W - 56 : 56;
    ctx.fillStyle = '#EAECEF';
    ctx.font = '800 28px "Cairo", "IBM Plex Sans Arabic", sans-serif';
    ctx.fillText(truncateText(ctx, `${alliance}  —  ${t('war.subtabMap')}`, W - 420), hx, 74);

    ctx.fillStyle = '#FFB067';
    ctx.font = '600 16px "IBM Plex Sans Arabic", "JetBrains Mono", sans-serif';
    ctx.fillText(`${trapLabel} (${warState.config.trapSize}x${warState.config.trapSize})  •  ${modeMap[warState.config.viewMode]}  •  ${getUtcDateStr()} UTC`, hx, 99);
    ctx.restore();

    // Map Panel (left) + Legend & Ring-1 Leaders Panel (right)
    const sideW = 360;
    const mapAreaX = 36;
    const mapAreaY = 128;
    const mapAreaW = W - sideW - 90;
    const mapAreaH = H - 196;

    drawTrapMapScene(ctx, mapAreaX, mapAreaY, mapAreaW, mapAreaH, layout, diffObj, phase);

    const sideX = mapAreaX + mapAreaW + 18;
    const sideY = mapAreaY;
    ctx.fillStyle = '#0B0D10';
    ctx.fillRect(sideX, sideY, sideW, mapAreaH);
    ctx.strokeStyle = 'rgba(255,255,255,0.09)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(sideX, sideY, sideW, mapAreaH);

    // Legend swatches
    const legendItems = [
      { color: '#FF6B1A', label: t('war.legendTrap') },
      { color: '#FFB067', label: t('war.legendLead') },
      { color: '#CBD5E1', label: t('war.legendHigh') },
      { color: '#64748B', label: t('war.legendMid') },
      { color: '#334155', label: t('war.legendLow') },
      { color: '#94A3B8', label: t('war.legendObs') }
    ];
    let ly = sideY + 26;
    ctx.save();
    ctx.direction = isAr ? 'rtl' : 'ltr';
    ctx.textAlign = isAr ? 'right' : 'left';
    const lx = isAr ? sideX + sideW - 20 : sideX + 20;

    ctx.fillStyle = '#EAECEF';
    ctx.font = '800 18px "Cairo", "IBM Plex Sans Arabic", sans-serif';
    ctx.fillText(isAr ? 'مفتاح الألوان (90/9/1)' : 'COLOR KEY (90/9/1)', lx, ly);
    ly += 24;

    legendItems.forEach((item, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const ix = sideX + 18 + col * 166;
      const iy = ly + row * 28;
      ctx.fillStyle = item.color;
      ctx.fillRect(ix, iy - 6, 12, 12);
      ctx.direction = 'ltr';
      ctx.textAlign = 'left';
      ctx.fillStyle = '#B4BAC5';
      ctx.font = '600 13px "IBM Plex Sans Arabic", sans-serif';
      ctx.fillText(truncateText(ctx, item.label, 140), ix + 20, iy + 4);
    });
    ctx.restore();

    // Ring-1 Leaders & Core Roster
    let ry = ly + 104;
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.beginPath();
    ctx.moveTo(sideX + 16, ry - 14);
    ctx.lineTo(sideX + sideW - 16, ry - 14);
    ctx.stroke();

    ctx.save();
    ctx.direction = isAr ? 'rtl' : 'ltr';
    ctx.textAlign = isAr ? 'right' : 'left';
    ctx.fillStyle = '#FFB067';
    ctx.font = '800 17px "Cairo", "IBM Plex Sans Arabic", sans-serif';
    ctx.fillText(isAr ? 'قادة الحلقة الأولى (Ring 1)' : 'RING 1 LEADERS & CORE', lx, ry);
    ctx.restore();
    ry += 26;

    const ring1List = layout.placements
      .filter(p => p.ring === 1)
      .sort((a, b) => (a.member.role === 'rally_lead' ? -1 : 1) - (b.member.role === 'rally_lead' ? -1 : 1) || b.score.mqs - a.score.mqs)
      .slice(0, 12);

    ring1List.forEach(p => {
      if (ry > sideY + mapAreaH - 36) return;
      ctx.fillStyle = p.member.role === 'rally_lead' ? '#1A130D' : '#12151A';
      ctx.fillRect(sideX + 16, ry - 14, sideW - 32, 32);
      ctx.strokeStyle = p.member.role === 'rally_lead' ? 'rgba(255,107,26,0.55)' : 'rgba(255,255,255,0.07)';
      ctx.lineWidth = 1;
      ctx.strokeRect(sideX + 16, ry - 14, sideW - 32, 32);

      ctx.save();
      ctx.direction = 'ltr';
      ctx.textAlign = 'left';
      ctx.fillStyle = '#EAECEF';
      ctx.font = '700 13px "IBM Plex Sans Arabic", sans-serif';
      const labelName = truncateText(ctx, p.member.name.split('|')[0].trim(), 165);
      ctx.fillText(labelName, sideX + 26, ry + 6);

      ctx.textAlign = 'right';
      ctx.fillStyle = p.member.role === 'rally_lead' ? '#FFB067' : '#94A3B8';
      ctx.font = '700 12px "JetBrains Mono", monospace';
      ctx.fillText(`(${p.x},${p.y}) MQS ${p.score.mqs}`, sideX + sideW - 24, ry + 6);
      ctx.restore();
      ry += 38;
    });

    // Subtle Footer Signature Watermark
    ctx.save();
    ctx.direction = 'ltr';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#8A919E';
    ctx.font = '700 15px "JetBrains Mono", monospace';
    ctx.fillText('TACTIKOPS  •  tactikops.pages.dev', 36, H - 36);

    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(255,176,103,0.78)';
    ctx.font = '600 13px "JetBrains Mono", monospace';
    ctx.fillText(`AVG MQS ${layout.stats.avgMqs}/100  •  R1 ATT ${layout.stats.ring1Att}%`, W - 36, H - 36);
    ctx.restore();
  }

  async function exportPng() {
    try {
      if (document.fonts && document.fonts.ready) await document.fonts.ready;
    } catch {}
    const layout = ui.cachedLayout || computeLayout(warState);
    const diffObj = ui.cachedDiff || computeMinTeleportDiff(warState, layout);
    const expCanvas = document.createElement('canvas');
    expCanvas.width = 1480;
    expCanvas.height = 980;
    const ctx = expCanvas.getContext('2d');
    if (!ctx) return;

    renderExportFrame(ctx, expCanvas.width, expCanvas.height, layout, diffObj, ui.animPhase);
    const url = expCanvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = 'tactikops-trap-hive-map.png';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    if (typeof window.showToast === 'function') window.showToast(t('war.pngDownloaded'), 'success');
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

  function loadDemoAlliance() {
    warState = buildDemoAlliance();
    persistState();
    ui.selectedMemberId = null;
    ui.searchQuery = '';
    recomputeAndRender();
    if (typeof window.showToast === 'function') window.showToast(t('war.demoLoadedToast'), 'success');
  }

  function clearRoster() {
    warState = createDefaultState();
    persistState();
    ui.selectedMemberId = null;
    ui.searchQuery = '';
    recomputeAndRender();
    if (typeof window.showToast === 'function') window.showToast(t('war.rosterClearedToast'), 'info');
  }

  function onAllianceNameInput(val) {
    warState.allianceName = String(val || '').slice(0, 36);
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

  function setTrapSize(sz) {
    warState.config.trapSize = Number(sz) === 2 ? 2 : 3;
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
    if (!['none', 'mountain', 'banner', 'hq'].includes(brush)) return;
    ui.obstacleBrush = brush;
    render();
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
      if (ui.rafId === null && ui.active && ui.subtab === 'map') {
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

    // Adding new member directly
    warState.members.push(draft);
    persistState();
    ui.modal = null;
    ui.memberDraft = null;
    recomputeAndRender();
    if (typeof window.showToast === 'function') window.showToast(t('war.memberSavedToast'), 'success');
  }

  function confirmMemberDiffSave() {
    if (!ui.editingMemberId || !ui.memberDraft) return;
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
    const rows = parseCsvRows(raw, warState.config.ledgerDecayDays);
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
    const obsCount = Object.keys(warState.obstacles).length;
    return `
      <div class="space-y-4">
        <!-- Map Control Grid -->
        <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div class="war-ctrl-box space-y-2">
            <span class="text-[11px] font-bold text-muted block">${esc(t('war.trapCountLabel'))} &amp; ${esc(t('war.trapSizeLabel'))}</span>
            <div class="flex flex-wrap gap-1.5">
              <button type="button" id="war-trap-1" onclick="window.TACTIKOPS_WAR.setTrapCount(1)" class="war-chip ${cfg.trapCount === 1 ? 'is-active' : ''}">${esc(t('war.trapSingle'))}</button>
              <button type="button" id="war-trap-2" onclick="window.TACTIKOPS_WAR.setTrapCount(2)" class="war-chip ${cfg.trapCount === 2 ? 'is-active' : ''}">${esc(t('war.trapDual'))}</button>
              <button type="button" onclick="window.TACTIKOPS_WAR.setTrapSize(3)" class="war-chip mono-num ${cfg.trapSize === 3 ? 'is-active' : ''}">3×3</button>
              <button type="button" onclick="window.TACTIKOPS_WAR.setTrapSize(2)" class="war-chip mono-num ${cfg.trapSize === 2 ? 'is-active' : ''}">2×2</button>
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

        <!-- Obstacle Brush Row -->
        <div class="war-ctrl-box flex flex-wrap items-center justify-between gap-2">
          <div class="flex flex-wrap items-center gap-1.5">
            <span class="text-[11px] font-bold text-muted">${esc(t('war.obstacleLabel'))}:</span>
            <button type="button" onclick="window.TACTIKOPS_WAR.setObstacleBrush('none')" class="war-chip ${ui.obstacleBrush === 'none' ? 'is-active' : ''}">${esc(t('war.obsNone'))}</button>
            <button type="button" id="war-obs-mountain" onclick="window.TACTIKOPS_WAR.setObstacleBrush('mountain')" class="war-chip ${ui.obstacleBrush === 'mountain' ? 'is-active' : ''}">${esc(t('war.obsMountain'))}</button>
            <button type="button" onclick="window.TACTIKOPS_WAR.setObstacleBrush('banner')" class="war-chip ${ui.obstacleBrush === 'banner' ? 'is-active' : ''}">${esc(t('war.obsBanner'))}</button>
            <button type="button" onclick="window.TACTIKOPS_WAR.setObstacleBrush('hq')" class="war-chip ${ui.obstacleBrush === 'hq' ? 'is-active' : ''}">${esc(t('war.obsHq'))}</button>
          </div>
          ${obsCount > 0 ? `<button type="button" onclick="window.TACTIKOPS_WAR.clearObstacles()" class="plan-action-btn is-danger text-[11px]">${esc(t('war.obsClear'))} (${obsCount})</button>` : ''}
        </div>

        <!-- Find Your Spot -->
        ${renderFindCard(layout, diffObj)}

        <!-- Legend Strip + Video Loop / Baseline -->
        <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted">
          <div class="flex flex-wrap items-center gap-3">
            <span class="inline-flex items-center gap-1.5"><span class="war-swatch" style="background:#FF6B1A"></span>${esc(t('war.legendTrap'))}</span>
            <span class="inline-flex items-center gap-1.5"><span class="war-swatch" style="background:#FFB067"></span>${esc(t('war.legendLead'))}</span>
            <span class="inline-flex items-center gap-1.5"><span class="war-swatch" style="background:#CBD5E1"></span>${esc(t('war.legendHigh'))}</span>
            <span class="inline-flex items-center gap-1.5"><span class="war-swatch" style="background:#64748B"></span>${esc(t('war.legendMid'))}</span>
            <span class="inline-flex items-center gap-1.5"><span class="war-swatch" style="background:#181C23;border:1px solid #64748B"></span>${esc(t('war.legendObs'))}</span>
          </div>
          <div class="flex flex-wrap items-center gap-1.5">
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
                    <span class="mono-num text-lg font-extrabold ${sc.mqs >= 80 ? 'text-accent-2' : 'text-[#EAECEF]'}">${sc.mqs}</span>
                    <span class="mono-num text-[10px] text-muted block">/100 MQS</span>
                  </div>
                </div>
              </div>

              <div class="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-2 border-t border-white/[0.06] text-[11px] mono-num">
                <div><span class="text-muted block">${esc(t('war.wPower'))}</span><strong class="text-[#EAECEF]">${m.powerM}M</strong></div>
                <div><span class="text-muted block">${esc(t('war.fMarchCap'))}</span><strong class="text-[#EAECEF]">${fmtNum(m.marchCap)}</strong></div>
                <div><span class="text-muted block">${esc(t('war.fBuild'))}</span><strong class="text-[#EAECEF]">${m.buildQuality}/100</strong></div>
                <div><span class="text-muted block">${esc(t('war.fAttendance'))}</span><strong class="${m.trapAttendancePct < 50 ? 'text-[#F87171]' : 'text-[#EAECEF]'}">${m.trapAttendancePct}%</strong></div>
                <div><span class="text-muted block">${esc(t('war.findSeatLabel'))}</span><strong class="text-accent-2">R${p.ring} (${p.x},${p.y})</strong></div>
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
              <span class="text-muted">MQS</span>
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

  function renderMqsRadialSpotlight(layout, diffObj) {
    if (!layout || !layout.placements || layout.placements.length === 0) return '';
    const sel = ui.selectedMemberId ? layout.placementByMember[ui.selectedMemberId] : null;
    if (!sel) {
      return `
        <div class="war-mqs-spotlight justify-between">
          <span class="text-xs text-muted">${esc(t('visual.warSpotlightHint'))}</span>
          <span class="mono-num text-[11px] font-bold text-accent-2">MQS 0–100</span>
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
      { label: 'VS', val: sc.components.duelEff },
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
            <span class="mono-num text-[9.5px] text-muted">MQS</span>
          </div>
        </div>

        <div class="flex-1 min-w-0 space-y-2">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="flex flex-wrap items-center gap-1.5 min-w-0">
              <strong class="text-sm font-extrabold text-[#EAECEF] truncate">${esc(m.name)}</strong>
              <span class="cal-status-badge ${m.role === 'rally_lead' ? 'is-calibrated' : ''}">${esc(getRoleLabel(m.role))}</span>
              ${renderFreshnessBadge(sc.freshness)}
            </div>
            <span class="mono-num text-[11px] font-bold text-accent-2">${esc(t('visual.warSpotlightRing', { ring: sel.ring, x: sel.x, y: sel.y }))}</span>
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

  function render() {
    const root = document.getElementById('war-root');
    if (!root) return;

    if (!isQaUnlocked()) {
      stopAnimLoop();
      root.innerHTML = '';
      return;
    }

    const layout = computeLayout(warState);
    const diffObj = computeMinTeleportDiff(warState, layout);
    ui.cachedLayout = layout;
    ui.cachedDiff = diffObj;

    root.innerHTML = `
      <div class="tool-progress-track" aria-hidden="true">
        <div class="tool-progress-fill" style="width: 100%"></div>
      </div>

      <!-- Owner QA Preview Banner (?lab=war only) -->
      <div class="qa-preview-bar">
        <span class="flex items-center gap-2">
          <span class="decision-dot is-spend" aria-hidden="true"></span>
          <strong class="text-[#EAECEF]">${esc(t('war.qaBannerLabel'))}</strong>
        </span>
        <button type="button" id="war-qa-exit-btn" onclick="window.TACTIKOPS_WAR.exitQaMode()" class="qa-exit-btn">
          ${esc(t('war.qaExitBtn'))}
        </button>
      </div>

      <div class="p-4 sm:p-6 space-y-4">
        <!-- Minimal Header + Big MQS Number -->
        <div class="flex flex-wrap items-center justify-between gap-2">
          <h2 class="font-display text-lg sm:text-xl font-extrabold text-[#EAECEF]">${esc(t('war.title'))}</h2>
          <div class="flex items-center gap-2 mono-num text-xs">
            <span class="text-muted">${layout.stats.count}</span>
            <span class="text-white/20">•</span>
            <strong class="text-base font-extrabold text-accent-2">MQS <span data-roll-key="war-avg-mqs" data-roll-val="${layout.stats.avgMqs}">${layout.stats.avgMqs}</span>/100</strong>
          </div>
        </div>

        <!-- Visual Centerpiece: 60fps HTML5 Trap Hive Map -->
        <div class="war-canvas-wrap">
          <canvas id="war-hive-canvas" onclick="window.TACTIKOPS_WAR.handleCanvasClick(event)"></canvas>
        </div>

        <!-- Animated Radial SVG MQS Gauge (0-100) for Selected Member -->
        ${renderMqsRadialSpotlight(layout, diffObj)}

        <!-- Single Primary Action -->
        ${warState.members.length === 0 ? `
          <button type="button" id="war-load-demo-btn" onclick="window.TACTIKOPS_WAR.loadDemoAlliance()" class="btn-molten w-full py-3 px-5 text-sm sm:text-base">
            ${esc(t('war.loadDemoBtn'))}
          </button>
        ` : `
          <button type="button" id="war-export-png-btn" onclick="window.TACTIKOPS_WAR.exportPng()" class="btn-molten w-full py-3 px-5 text-sm sm:text-base">
            ${esc(t('war.exportPngBtn'))}
          </button>
        `}

        <!-- Progressive Disclosure Drawer: Roster, Weights, Map Controls, Diff, CSV/JSON -->
        <details id="war-controls-drawer" class="adv-drawer controls-drawer" ${ui.controlsOpen ? 'open' : ''} ontoggle="window.TACTIKOPS_WAR.onToggleControls(this.open)">
          <summary>
            <span>${esc(t('spatial.controlsLabel'))}</span>
            <span class="flex items-center gap-2 text-xs text-muted">
              <span class="mono-num text-[11px] text-accent-2">${layout.stats.count} • R1 ${layout.stats.ring1Att}%</span>
              <svg class="w-4 h-4 adv-chevron" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                <path d="M5 7.5L10 12.5L15 7.5" stroke-linecap="square" />
              </svg>
            </span>
          </summary>
          <div class="adv-drawer-body space-y-4">
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div class="pro-privacy-line text-xs text-[#B4BAC5] flex-1">
                <span>${esc(t('war.privacyBadge'))}</span>
              </div>
              <div class="w-full sm:w-48 shrink-0">
                <input type="text" maxlength="36" value="${esc(warState.allianceName)}" placeholder="${esc(t('war.allianceNamePh'))}" oninput="window.TACTIKOPS_WAR.onAllianceNameInput(this.value)" aria-label="${esc(t('war.allianceNameLabel'))}" class="tactik-input w-full px-3 py-1.5 text-xs font-bold" />
              </div>
            </div>

            <!-- Quick Action Bar -->
            <div class="flex flex-wrap items-center gap-2">
              ${warState.members.length > 0 ? `
                <button type="button" id="war-load-demo-btn" onclick="window.TACTIKOPS_WAR.loadDemoAlliance()" class="decision-action-btn">
                  ${esc(t('war.loadDemoBtn'))}
                </button>
              ` : ''}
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
              ${warState.members.length > 0 ? `<button type="button" onclick="window.TACTIKOPS_WAR.clearRoster()" class="plan-action-btn is-danger">${esc(t('war.resetWarBtn'))}</button>` : ''}
            </div>

            <!-- KPI Strip -->
            <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <div class="pro-metric-cell">
                <span class="pro-metric-label">${esc(t('war.kpiMembers'))}</span>
                <strong class="pro-metric-val mono-num">${layout.stats.count}</strong>
              </div>
              <div class="pro-metric-cell">
                <span class="pro-metric-label">${esc(t('war.kpiAvgMqs'))}</span>
                <strong class="pro-metric-val mono-num text-accent-2">${layout.stats.avgMqs}/100</strong>
              </div>
              <div class="pro-metric-cell">
                <span class="pro-metric-label">${esc(t('war.kpiRing1Att'))}</span>
                <strong class="pro-metric-val mono-num">${layout.stats.ring1Att}%</strong>
              </div>
              <div class="pro-metric-cell">
                <span class="pro-metric-label">${esc(t('war.kpiStaleCount'))}</span>
                <strong class="pro-metric-val mono-num ${layout.stats.staleCount > 0 ? 'text-[#F87171]' : 'text-[#34D399]'}">${layout.stats.staleCount}</strong>
              </div>
            </div>

            <!-- Sub-Tab Switcher -->
            <div class="grid grid-cols-3 gap-1.5">
              <button type="button" id="war-subtab-map" onclick="window.TACTIKOPS_WAR.setSubtab('map')" class="mode-tab-btn text-xs ${ui.subtab === 'map' ? 'is-active' : ''}">${esc(t('war.subtabMap'))}</button>
              <button type="button" id="war-subtab-roster" onclick="window.TACTIKOPS_WAR.setSubtab('roster')" class="mode-tab-btn text-xs ${ui.subtab === 'roster' ? 'is-active' : ''}">${esc(t('war.subtabRoster'))} (${warState.members.length})</button>
              <button type="button" id="war-subtab-weights" onclick="window.TACTIKOPS_WAR.setSubtab('weights')" class="mode-tab-btn text-xs ${ui.subtab === 'weights' ? 'is-active' : ''}">${esc(t('war.subtabWeights'))}</button>
            </div>

            <!-- Active Subtab Body -->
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

    if (ui.active) {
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

  function rerender() {
    if (isQaUnlocked()) render();
  }

  return {
    hasQaUrlParam,
    isQaUnlocked,
    exitQaMode,
    render,
    rerender,
    setActive,
    onToggleControls,
    loadDemoAlliance,
    clearRoster,
    onAllianceNameInput,
    setSubtab,
    setTrapCount,
    setTrapSize,
    setViewMode,
    setShiftFocus,
    setObstacleBrush,
    clearObstacles,
    onFindSearchInput,
    clearFindSearch,
    selectMemberFromSearch,
    handleCanvasClick,
    saveBaselineLayout,
    applySwapsToBaseline,
    copySwapAnnouncement,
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
      createDefaultState,
      sanitizeState,
      sanitizeMember,
      computeFreshness,
      evaluateLedger,
      normalizeWeights,
      computeRosterScores,
      getGridSpec,
      computeLayout,
      computeMinTeleportDiff,
      buildDemoAlliance,
      parseCsvRows,
      computeMemberDiff,
      buildSwapAnnouncementText
    }
  };
})();
