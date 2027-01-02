/* =====================================================================
   TactikOps — Pro Vision Scanner UI (js/pro.js)
   Gate 2: Strictly Gated Behind ?lab=pro (Zero Public Footprint)
   Zero-Retention RAM-Only Image Handling • Anti-AI Slop Matte HUD
   Zero Emojis • Zero Glow • Zero Glassmorphism • Bilingual AR / EN
   ===================================================================== */
'use strict';

window.TACTIKOPS_PRO = (() => {
  const QA_SESSION_KEY = 'tactikops_qa_pro_v1';
  const PRO_STATE_KEY = 'tactikops_pro_session_v1';
  const MAX_IMAGE_BYTES = 4 * 1024 * 1024; // 4 MB per image
  const MAX_IMAGES = 3;
  const MONTHLY_LIMIT = 120;
  const MAX_DEVICES = 2;
  const GIFT_CODE_REGEX = /^TACTIK-[A-Z0-9]{4}-[A-Z0-9]{4}$/;
  const SUB_KEY_REGEX = /^PRO-[A-Z0-9]{4}-[A-Z0-9]{4}(?:-[A-Z0-9]{4})?$/;

  // Valid minimal 1x1 PNG binary (67 bytes) for in-memory Sandbox QA testing
  const SAMPLE_PNG_BYTES = new Uint8Array([
    0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A,
    0x00, 0x00, 0x00, 0x0D, 0x49, 0x48, 0x44, 0x52,
    0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01,
    0x08, 0x02, 0x00, 0x00, 0x00, 0x90, 0x77, 0x53,
    0xDE, 0x00, 0x00, 0x00, 0x0C, 0x49, 0x44, 0x41,
    0x54, 0x08, 0xD7, 0x63, 0xF8, 0xCF, 0xC0, 0x00,
    0x00, 0x03, 0x01, 0x01, 0x00, 0x18, 0xDD, 0x8D,
    0xB0, 0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4E,
    0x44, 0xAE, 0x42, 0x60, 0x82
  ]);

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

  function fmtNum(n) {
    const num = Number(n);
    if (!Number.isFinite(num)) return '0';
    return Math.round(num).toLocaleString('en-US');
  }

  // -------------------------------------------------------------------
  // 1. OWNER QA PREVIEW GATE (?lab=pro stored in sessionStorage only)
  // -------------------------------------------------------------------
  function hasQaUrlParam() {
    try {
      const params = new URLSearchParams(window.location.search);
      return params.get('lab') === 'pro';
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

  function resolveApiBase() {
    try {
      const params = new URLSearchParams(window.location.search);
      const qApi = String(params.get('api') || '').trim().replace(/\/+$/, '');
      if (qApi && /^https?:\/\/(tactikops\.com|api\.tactikops\.com|[a-z0-9-]+\.workers\.dev|localhost|127\.0\.0\.1)(:\d{1,5})?$/i.test(qApi)) {
        return qApi;
      }
    } catch {}
    return '';
  }

  function isSandboxMode() {
    return isQaUnlocked() && !resolveApiBase();
  }

  function exitQaMode() {
    try {
      sessionStorage.removeItem(QA_SESSION_KEY);
    } catch {}
    clearTransientImages();
    try {
      const url = new URL(window.location.href);
      let changed = false;
      if (url.searchParams.get('lab') === 'pro') {
        url.searchParams.delete('lab');
        changed = true;
      }
      if (url.searchParams.has('api')) {
        url.searchParams.delete('api');
        changed = true;
      }
      if (changed) {
        const clean = url.pathname + (url.searchParams.toString() ? `?${url.searchParams.toString()}` : '') + url.hash;
        window.history.replaceState(null, '', clean);
      }
    } catch {}
    if (typeof window.syncProLockUi === 'function') {
      window.syncProLockUi();
    }
    if (typeof window.switchActiveTool === 'function') {
      window.switchActiveTool('troops');
    }
  }

  // -------------------------------------------------------------------
  // 2. SESSION METADATA (Zero Images Ever Persisted)
  // -------------------------------------------------------------------
  function getMonthKey() {
    const d = new Date();
    return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
  }

  function getDeviceFingerprint() {
    try {
      let id = localStorage.getItem('tactikops_client_id_v1');
      if (!id) {
        id = `tactikops-dev-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
        localStorage.setItem('tactikops_client_id_v1', id);
      }
      return `${id}|${navigator.platform || 'web'}`;
    } catch {
      return 'tactikops-ephemeral-device-001';
    }
  }

  function loadSession() {
    const def = {
      activated: false,
      mode: resolveApiBase() ? 'api' : 'sandbox',
      token: '',
      plan: '',
      activeCode: '',
      used: 0,
      limit: MONTHLY_LIMIT,
      activeDevices: 0,
      maxDevices: MAX_DEVICES,
      month: getMonthKey(),
      redeemedSandboxCodes: []
    };
    try {
      const raw = sessionStorage.getItem(PRO_STATE_KEY);
      if (!raw) return def;
      const p = JSON.parse(raw);
      return {
        ...def,
        activated: Boolean(p.activated),
        mode: resolveApiBase() ? 'api' : (p.mode === 'api' ? 'sandbox' : 'sandbox'),
        token: String(p.token || ''),
        plan: String(p.plan || ''),
        activeCode: String(p.activeCode || ''),
        used: Math.max(0, Number(p.used) || 0),
        limit: Math.max(1, Number(p.limit) || MONTHLY_LIMIT),
        activeDevices: Math.max(0, Number(p.activeDevices) || 0),
        maxDevices: Math.max(1, Number(p.maxDevices) || MAX_DEVICES),
        month: String(p.month || getMonthKey()),
        redeemedSandboxCodes: Array.isArray(p.redeemedSandboxCodes) ? p.redeemedSandboxCodes.slice(0, 20) : []
      };
    } catch {
      return def;
    }
  }

  function persistSession() {
    try {
      sessionStorage.setItem(PRO_STATE_KEY, JSON.stringify(session));
    } catch {}
  }

  let session = loadSession();

  // Strictly RAM-only state (never written to storage)
  const mem = {
    scanType: 'barracks_speedups',
    codeDraft: '',
    files: [],            // Array of { name, sizeBytes, mimeType, bytes: Uint8Array } in RAM ONLY
    scanning: false,
    activating: false,
    controlsOpen: false,
    errorMsg: '',
    lastScan: null,       // { scanType, lang, mode, data }
    demoCounter: 1
  };

  function onToggleControls(isOpen) {
    mem.controlsOpen = Boolean(isOpen);
  }

  function clearTransientImages() {
    for (const item of mem.files) {
      if (item && typeof item === 'object') item.bytes = null;
    }
    mem.files = [];
    const input = document.getElementById('pro-file-input');
    if (input) input.value = '';
  }

  function removeQueuedImage(index) {
    const idx = Number(index);
    if (!Number.isInteger(idx) || idx < 0 || idx >= mem.files.length) return;
    if (mem.files[idx]) mem.files[idx].bytes = null;
    mem.files.splice(idx, 1);
    mem.errorMsg = '';
    render();
  }

  // -------------------------------------------------------------------
  // 3. CLIENT-SIDE MAGIC BYTE & SIZE GUARD (Matches Worker Lock #3)
  // -------------------------------------------------------------------
  function detectImageMime(bytes) {
    if (!(bytes instanceof Uint8Array) || bytes.length < 12) return null;
    if (
      bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4E && bytes[3] === 0x47 &&
      bytes[4] === 0x0D && bytes[5] === 0x0A && bytes[6] === 0x1A && bytes[7] === 0x0A
    ) {
      return 'image/png';
    }
    if (bytes[0] === 0xFF && bytes[1] === 0xD8 && bytes[2] === 0xFF) {
      return 'image/jpeg';
    }
    if (
      bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
      bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50
    ) {
      return 'image/webp';
    }
    return null;
  }

  function formatBytes(bytes) {
    const n = Number(bytes) || 0;
    if (n >= 1024 * 1024) return `${(n / (1024 * 1024)).toFixed(2)} MB`;
    if (n >= 1024) return `${Math.max(1, Math.round(n / 1024))} KB`;
    return `${n} B`;
  }

  async function ingestFiles(fileList) {
    mem.errorMsg = '';
    const incoming = Array.from(fileList || []).filter(Boolean);
    if (incoming.length === 0) return;

    if (mem.files.length + incoming.length > MAX_IMAGES) {
      mem.errorMsg = t('pro.errTooManyImages');
      const input = document.getElementById('pro-file-input');
      if (input) input.value = '';
      render();
      return;
    }

    const accepted = [];
    for (const file of incoming) {
      if (file.size > MAX_IMAGE_BYTES) {
        for (const a of accepted) a.bytes = null;
        mem.errorMsg = t('pro.errFileTooLarge');
        const input = document.getElementById('pro-file-input');
        if (input) input.value = '';
        render();
        return;
      }
      try {
        const buf = new Uint8Array(await file.arrayBuffer());
        const detected = detectImageMime(buf);
        if (!detected) {
          for (const a of accepted) a.bytes = null;
          mem.errorMsg = t('pro.errUnsupportedType');
          const input = document.getElementById('pro-file-input');
          if (input) input.value = '';
          render();
          return;
        }
        accepted.push({
          name: String(file.name || 'screenshot.png').slice(0, 80),
          sizeBytes: buf.length,
          mimeType: detected,
          bytes: buf
        });
      } catch {
        for (const a of accepted) a.bytes = null;
        mem.errorMsg = t('pro.errReadFailed');
        const input = document.getElementById('pro-file-input');
        if (input) input.value = '';
        render();
        return;
      }
    }

    mem.files = [...mem.files, ...accepted].slice(0, MAX_IMAGES);
    const input = document.getElementById('pro-file-input');
    if (input) input.value = '';
    render();
  }

  function loadSandboxTestImage() {
    if (!isSandboxMode()) return;
    clearTransientImages();
    mem.errorMsg = '';
    if (mem.scanType === 'battle_report') {
      mem.files = [
        {
          name: 'sample-battle-report.png',
          sizeBytes: SAMPLE_PNG_BYTES.length,
          mimeType: 'image/png',
          bytes: new Uint8Array(SAMPLE_PNG_BYTES)
        }
      ];
    } else {
      mem.files = [
        {
          name: 'sample-bag-speedups.png',
          sizeBytes: SAMPLE_PNG_BYTES.length,
          mimeType: 'image/png',
          bytes: new Uint8Array(SAMPLE_PNG_BYTES)
        },
        {
          name: 'sample-event-points.png',
          sizeBytes: SAMPLE_PNG_BYTES.length,
          mimeType: 'image/png',
          bytes: new Uint8Array(SAMPLE_PNG_BYTES)
        },
        {
          name: 'sample-barracks-t9.png',
          sizeBytes: SAMPLE_PNG_BYTES.length,
          mimeType: 'image/png',
          bytes: new Uint8Array(SAMPLE_PNG_BYTES)
        }
      ];
    }
    render();
    if (typeof window.showToast === 'function') {
      window.showToast(t('pro.sampleLoadedToast'), 'info');
    }
  }

  // -------------------------------------------------------------------
  // 4. ACTIVATION (Gift Pass / Pro Key — Worker API or Sandbox Simulator)
  // -------------------------------------------------------------------
  function fillDemoGiftCode() {
    if (!isSandboxMode()) return;
    const suffix = String(2025 + mem.demoCounter).slice(-4);
    mem.demoCounter += 1;
    const code = `TACTIK-QA14-${suffix}`;
    mem.codeDraft = code;
    const input = document.getElementById('pro-code-input');
    if (input) input.value = code;
    mem.errorMsg = '';
  }

  function onCodeInput(val) {
    mem.codeDraft = String(val || '').toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 24);
    const input = document.getElementById('pro-code-input');
    if (input && input.value !== mem.codeDraft) input.value = mem.codeDraft;
  }

  async function activatePass(e) {
    if (e && typeof e.preventDefault === 'function') e.preventDefault();
    if (mem.activating) return;

    const inputEl = document.getElementById('pro-code-input');
    const code = String(inputEl ? inputEl.value : mem.codeDraft).trim().toUpperCase();
    mem.codeDraft = code;
    mem.errorMsg = '';

    const isGift = GIFT_CODE_REGEX.test(code);
    const isSub = SUB_KEY_REGEX.test(code);
    if (!isGift && !isSub) {
      mem.errorMsg = t('pro.errInvalidCodeFormat');
      render();
      return;
    }

    const apiBase = resolveApiBase();
    mem.activating = true;
    render();

    try {
      if (apiBase) {
        const res = await fetch(`${apiBase}/api/auth/activate`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Device-Fingerprint': getDeviceFingerprint()
          },
          body: JSON.stringify({
            code,
            deviceFingerprint: getDeviceFingerprint(),
            deviceLabel: 'TactikOps Web'
          })
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.ok) {
          mem.errorMsg = mapApiError(data.error);
          return;
        }
        session = {
          ...session,
          activated: true,
          mode: 'api',
          token: data.token || '',
          plan: data.session?.plan || (isGift ? 'gift_pass' : 'pro_monthly'),
          activeCode: code,
          used: Number(data.quota?.used || 0),
          limit: Number(data.quota?.limit || MONTHLY_LIMIT),
          activeDevices: Number(data.quota?.activeDevices || 1),
          maxDevices: Number(data.quota?.maxDevices || MAX_DEVICES),
          month: data.quota?.month || getMonthKey()
        };
        persistSession();
        if (typeof window.showToast === 'function') {
          window.showToast(t('pro.activatedToast'), 'success');
        }
      } else {
        // Local Sandbox QA Simulation (strictly gated inside ?lab=pro SANDBOX only)
        if (!isSandboxMode()) {
          mem.errorMsg = t('pro.errNetwork');
          return;
        }
        if (isGift && session.redeemedSandboxCodes.includes(code)) {
          mem.errorMsg = t('pro.errGiftUsed');
          return;
        }
        const nextRedeemed = isGift
          ? [...session.redeemedSandboxCodes, code]
          : session.redeemedSandboxCodes;

        session = {
          ...session,
          activated: true,
          mode: 'sandbox',
          token: 'sandbox_ram_token',
          plan: isGift ? 'gift_pass' : 'pro_monthly',
          activeCode: code,
          used: session.activated && session.month === getMonthKey() ? session.used : 0,
          limit: MONTHLY_LIMIT,
          activeDevices: 1,
          maxDevices: MAX_DEVICES,
          month: getMonthKey(),
          redeemedSandboxCodes: nextRedeemed
        };
        persistSession();
        if (typeof window.showToast === 'function') {
          window.showToast(t('pro.activatedToast'), 'success');
        }
      }
    } catch {
      mem.errorMsg = t('pro.errNetwork');
    } finally {
      mem.activating = false;
      render();
    }
  }

  function deactivatePass() {
    session = {
      ...session,
      activated: false,
      token: '',
      plan: '',
      activeCode: '',
      activeDevices: 0
    };
    mem.lastScan = null;
    mem.errorMsg = '';
    clearTransientImages();
    persistSession();
    render();
  }

  // -------------------------------------------------------------------
  // 5. ZERO-RETENTION SCAN EXECUTION (RAM-Only Byte Drop in finally)
  // -------------------------------------------------------------------
  function splitSeconds(totalSec) {
    const safe = Math.max(0, Math.floor(Number(totalSec) || 0));
    return {
      days: Math.floor(safe / 86400),
      hours: Math.floor((safe % 86400) / 3600),
      mins: Math.floor((safe % 3600) / 60),
      secs: safe % 60,
      totalSec: safe
    };
  }

  function formatDurationCompact(dhm, lang) {
    const isEn = lang === 'en';
    const d = Math.max(0, Math.floor(Number(dhm?.days) || 0));
    const h = Math.max(0, Math.floor(Number(dhm?.hours) || 0));
    const m = Math.max(0, Math.floor(Number(dhm?.mins) || 0));
    const parts = [];
    if (d > 0) parts.push(isEn ? `${d}d` : `${d}ي`);
    if (h > 0 || d > 0) parts.push(isEn ? `${h}h` : `${h}س`);
    parts.push(isEn ? `${m}m` : `${m}د`);
    return parts.join(' ');
  }

  function buildSandboxResult(scanType, lang, imageCount = 3) {
    const isEn = lang === 'en';
    if (scanType === 'barracks_speedups') {
      // Verified real game snapshot:
      // Training: 13h 46m (49,560s) | General: 3d 21h 34m (336,840s) | Combined: 4d 11h 20m (386,400s)
      // T9 Infantry, 871 troops | Default: 1d 07:41:41 (114,101s -> 131s/troop) | Actual: 10:24:44 (37,484s)
      // Points: 22/troop => Training Only: 1,151 troops / 25,322 pts | Training + General: 8,978 troops / 197,516 pts
      const trainingSpeedupSec = 13 * 3600 + 46 * 60; // 49,560s
      const generalSpeedupSec = 3 * 86400 + 21 * 3600 + 34 * 60; // 336,840s
      const combinedSec = trainingSpeedupSec + generalSpeedupSec; // 386,400s
      const defaultTimeSec = 1 * 86400 + 7 * 3600 + 41 * 60 + 41; // 114,101s
      const actualTimeSec = 10 * 3600 + 24 * 60 + 44; // 37,484s
      const batchSize = 871;
      const pointsPerTroop = 22;

      const trainingSpeedPct = (window.TACTIKOPS_DATA && typeof window.TACTIKOPS_DATA.deduceTrainingSpeed === 'function')
        ? window.TACTIKOPS_DATA.deduceTrainingSpeed(defaultTimeSec, actualTimeSec).speedPct
        : Number((((defaultTimeSec / actualTimeSec) - 1) * 100).toFixed(2));

      const trainTroops = Math.floor((trainingSpeedupSec * batchSize) / actualTimeSec); // 1,151
      const trainPoints = Math.round(trainTroops * pointsPerTroop); // 25,322
      const combTroops = Math.floor((combinedSec * batchSize) / actualTimeSec); // 8,978
      const combPoints = Math.round(combTroops * pointsPerTroop); // 197,516
      const combSplit = splitSeconds(combinedSec);

      return {
        unitClass: 'shielder',
        tier: 'T9',
        batchSize,
        batchHours: 10,
        batchMins: 24,
        batchSecs: 44,
        defaultTimeSec,
        actualTimeSec,
        baseSecPerTroop: 131,
        trainingSpeedPct,
        pointsPerTroop,
        tierPoints: { T5: 6, T6: 9, T7: 12, T8: 17, T9: 22, T10: 30 },
        trainingSpeedupSec,
        generalSpeedupSec,
        combinedSpeedupSec: combinedSec,
        totalSpeedupHours: Number((combinedSec / 3600).toFixed(2)),
        speedDays: combSplit.days,
        speedHours: combSplit.hours,
        speedMins: combSplit.mins,
        trainingOnly: {
          troops: trainTroops,
          points: trainPoints,
          ...splitSeconds(trainingSpeedupSec)
        },
        trainingPlusGeneral: {
          troops: combTroops,
          points: combPoints,
          ...combSplit
        },
        resources: {
          status: 'sufficient',
          missing: []
        },
        screenshotsProcessed: Math.max(1, Math.min(MAX_IMAGES, Number(imageCount) || 1)),
        confidence: 0.98,
        notes: isEn
          ? 'Verified T9 Infantry batch (871 / 10:24:44, default 1d 07:41:41, 22 pts/troop) + 13h 46m training & 3d 21h 34m general speedups.'
          : 'دفعة مشاة T9 موثّقة (871 / 10:24:44، افتراضي 1d 07:41:41، 22 نقطة/جندي) + 13س 46د تدريب و3ي 21س 34د عام.'
      };
    }

    return {
      outcome: 'defeat',
      troopRatio: {
        ally: '118,400',
        enemy: '132,000',
        ratioText: '1 : 1.11'
      },
      losses: {
        allyWounded: 18420,
        allyLost: 3150,
        enemyWounded: 14100,
        enemyLost: 1890
      },
      heroGearGap: {
        summary: isEn
          ? 'Enemy frontline holds +19% Infantry Defense and +14% Marksman Lethality advantage from higher Mythic gear tiers.'
          : 'تفوّق الخصم بنسبة +19% في دفاع المشاة و+14% في فتك الرماة نتيجة فارق ترقية عتاد الأبطال.',
        attackGapPct: -14,
        defenseGapPct: -19,
        lethalityGapPct: -11,
        primaryWeakness: isEn ? 'Frontline Infantry Defense & Charm Tier' : 'صمود خط المشاة الأمامي ومستوى التمائم'
      },
      recommendations: isEn
        ? [
            'Shift march composition from 45/30/25 to 55% Infantry / 20% Lancer / 25% Marksman to absorb the opening volley.',
            'Prioritize Infantry Belt & Gloves gear upgrades before the next SvS window to close the -19% defense gap.',
            'Standardize rally joiners with pure defense/health lead skills and trigger +20% combat buff before impact.'
          ]
        : [
            'عدّل توزيع المسيرة إلى 55% مشاة / 20% فرسان / 25% رماة لامتصاص الضربة الافتتاحية وحماية الرماة.',
            'وجّه ترقية العتاد فوراً لحزام وقفازات أبطال المشاة لسد فجوة الدفاع (-19%) قبل جولة SvS القادمة.',
            'وحّد قادة الانضمام للحشد بمهارات دفاع/صحة صافية مع تفعيل بوف القتال +20% قبل لحظة الاصطدام.'
          ],
      confidence: 0.94
    };
  }

  function mapApiError(code) {
    const map = {
      INVALID_GIFT_CODE: t('pro.errInvalidCode'),
      INVALID_SUBSCRIPTION_KEY: t('pro.errInvalidCode'),
      GIFT_ALREADY_REDEEMED: t('pro.errGiftUsed'),
      DEVICE_REVOKED: t('pro.errDeviceRevoked'),
      MONTHLY_QUOTA_EXCEEDED: t('pro.errQuotaExceeded'),
      RATE_LIMIT_EXCEEDED: t('pro.errRateLimited'),
      FILE_TOO_LARGE: t('pro.errFileTooLarge'),
      TOO_MANY_IMAGES: t('pro.errTooManyImages'),
      UNSUPPORTED_MEDIA_TYPE: t('pro.errUnsupportedType'),
      SENSITIVE_CONTENT_REJECTED: t('pro.errSensitiveContent')
    };
    return map[code] || t('pro.errScanFailed');
  }

  async function runVisionScan() {
    if (mem.scanning) return;
    mem.errorMsg = '';

    if (!session.activated) {
      mem.controlsOpen = true;
      mem.errorMsg = t('pro.errNeedActivation');
      render();
      return;
    }
    if (!Array.isArray(mem.files) || mem.files.length === 0) {
      mem.errorMsg = t('pro.errNeedImage');
      render();
      return;
    }
    if (mem.files.length > MAX_IMAGES) {
      mem.errorMsg = t('pro.errTooManyImages');
      render();
      return;
    }
    if (session.used >= session.limit) {
      mem.errorMsg = t('pro.errQuotaExceeded');
      render();
      return;
    }

    const lang = getLang();
    const scanType = mem.scanType;
    const apiBase = resolveApiBase();
    const count = mem.files.length;
    mem.scanning = true;
    render();

    try {
      if (apiBase && session.mode === 'api' && session.token) {
        const form = new FormData();
        for (const item of mem.files) {
          const blob = new Blob([item.bytes], { type: item.mimeType });
          form.append('images', blob, item.name);
        }
        form.append('scanType', scanType);
        form.append('lang', lang);

        const res = await fetch(`${apiBase}/api/vision/scan`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${session.token}`,
            'X-Device-Fingerprint': getDeviceFingerprint()
          },
          body: form
        });
        const payload = await res.json().catch(() => ({}));
        if (!res.ok || !payload.ok) {
          mem.errorMsg = mapApiError(payload.error);
          if (payload.error === 'DEVICE_REVOKED') {
            session.activated = false;
            session.token = '';
            persistSession();
          }
          return;
        }
        session.used = Number(payload.quota?.used ?? (session.used + 1));
        session.limit = Number(payload.quota?.limit ?? session.limit);
        session.activeDevices = Number(payload.quota?.activeDevices ?? session.activeDevices);
        persistSession();

        mem.lastScan = {
          scanType,
          lang,
          mode: payload.mode || 'live',
          data: payload.data
        };
      } else {
        // Strict validation already passed; process in RAM and immediately drop bytes
        const data = buildSandboxResult(scanType, lang, count);
        session.used = Math.min(session.limit, session.used + 1);
        persistSession();
        mem.lastScan = {
          scanType,
          lang,
          mode: 'sandbox',
          data
        };
      }

      if (typeof window.showToast === 'function') {
        window.showToast(t('pro.scanCompleteToast'), 'success');
      }
    } catch {
      mem.errorMsg = t('pro.errNetwork');
    } finally {
      // Zero-Retention: Drop all image bytes immediately from RAM after scan
      clearTransientImages();
      mem.scanning = false;
      render();
    }
  }

  function setScanType(nextType) {
    if (nextType !== 'barracks_speedups' && nextType !== 'battle_report') return;
    mem.scanType = nextType;
    mem.errorMsg = '';
    render();
  }

  function applyBarracksToCalculator() {
    if (!mem.lastScan || mem.lastScan.scanType !== 'barracks_speedups' || !mem.lastScan.data) return;
    if (typeof window.applyProBarracksScan === 'function') {
      window.applyProBarracksScan(mem.lastScan.data);
    }
  }

  function copyBattleReport() {
    if (!mem.lastScan || mem.lastScan.scanType !== 'battle_report' || !mem.lastScan.data) return;
    const d = mem.lastScan.data;
    const isEn = getLang() === 'en';
    const outcomeText = d.outcome === 'victory' ? t('pro.outcomeVictory') : t('pro.outcomeDefeat');
    const lines = [
      t('pro.copyReportTitle', { outcome: outcomeText }),
      `${t('pro.ratioLabel')}: ${d.troopRatio.ratioText} (${t('pro.allyLabel')}: ${d.troopRatio.ally} | ${t('pro.enemyLabel')}: ${d.troopRatio.enemy})`,
      `${t('pro.lossesLabel')}: ${t('pro.allyLabel')} ${fmtNum(d.losses.allyWounded)} / ${fmtNum(d.losses.allyLost)} | ${t('pro.enemyLabel')} ${fmtNum(d.losses.enemyWounded)} / ${fmtNum(d.losses.enemyLost)}`,
      `${t('pro.gapLabel')}: ${d.heroGearGap.summary}`,
      `${t('pro.gapStatsLine', {
        atk: `${d.heroGearGap.attackGapPct > 0 ? '+' : ''}${d.heroGearGap.attackGapPct}%`,
        def: `${d.heroGearGap.defenseGapPct > 0 ? '+' : ''}${d.heroGearGap.defenseGapPct}%`,
        leth: `${d.heroGearGap.lethalityGapPct > 0 ? '+' : ''}${d.heroGearGap.lethalityGapPct}%`
      })}`,
      '',
      isEn ? 'Action Plan (3 Decisions):' : 'القرارات التكتيكية الفورية (3):',
      ...d.recommendations.map((rec, i) => `0${i + 1}. ${rec}`),
      '',
      'TactikOps Pro | https://tactikops.pages.dev'
    ];
    const text = lines.join('\n');
    const toastMsg = t('pro.reportCopiedToast');

    if (typeof window.copyTextSafe === 'function') {
      window.copyTextSafe(text, toastMsg);
      return;
    }

    if (navigator.clipboard && window.isSecureContext && typeof navigator.clipboard.writeText === 'function') {
      navigator.clipboard.writeText(text)
        .then(() => { if (typeof window.showToast === 'function') window.showToast(toastMsg, 'success'); })
        .catch(() => fallbackCopy(text, toastMsg));
    } else {
      fallbackCopy(text, toastMsg);
    }
  }

  function fallbackCopy(text, toastMsg) {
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
    if (typeof window.showToast === 'function') {
      if (ok) {
        window.showToast(toastMsg, 'success');
      } else {
        window.showToast(
          getLang() === 'en'
            ? 'Copy blocked by browser — select and copy manually.'
            : 'تعذّر النسخ التلقائي — حدّد النص وانسخه يدوياً.',
          'info'
        );
      }
    }
    return ok;
  }

  // -------------------------------------------------------------------
  // 6. MATTE TACTICAL RENDERER (Linear x Tactical HUD • Zero Emojis)
  // -------------------------------------------------------------------
  function getUnitLabel(unitId) {
    const data = window.TACTIKOPS_DATA;
    const lang = getLang();
    if (data && Array.isArray(data.TROOP_CLASSES)) {
      const found = data.TROOP_CLASSES.find(c => c.id === unitId);
      if (found && found.label) return found.label[lang] || found.label.ar || unitId;
    }
    return unitId;
  }

  function formatResourceLabel(key) {
    const map = {
      food: t('pro.resFood'),
      wood: t('pro.resWood'),
      coal: t('pro.resCoal'),
      iron: t('pro.resIron')
    };
    return map[key] || key;
  }

  function renderResultPanel() {
    if (!mem.lastScan || !mem.lastScan.data) return '';

    const lang = getLang();
    // Re-localize sandbox result cleanly if language was switched after scan
    let activeData = mem.lastScan.data;
    if (mem.lastScan.mode === 'sandbox' && mem.lastScan.lang !== lang) {
      activeData = buildSandboxResult(mem.lastScan.scanType, lang, activeData.screenshotsProcessed || 3);
      mem.lastScan.data = activeData;
      mem.lastScan.lang = lang;
    }

    if (mem.lastScan.scanType === 'barracks_speedups') {
      const d = activeData;
      const tOnly = d.trainingOnly || { troops: 0, points: 0, days: 0, hours: 0, mins: 0 };
      const tComb = d.trainingPlusGeneral || { troops: 0, points: 0, days: d.speedDays || 0, hours: d.speedHours || 0, mins: d.speedMins || 0 };
      const resInfo = d.resources || { status: 'unknown', missing: [] };

      let resClass = '';
      let resText = t('pro.resourcesUnknown');
      if (resInfo.status === 'sufficient') {
        resClass = 'is-ok';
        resText = t('pro.resourcesSufficient');
      } else if (resInfo.status === 'insufficient') {
        resClass = 'is-missing';
        const missingList = Array.isArray(resInfo.missing) && resInfo.missing.length > 0
          ? resInfo.missing.map(formatResourceLabel).join(' / ')
          : '—';
        resText = t('pro.resourcesInsufficient', { missing: missingList });
      }

      return `
        <section id="pro-result-barracks" class="pro-instant-card space-y-3.5" aria-live="polite">
          <div class="flex items-center justify-between gap-2">
            <div class="flex items-center gap-2 min-w-0">
              <span class="mono-num text-xs font-extrabold text-accent-2">${esc(d.tier || 'T9')}</span>
              <span class="text-xs font-bold text-[#EAECEF] truncate">${esc(getUnitLabel(d.unitClass))}</span>
            </div>
            <span class="cal-status-badge is-calibrated">${esc(t('pro.zeroRetentionBadge'))}</span>
          </div>

          <div class="pro-instant-rows">
            <!-- Row 1: Training Speedups Only -->
            <div id="pro-row-training-only" class="pro-instant-row">
              <div class="pro-instant-row-head">
                <span class="text-xs font-bold text-[#B4BAC5]">${esc(t('pro.rowTrainingOnly'))}</span>
                <span class="mono-num text-xs text-muted">${esc(formatDurationCompact(tOnly, lang))}</span>
              </div>
              <div class="pro-instant-row-metrics">
                <strong class="mono-num text-lg sm:text-xl font-extrabold text-[#EAECEF]">${fmtNum(tOnly.troops)} <span class="text-xs font-semibold text-muted">${esc(t('pro.troopsSuffix'))}</span></strong>
                <strong class="mono-num text-sm sm:text-base font-bold text-[#B4BAC5]">${fmtNum(tOnly.points)} <span class="text-[11px] font-semibold text-muted">${esc(t('pro.pointsSuffix'))}</span></strong>
              </div>
            </div>

            <!-- Row 2: Training + General Speedups -->
            <div id="pro-row-training-general" class="pro-instant-row is-primary">
              <div class="pro-instant-row-head">
                <span class="text-xs font-extrabold text-[#EAECEF]">${esc(t('pro.rowTrainingGeneral'))}</span>
                <span class="mono-num text-xs text-accent-2">${esc(formatDurationCompact(tComb, lang))}</span>
              </div>
              <div class="pro-instant-row-metrics">
                <strong class="mono-num text-xl sm:text-2xl font-extrabold text-[#EAECEF]">${fmtNum(tComb.troops)} <span class="text-xs font-semibold text-muted">${esc(t('pro.troopsSuffix'))}</span></strong>
                <strong class="mono-num text-base sm:text-lg font-extrabold text-accent-2">${fmtNum(tComb.points)} <span class="text-[11px] font-semibold text-muted">${esc(t('pro.pointsSuffix'))}</span></strong>
              </div>
            </div>
          </div>

          <!-- Resource Status Line -->
          <div id="pro-resource-status" class="pro-resource-line ${resClass}">
            <span class="pro-resource-dot" aria-hidden="true"></span>
            <span class="font-bold text-[#EAECEF]">${esc(t('pro.resourcesLabel'))}</span>
            <span>${esc(resText)}</span>
          </div>

          <!-- Single Secondary Button: Apply & Open in Training Calculator -->
          <button type="button" id="btn-pro-apply-barracks" onclick="window.TACTIKOPS_PRO.applyBarracksToCalculator()" class="pro-secondary-btn">
            ${esc(t('pro.applyToCalcBtn'))}
          </button>
        </section>
      `;
    }

    // Battle Report Tactical Operations Card
    const d = activeData;
    const isWin = d.outcome === 'victory';
    const confPct = Math.round((Number(d.confidence) || 0.9) * 100);
    const fmtGap = v => `${Number(v) > 0 ? '+' : ''}${Number(v) || 0}%`;

    return `
      <section id="pro-result-battle" class="result-hero-chamfer space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span class="mono-num text-[11px] font-bold text-accent-2 uppercase tracking-wider block">${esc(t('pro.battleResultTag'))}</span>
            <h3 class="font-display text-base sm:text-lg font-extrabold text-[#EAECEF]">${esc(t('pro.battleResultTitle'))}</h3>
          </div>
          <div class="flex items-center gap-1.5">
            <span class="cal-status-badge ${isWin ? 'is-calibrated' : 'is-warn-badge'}">${esc(isWin ? t('pro.outcomeVictory') : t('pro.outcomeDefeat'))}</span>
            <span class="cal-status-badge mono-num" dir="ltr">${confPct}%</span>
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <div class="pro-metric-cell">
            <span class="pro-metric-label">${esc(t('pro.ratioLabel'))}</span>
            <strong class="pro-metric-val mono-num text-accent-2" dir="ltr">${esc(d.troopRatio.ratioText)}</strong>
            <span class="mono-num text-[11px] text-muted">${esc(d.troopRatio.ally)} ${getLang() === 'en' ? 'vs' : 'مقابل'} ${esc(d.troopRatio.enemy)}</span>
          </div>
          <div class="pro-metric-cell">
            <span class="pro-metric-label">${esc(t('pro.allyLossesLabel'))}</span>
            <strong class="pro-metric-val mono-num text-[#F87171]" dir="ltr">${fmtNum(d.losses.allyWounded)}</strong>
            <span class="text-[11px] text-muted">${esc(t('pro.lostSub', { val: fmtNum(d.losses.allyLost) }))}</span>
          </div>
          <div class="pro-metric-cell">
            <span class="pro-metric-label">${esc(t('pro.enemyLossesLabel'))}</span>
            <strong class="pro-metric-val mono-num text-[#34D399]" dir="ltr">${fmtNum(d.losses.enemyWounded)}</strong>
            <span class="text-[11px] text-muted">${esc(t('pro.lostSub', { val: fmtNum(d.losses.enemyLost) }))}</span>
          </div>
        </div>

        <div class="pro-gap-box space-y-2.5">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <span class="text-xs font-bold text-[#EAECEF]">${esc(t('pro.gapLabel'))}</span>
            <span class="text-xs font-semibold text-accent-2">${esc(d.heroGearGap.primaryWeakness)}</span>
          </div>
          <p class="text-xs text-[#B4BAC5] leading-relaxed">${esc(d.heroGearGap.summary)}</p>
          <div class="grid grid-cols-3 gap-2 pt-1">
            <div class="pro-gap-pill">
              <span class="text-[11px] text-muted block">${esc(t('pro.statAtk'))}</span>
              <strong class="mono-num text-xs ${d.heroGearGap.attackGapPct < 0 ? 'text-[#F87171]' : 'text-[#34D399]'}" dir="ltr">${fmtGap(d.heroGearGap.attackGapPct)}</strong>
            </div>
            <div class="pro-gap-pill">
              <span class="text-[11px] text-muted block">${esc(t('pro.statDef'))}</span>
              <strong class="mono-num text-xs ${d.heroGearGap.defenseGapPct < 0 ? 'text-[#F87171]' : 'text-[#34D399]'}" dir="ltr">${fmtGap(d.heroGearGap.defenseGapPct)}</strong>
            </div>
            <div class="pro-gap-pill">
              <span class="text-[11px] text-muted block">${esc(t('pro.statLeth'))}</span>
              <strong class="mono-num text-xs ${d.heroGearGap.lethalityGapPct < 0 ? 'text-[#F87171]' : 'text-[#34D399]'}" dir="ltr">${fmtGap(d.heroGearGap.lethalityGapPct)}</strong>
            </div>
          </div>
        </div>

        <div class="tactical-radar">
          <div class="tactical-radar-head">
            <span class="text-xs font-extrabold text-[#EAECEF]">${esc(t('pro.decisionsTitle'))}</span>
            <span class="mono-num text-[10px] font-bold text-accent-2 tracking-wider">${getLang() === 'en' ? 'OPS-3' : '3 قرارات'}</span>
          </div>
          <ol class="tactical-radar-list">
            ${d.recommendations.map((rec, idx) => `
              <li class="radar-item is-strategy">
                <span class="mono-num text-xs font-bold text-accent-2 shrink-0">0${idx + 1}</span>
                <p class="text-xs sm:text-[13px] text-[#EAECEF] leading-relaxed">${esc(rec)}</p>
              </li>
            `).join('')}
          </ol>
        </div>

        <div class="pt-2 border-t border-white/[0.07] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
          <span class="mono-num text-[11px] text-muted">${getLang() === 'en' ? 'TactikOps Pro • Zero-Retention Ops Brief' : 'ملخص عمليات TactikOps Pro • حذف فوري'}</span>
          <button type="button" id="btn-pro-copy-report" onclick="window.TACTIKOPS_PRO.copyBattleReport()" class="btn-molten py-2.5 px-5 text-xs sm:text-sm flex items-center justify-center gap-2">
            <span>${esc(t('pro.copyReportBtn'))}</span>
          </button>
        </div>
      </section>
    `;
  }

  function render() {
    const root = document.getElementById('pro-root');
    if (!root) return;

    if (!isQaUnlocked()) {
      root.innerHTML = '';
      return;
    }

    const remaining = Math.max(0, session.limit - session.used);
    const pctLeft = Math.max(0, Math.min(100, Math.round((remaining / Math.max(1, session.limit)) * 100)));
    const apiBase = resolveApiBase();
    const sandboxActive = isSandboxMode();
    const planLabel = !session.activated
      ? t('pro.statusLocked')
      : (session.plan === 'gift_pass' ? t('pro.statusGiftActive') : t('pro.statusProActive'));

    root.innerHTML = `
      <div class="qa-preview-bar">
        <div class="flex items-center gap-2 min-w-0 flex-wrap">
          <span class="tab-soon-badge">${getLang() === 'en' ? 'QA' : 'معاينة'}</span>
          <span class="text-xs font-bold text-accent-2">${esc(t('pro.qaBannerLabel'))}</span>
          <span class="mono-num text-[11px] text-muted">${esc(apiBase ? (getLang() === 'en' ? 'API' : 'خادم') : (getLang() === 'en' ? 'SANDBOX' : 'تجريبي'))}</span>
        </div>
        <button type="button" id="btn-pro-qa-exit" onclick="window.TACTIKOPS_PRO.exitQaMode()" class="qa-exit-btn">
          ${esc(t('pro.qaExitBtn'))}
        </button>
      </div>

      <div class="p-4 sm:p-6 space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <h2 class="font-display text-lg sm:text-xl font-extrabold text-[#EAECEF]">${esc(t('pro.title'))}</h2>
          <span class="cal-status-badge ${session.activated ? 'is-calibrated' : ''}">${esc(planLabel)}</span>
        </div>

        <!-- Instant Result Card Displayed FIRST Upon Scan Completion -->
        ${renderResultPanel()}

        <!-- 1-Second Visual Mini-Loop: 3 Shots -> Scan Beam -> Instant Result -->
        <div class="pro-loop-stage" aria-hidden="true">
          <div class="pro-loop-screens">
            <div class="pro-mini-shot">
              <span class="pro-mini-shot-beam"></span>
              <svg class="w-4 h-4 mx-auto text-muted mb-1" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5">
                <rect x="3" y="5" width="14" height="11" />
                <path d="M7 5V3h6v2M3 9h14" />
              </svg>
              <span class="text-[10px] font-bold text-[#B4BAC5] block truncate">${esc(t('visual.proLoopBag'))}</span>
            </div>
            <div class="pro-mini-shot">
              <span class="pro-mini-shot-beam"></span>
              <svg class="w-4 h-4 mx-auto text-muted mb-1" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5">
                <polygon points="10,2 17,7 15,17 5,17 3,7" />
                <path d="M10 7v6" />
              </svg>
              <span class="text-[10px] font-bold text-[#B4BAC5] block truncate">${esc(t('visual.proLoopPts'))}</span>
            </div>
            <div class="pro-mini-shot">
              <span class="pro-mini-shot-beam"></span>
              <svg class="w-4 h-4 mx-auto text-muted mb-1" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5">
                <polygon points="10,2 17,5 17,12 10,18 3,12 3,5" />
                <path d="M10 7v6M7 10h6" />
              </svg>
              <span class="text-[10px] font-bold text-[#B4BAC5] block truncate">${esc(t('visual.proLoopCamp'))}</span>
            </div>
          </div>

          <div class="pro-loop-arrow">
            <span class="mono-num text-[10px] font-bold text-accent-2 uppercase">${esc(t('visual.proLoopScan'))}</span>
            <div class="pro-beam-rail">
              <span class="pro-beam-pulse"></span>
            </div>
            <span class="mono-num text-[9.5px] text-muted">${getLang() === 'en' ? 'RAM-ONLY' : 'ذاكرة فقط'}</span>
          </div>

          <div class="pro-loop-result-mini space-y-0.5">
            <span class="text-[10.5px] font-extrabold text-[#EAECEF] block">${esc(t('visual.proLoopOut'))}</span>
            <span class="mono-num text-[10px] text-accent-2 block">${esc(t('visual.proLoopOutSub'))}</span>
          </div>
        </div>

        <!-- Visual Scan Mode Switcher -->
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <button type="button" id="pro-mode-barracks" onclick="window.TACTIKOPS_PRO.setScanType('barracks_speedups')" class="mode-tab-btn ${mem.scanType === 'barracks_speedups' ? 'is-active' : ''}" aria-pressed="${mem.scanType === 'barracks_speedups'}">
            <span>${esc(t('pro.modeBarracks'))}</span>
          </button>
          <button type="button" id="pro-mode-battle" onclick="window.TACTIKOPS_PRO.setScanType('battle_report')" class="mode-tab-btn ${mem.scanType === 'battle_report' ? 'is-active' : ''}" aria-pressed="${mem.scanType === 'battle_report'}">
            <span>${esc(t('pro.modeBattle'))}</span>
          </button>
        </div>

        <!-- Drag & Drop / Multi-File Picker Zone (1-3 Screenshots) -->
        <div
          id="pro-dropzone"
          class="pro-dropzone ${mem.files.length > 0 ? 'has-file' : ''}"
          ondragover="event.preventDefault(); this.classList.add('is-dragover');"
          ondragleave="this.classList.remove('is-dragover');"
          ondrop="event.preventDefault(); this.classList.remove('is-dragover'); window.TACTIKOPS_PRO.handleDrop(event);"
          onclick="document.getElementById('pro-file-input').click()"
          role="button"
          tabindex="0"
          onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault(); document.getElementById('pro-file-input').click();}"
        >
          <input
            id="pro-file-input"
            type="file"
            accept="image/png,image/jpeg,image/webp"
            multiple
            class="hidden"
            onchange="window.TACTIKOPS_PRO.handleFileSelect(this.files)"
          />
          <svg class="w-6 h-6 text-accent-2 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
            <rect x="3" y="4" width="18" height="16" />
            <path d="M8 14l3-3 3 3 3-4 4 4" stroke-linecap="square" stroke-linejoin="miter" />
            <rect x="7" y="7" width="2" height="2" fill="currentColor" stroke="none" />
          </svg>
          ${mem.files.length > 0 ? `
            <div class="space-y-0.5 text-center">
              <strong class="text-xs sm:text-sm text-[#EAECEF] block">${esc(t('pro.dropCounter', { count: mem.files.length }))}</strong>
              <span class="text-[11px] text-muted block">${esc(t('pro.dropSub'))}</span>
            </div>
          ` : `
            <div class="space-y-0.5 text-center">
              <strong class="text-xs sm:text-sm text-[#EAECEF] block">${esc(t('pro.dropTitle'))}</strong>
              <span class="text-[11px] text-muted block">${esc(t('pro.dropSub'))}</span>
              <span class="inline-flex items-center justify-center gap-1.5 pt-1 text-[10.5px] text-muted">
                <span class="kbd-hint">Ctrl+V</span>
                <span class="hidden md:inline">${esc(t('visual.proPasteHint'))}</span>
              </span>
            </div>
          `}
        </div>

        ${mem.files.length > 0 ? `
          <div id="pro-file-list" class="pro-file-list">
            ${mem.files.map((f, idx) => `
              <div class="pro-file-chip">
                <div class="min-w-0 flex items-center gap-2">
                  <span class="mono-num text-[11px] font-bold text-accent-2" dir="ltr">${idx + 1}/3</span>
                  <span class="text-xs text-[#EAECEF] truncate">${esc(f.name)}</span>
                  <span class="mono-num text-[10px] text-[#34D399] shrink-0" dir="ltr">${esc(f.mimeType.replace('image/', '').toUpperCase())} • ${esc(formatBytes(f.sizeBytes))}</span>
                </div>
                <button type="button" onclick="window.TACTIKOPS_PRO.removeQueuedImage(${idx})" class="pro-file-remove" aria-label="${esc(t('pro.removeOneLabel'))}">&times;</button>
              </div>
            `).join('')}
          </div>
        ` : ''}

        ${mem.errorMsg ? `
          <div id="pro-error-banner" role="alert" class="pro-error-banner">
            <span>${esc(mem.errorMsg)}</span>
          </div>
        ` : ''}

        <!-- Single Primary Action -->
        <button
          type="button"
          id="btn-pro-scan"
          onclick="window.TACTIKOPS_PRO.runVisionScan()"
          ${mem.scanning ? 'disabled' : ''}
          class="btn-molten w-full py-3 px-6 text-sm sm:text-base flex items-center justify-center gap-2"
        >
          <span>${esc(mem.scanning ? t('pro.scanningBtn') : t('pro.scanBtn'))}</span>
        </button>

        <!-- Progressive Disclosure Drawer: Telemetry, Pass Activation, Privacy & Sample Controls -->
        <details id="pro-controls-drawer" class="adv-drawer controls-drawer" ${mem.controlsOpen ? 'open' : ''} ontoggle="window.TACTIKOPS_PRO.onToggleControls(this.open)">
          <summary>
            <span>${esc(t('spatial.controlsLabel'))}</span>
            <span class="flex items-center gap-2 text-xs text-muted">
              <span id="pro-quota-readout" class="mono-num text-[11px] text-accent-2" dir="ltr">${remaining} / ${session.limit}</span>
              <svg class="w-4 h-4 adv-chevron" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                <path d="M5 7.5L10 12.5L15 7.5" stroke-linecap="square" />
              </svg>
            </span>
          </summary>
          <div class="adv-drawer-body space-y-4">
            <div class="pro-telemetry-grid">
              <div class="pro-telemetry-cell">
                <div class="flex items-center justify-between gap-2">
                  <span class="text-[11px] font-bold text-muted">${esc(t('pro.quotaLabel'))}</span>
                  <strong class="mono-num text-xs text-[#EAECEF]" dir="ltr">${remaining} / ${session.limit}</strong>
                </div>
                <div class="pro-bar-track" aria-hidden="true">
                  <div class="pro-bar-fill" style="width:${pctLeft}%"></div>
                </div>
                <span class="text-[11px] text-muted">${esc(t('pro.quotaUnit', { rem: remaining, limit: session.limit }))}</span>
              </div>

              <div class="pro-telemetry-cell">
                <div class="flex items-center justify-between gap-2">
                  <span class="text-[11px] font-bold text-muted">${esc(t('pro.devicesLabel'))}</span>
                  <strong id="pro-devices-readout" class="mono-num text-xs text-accent-2" dir="ltr">${session.activeDevices} / ${session.maxDevices}</strong>
                </div>
                <span class="text-[11px] text-muted">${esc(t('pro.devicesHint'))}</span>
              </div>

              <div class="pro-telemetry-cell">
                <div class="flex items-center justify-between gap-2">
                  <span class="text-[11px] font-bold text-muted">${esc(t('pro.lockPolicyLabel'))}</span>
                  <strong class="mono-num text-xs text-[#34D399]">${getLang() === 'en' ? 'RAM-ONLY' : 'ذاكرة فقط'}</strong>
                </div>
                <span class="text-[11px] text-muted">${esc(t('pro.lockPolicyHint'))}</span>
              </div>
            </div>

            <div class="tac-section space-y-2.5">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <label for="pro-code-input" class="text-xs font-bold text-[#B4BAC5]">${esc(t('pro.activateLabel'))}</label>
                <div class="flex items-center gap-2">
                  ${sandboxActive ? `
                    <button type="button" id="btn-pro-fill-demo" onclick="window.TACTIKOPS_PRO.fillDemoGiftCode()" class="quick-chip mono-num">
                      ${esc(t('pro.fillDemoBtn'))}
                    </button>
                  ` : ''}
                  ${session.activated ? `
                    <button type="button" onclick="window.TACTIKOPS_PRO.deactivatePass()" class="quick-chip quick-chip-clear">
                      ${esc(t('pro.signOutBtn'))}
                    </button>
                  ` : ''}
                </div>
              </div>

              <form onsubmit="window.TACTIKOPS_PRO.activatePass(event)" class="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                <input
                  id="pro-code-input"
                  type="text"
                  lang="en"
                  dir="ltr"
                  autocomplete="off"
                  spellcheck="false"
                  maxlength="24"
                  value="${esc(mem.codeDraft || session.activeCode || '')}"
                  oninput="window.TACTIKOPS_PRO.onCodeInput(this.value)"
                  placeholder="TACTIK-XXXX-XXXX"
                  class="tactik-input flex-1 px-3 py-2 mono-num text-sm font-bold tracking-wider uppercase"
                />
                <button type="submit" id="btn-pro-activate" ${mem.activating ? 'disabled' : ''} class="btn-plan-save py-2 px-5 text-xs sm:text-sm shrink-0">
                  ${esc(mem.activating ? t('pro.activatingBtn') : t('pro.activateBtn'))}
                </button>
              </form>
            </div>

            <div class="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/[0.07]">
              <div class="flex flex-wrap items-center gap-2">
                ${sandboxActive ? `
                  <button type="button" id="btn-pro-sample-img" onclick="window.TACTIKOPS_PRO.loadSandboxTestImage()" class="quick-chip">
                    ${esc(t('pro.loadSampleBtn'))}
                  </button>
                ` : ''}
                ${mem.files.length > 0 ? `
                  <button type="button" onclick="window.TACTIKOPS_PRO.clearImage()" class="quick-chip quick-chip-clear">
                    ${esc(t('pro.clearFileBtn'))}
                  </button>
                ` : ''}
              </div>
              <span class="mono-num text-[11px] text-muted" dir="ltr">1–3 • PNG / JPEG / WebP • MAX 4MB</span>
            </div>

            <div class="pro-privacy-line" role="note">
              <svg class="w-4 h-4 text-accent shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                <polygon points="12,2 21,6 21,13 12,22 3,13 3,6" />
                <path d="M12 8v5M12 16h.01" stroke-linecap="square" />
              </svg>
              <p class="text-xs text-[#EAECEF]">${esc(t('pro.privacyLine'))}</p>
            </div>
          </div>
        </details>
      </div>
    `;

    if (window.TACTIKOPS_MOTION) {
      window.TACTIKOPS_MOTION.reveal(root);
      window.TACTIKOPS_MOTION.hydrateCounters(root);
    }
  }

  function handleFileSelect(files) {
    if (files && files.length > 0) ingestFiles(files);
  }

  function handleDrop(event) {
    const files = event?.dataTransfer?.files;
    if (files && files.length > 0) ingestFiles(files);
  }

  function handlePaste(event) {
    if (!isQaUnlocked()) return false;
    const proShell = document.getElementById('pro-shell');
    if (!proShell || proShell.classList.contains('hidden')) return false;
    const items = event?.clipboardData?.items;
    if (!items || !items.length) return false;
    const imageFiles = [];
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      if (it && it.kind === 'file' && String(it.type || '').startsWith('image/')) {
        const f = it.getAsFile();
        if (f) imageFiles.push(f);
      }
    }
    if (imageFiles.length === 0) return false;
    if (typeof event.preventDefault === 'function') event.preventDefault();
    ingestFiles(imageFiles).then(() => {
      if (!mem.errorMsg && typeof window.showToast === 'function') {
        window.showToast(t('visual.proPastedToast'), 'success');
      }
    });
    return true;
  }

  function clearImage() {
    clearTransientImages();
    mem.errorMsg = '';
    render();
  }

  return {
    hasQaUrlParam,
    isQaUnlocked,
    exitQaMode,
    render,
    rerender: render,
    onCodeInput,
    fillDemoGiftCode,
    activatePass,
    deactivatePass,
    setScanType,
    handleFileSelect,
    handleDrop,
    handlePaste,
    loadSandboxTestImage,
    removeQueuedImage,
    clearImage,
    onToggleControls,
    runVisionScan,
    applyBarracksToCalculator,
    copyBattleReport
  };
})();
