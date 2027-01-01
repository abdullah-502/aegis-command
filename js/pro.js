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
  const MAX_IMAGE_BYTES = 4 * 1024 * 1024; // 4 MB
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

  function exitQaMode() {
    try {
      sessionStorage.removeItem(QA_SESSION_KEY);
    } catch {}
    clearTransientImage();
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
    fileMeta: null,       // { name, sizeBytes, mimeType }
    imageBytes: null,     // Uint8Array held in RAM ONLY until scan completes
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

  function clearTransientImage() {
    mem.imageBytes = null;
    mem.fileMeta = null;
    const input = document.getElementById('pro-file-input');
    if (input) input.value = '';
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

  async function ingestFile(file) {
    mem.errorMsg = '';
    if (!file) return;
    if (file.size > MAX_IMAGE_BYTES) {
      clearTransientImage();
      mem.errorMsg = t('pro.errFileTooLarge');
      render();
      return;
    }
    try {
      const buf = new Uint8Array(await file.arrayBuffer());
      const detected = detectImageMime(buf);
      if (!detected) {
        clearTransientImage();
        mem.errorMsg = t('pro.errUnsupportedType');
        render();
        return;
      }
      mem.imageBytes = buf;
      mem.fileMeta = {
        name: String(file.name || 'screenshot.png').slice(0, 80),
        sizeBytes: buf.length,
        mimeType: detected
      };
      render();
    } catch {
      clearTransientImage();
      mem.errorMsg = t('pro.errReadFailed');
      render();
    }
  }

  function loadSandboxTestImage() {
    mem.errorMsg = '';
    mem.imageBytes = new Uint8Array(SAMPLE_PNG_BYTES);
    mem.fileMeta = {
      name: mem.scanType === 'battle_report' ? 'sample-battle-report.png' : 'sample-barracks-t9.png',
      sizeBytes: SAMPLE_PNG_BYTES.length,
      mimeType: 'image/png'
    };
    render();
    if (typeof window.showToast === 'function') {
      window.showToast(t('pro.sampleLoadedToast'), 'info');
    }
  }

  // -------------------------------------------------------------------
  // 4. ACTIVATION (Gift Pass / Pro Key — Worker API or Sandbox Simulator)
  // -------------------------------------------------------------------
  function fillDemoGiftCode() {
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
        // Local Sandbox QA Simulation (strictly mirrors Worker single-use Gift Pass Lock)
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
    clearTransientImage();
    persistSession();
    render();
  }

  // -------------------------------------------------------------------
  // 5. ZERO-RETENTION SCAN EXECUTION (RAM-Only Byte Drop in finally)
  // -------------------------------------------------------------------
  function buildSandboxResult(scanType, lang) {
    const isEn = lang === 'en';
    if (scanType === 'barracks_speedups') {
      return {
        unitClass: 'shielder',
        tier: 'T9',
        batchSize: 1250,
        batchHours: 7,
        batchMins: 40,
        batchSecs: 0,
        trainingSpeedPct: 185,
        totalSpeedupHours: 168.5,
        speedDays: 7,
        speedHours: 0,
        speedMins: 30,
        confidence: 0.96,
        notes: isEn
          ? 'Extracted T9 Infantry batch (1,250 troops / 7h 40m at 185% speed) + 7d 0h 30m total speedups.'
          : 'تم استخراج دفعة مشاة T9 (1,250 جندي / 7س 40د بسرعة 185%) + إجمالي تسريعات 7ي 0س 30د.'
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
    if (!mem.imageBytes || !mem.fileMeta) {
      mem.errorMsg = t('pro.errNeedImage');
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
    mem.scanning = true;
    render();

    try {
      if (apiBase && session.mode === 'api' && session.token) {
        const form = new FormData();
        const blob = new Blob([mem.imageBytes], { type: mem.fileMeta.mimeType });
        form.append('image', blob, mem.fileMeta.name);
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
        const data = buildSandboxResult(scanType, lang);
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
      // Zero-Retention: Drop image bytes immediately from RAM after scan
      clearTransientImage();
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

    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      navigator.clipboard.writeText(text)
        .then(() => { if (typeof window.showToast === 'function') window.showToast(toastMsg, 'success'); })
        .catch(() => fallbackCopy(text, toastMsg));
    } else {
      fallbackCopy(text, toastMsg);
    }
  }

  function fallbackCopy(text, toastMsg) {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
      if (typeof window.showToast === 'function') window.showToast(toastMsg, 'success');
    } catch {}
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

  function renderResultPanel() {
    if (!mem.lastScan || !mem.lastScan.data) return '';

    // Re-localize sandbox result cleanly if language was switched after scan
    let activeData = mem.lastScan.data;
    if (mem.lastScan.mode === 'sandbox' && mem.lastScan.lang !== getLang()) {
      activeData = buildSandboxResult(mem.lastScan.scanType, getLang());
      mem.lastScan.data = activeData;
      mem.lastScan.lang = getLang();
    }

    if (mem.lastScan.scanType === 'barracks_speedups') {
      const d = activeData;
      const confPct = Math.round((Number(d.confidence) || 0.9) * 100);
      return `
        <section id="pro-result-barracks" class="result-hero-chamfer space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span class="mono-num text-[11px] font-bold text-accent-2 uppercase tracking-wider block">${esc(t('pro.barracksResultTag'))}</span>
              <h3 class="font-display text-base sm:text-lg font-extrabold text-[#EAECEF]">${esc(t('pro.barracksResultTitle'))}</h3>
            </div>
            <div class="flex items-center gap-1.5">
              <span class="cal-status-badge is-calibrated">${esc(t('pro.zeroRetentionBadge'))}</span>
              <span class="cal-status-badge mono-num" dir="ltr">${confPct}%</span>
            </div>
          </div>

          <div class="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div class="pro-metric-cell">
              <span class="pro-metric-label">${esc(t('pro.metricUnitTier'))}</span>
              <strong class="pro-metric-val">${esc(getUnitLabel(d.unitClass))} <span class="mono-num text-accent-2">${esc(d.tier)}</span></strong>
            </div>
            <div class="pro-metric-cell">
              <span class="pro-metric-label">${esc(t('pro.metricBatch'))}</span>
              <strong class="pro-metric-val mono-num" dir="ltr">${fmtNum(d.batchSize)} / ${d.batchHours}h ${String(d.batchMins).padStart(2, '0')}m</strong>
            </div>
            <div class="pro-metric-cell">
              <span class="pro-metric-label">${esc(t('pro.metricSpeedPct'))}</span>
              <strong class="pro-metric-val mono-num text-accent-2" dir="ltr">${d.trainingSpeedPct}%</strong>
            </div>
            <div class="pro-metric-cell">
              <span class="pro-metric-label">${esc(t('pro.metricSpeedups'))}</span>
              <strong class="pro-metric-val mono-num" dir="ltr">${d.speedDays}d ${d.speedHours}h ${d.speedMins}m</strong>
              <span class="mono-num text-[11px] text-muted" dir="ltr">(${d.totalSpeedupHours}h)</span>
            </div>
          </div>

          <p class="text-xs text-[#B4BAC5] leading-relaxed">${esc(d.notes)}</p>

          <button type="button" id="btn-pro-apply-barracks" onclick="window.TACTIKOPS_PRO.applyBarracksToCalculator()" class="btn-molten w-full py-3 px-5 text-sm sm:text-base flex items-center justify-center gap-2">
            <span>${esc(t('pro.applyToCalcBtn'))}</span>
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
            <span class="mono-num text-[11px] text-muted" dir="ltr">${esc(d.troopRatio.ally)} vs ${esc(d.troopRatio.enemy)}</span>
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
            <span class="mono-num text-[10px] font-bold text-accent-2 tracking-wider">OPS-3</span>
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
          <span class="mono-num text-[11px] text-muted">TactikOps Pro • Zero-Retention Ops Brief</span>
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
    const planLabel = !session.activated
      ? t('pro.statusLocked')
      : (session.plan === 'gift_pass' ? t('pro.statusGiftActive') : t('pro.statusProActive'));

    root.innerHTML = `
      <div class="qa-preview-bar">
        <div class="flex items-center gap-2 min-w-0 flex-wrap">
          <span class="tab-soon-badge">QA</span>
          <span class="text-xs font-bold text-accent-2">${esc(t('pro.qaBannerLabel'))}</span>
          <span class="mono-num text-[11px] text-muted">${esc(apiBase ? 'API' : 'SANDBOX')}</span>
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

        <!-- Visual Scan Mode Switcher -->
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <button type="button" id="pro-mode-barracks" onclick="window.TACTIKOPS_PRO.setScanType('barracks_speedups')" class="mode-tab-btn ${mem.scanType === 'barracks_speedups' ? 'is-active' : ''}" aria-pressed="${mem.scanType === 'barracks_speedups'}">
            <span>${esc(t('pro.modeBarracks'))}</span>
          </button>
          <button type="button" id="pro-mode-battle" onclick="window.TACTIKOPS_PRO.setScanType('battle_report')" class="mode-tab-btn ${mem.scanType === 'battle_report' ? 'is-active' : ''}" aria-pressed="${mem.scanType === 'battle_report'}">
            <span>${esc(t('pro.modeBattle'))}</span>
          </button>
        </div>

        <!-- Drag & Drop / File Picker Zone -->
        <div
          id="pro-dropzone"
          class="pro-dropzone ${mem.fileMeta ? 'has-file' : ''}"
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
            class="hidden"
            onchange="window.TACTIKOPS_PRO.handleFileSelect(this.files)"
          />
          <svg class="w-6 h-6 text-accent-2 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
            <rect x="3" y="4" width="18" height="16" />
            <path d="M8 14l3-3 3 3 3-4 4 4" stroke-linecap="square" stroke-linejoin="miter" />
            <rect x="7" y="7" width="2" height="2" fill="currentColor" stroke="none" />
          </svg>
          ${mem.fileMeta ? `
            <div class="space-y-0.5 text-center">
              <strong class="text-xs sm:text-sm text-[#EAECEF] block break-all">${esc(mem.fileMeta.name)}</strong>
              <span class="mono-num text-[11px] text-[#34D399]" dir="ltr">${esc(mem.fileMeta.mimeType.replace('image/', '').toUpperCase())} • ${esc(formatBytes(mem.fileMeta.sizeBytes))} • RAM READY</span>
            </div>
          ` : `
            <div class="space-y-0.5 text-center">
              <strong class="text-xs sm:text-sm text-[#EAECEF] block">${esc(t('pro.dropTitle'))}</strong>
              <span class="text-[11px] text-muted block">${esc(t('pro.dropSub'))}</span>
            </div>
          `}
        </div>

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

        ${renderResultPanel()}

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
                  <strong class="mono-num text-xs text-[#34D399]">RAM-ONLY</strong>
                </div>
                <span class="text-[11px] text-muted">${esc(t('pro.lockPolicyHint'))}</span>
              </div>
            </div>

            <div class="tac-section space-y-2.5">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <label for="pro-code-input" class="text-xs font-bold text-[#B4BAC5]">${esc(t('pro.activateLabel'))}</label>
                <div class="flex items-center gap-2">
                  ${!apiBase ? `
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
                <button type="button" id="btn-pro-sample-img" onclick="window.TACTIKOPS_PRO.loadSandboxTestImage()" class="quick-chip">
                  ${esc(t('pro.loadSampleBtn'))}
                </button>
                ${mem.fileMeta ? `
                  <button type="button" onclick="window.TACTIKOPS_PRO.clearImage()" class="quick-chip quick-chip-clear">
                    ${esc(t('pro.clearFileBtn'))}
                  </button>
                ` : ''}
              </div>
              <span class="mono-num text-[11px] text-muted" dir="ltr">PNG / JPEG / WebP • MAX 4MB</span>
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
  }

  function handleFileSelect(files) {
    if (files && files[0]) ingestFile(files[0]);
  }

  function handleDrop(event) {
    const file = event?.dataTransfer?.files?.[0];
    if (file) ingestFile(file);
  }

  function clearImage() {
    clearTransientImage();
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
    loadSandboxTestImage,
    clearImage,
    onToggleControls,
    runVisionScan,
    applyBarracksToCalculator,
    copyBattleReport
  };
})();
