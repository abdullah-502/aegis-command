/* =====================================================================
   TactikOps — Smart Top-Up Comparator V2 (js/topup.js)
   Surgical Financial Precision Engine & Tactical Decision Radar
   6-Country Verified 2026 Store Matrix • Separated FX vs Cross-Border/DCC Fees
   Exact Division Bonus Math • Store Screen Price Override • 100% Clean Legal Routes
   ===================================================================== */
'use strict';

window.TACTIKOPS_TOPUP = (() => {
  const STORAGE_KEY = 'tactikops_topup_v2';
  const QA_SESSION_KEY = 'tactikops_qa_topup_v1';

  function hasQaUrlParam() {
    try {
      const params = new URLSearchParams(window.location.search);
      return params.get('lab') === 'topup';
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
    try {
      sessionStorage.removeItem(QA_SESSION_KEY);
    } catch {}
    try {
      const url = new URL(window.location.href);
      if (url.searchParams.has('lab')) {
        url.searchParams.delete('lab');
        const clean = url.pathname + (url.searchParams.toString() ? `?${url.searchParams.toString()}` : '') + url.hash;
        window.history.replaceState(null, '', clean);
      }
    } catch {}
    if (typeof window.syncTopupLockUi === 'function') {
      window.syncTopupLockUi();
    }
    render();
  }

  // Verified Late-2026 Regional Store Pricing Matrix & Standard Bank Fee Profiles
  const COUNTRIES = [
    {
      code: 'SA',
      currency: 'SAR',
      symbol: { ar: 'ر.س', en: 'SAR' },
      fxToLocal: 3.75,
      decimals: 2,
      vatRate: 0.15,
      taxInclusiveStore: true,
      inAppCrossBorderLocal: true,
      stdFxFeePct: 2.3,
      stdCrossBorderFeePct: 1.15,
      customStoreMult: 1.07,
      storeTiers: {
        '4.99': 19.99,
        '9.99': 39.99,
        '19.99': 89.99,
        '49.99': 199.99,
        '99.99': 399.99
      },
      shortName: { ar: 'السعودية', en: 'Saudi Arabia' },
      meta: 'SAR • 15% VAT incl.'
    },
    {
      code: 'AE',
      currency: 'AED',
      symbol: { ar: 'د.إ', en: 'AED' },
      fxToLocal: 3.6725,
      decimals: 2,
      vatRate: 0.05,
      taxInclusiveStore: true,
      inAppCrossBorderLocal: true,
      stdFxFeePct: 3.14,
      stdCrossBorderFeePct: 1.15,
      customStoreMult: 1.04,
      storeTiers: {
        '4.99': 19.99,
        '9.99': 39.99,
        '19.99': 74.99,
        '49.99': 189.99,
        '99.99': 369.99
      },
      shortName: { ar: 'الإمارات', en: 'UAE' },
      meta: 'AED • 5% VAT incl.'
    },
    {
      code: 'KW',
      currency: 'KWD',
      symbol: { ar: 'د.ك', en: 'KWD' },
      fxToLocal: 0.307,
      decimals: 3,
      vatRate: 0,
      taxInclusiveStore: false,
      inAppCrossBorderLocal: false,
      iosBilledInUsd: true,
      stdFxFeePct: 2.5,
      stdCrossBorderFeePct: 0,
      customStoreMult: 1.0,
      storeTiers: null,
      shortName: { ar: 'الكويت', en: 'Kuwait' },
      meta: 'KWD • 0% VAT'
    },
    {
      code: 'US',
      currency: 'USD',
      symbol: { ar: '$', en: '$' },
      fxToLocal: 1.0,
      decimals: 2,
      vatRate: 0,
      taxInclusiveStore: false,
      inAppCrossBorderLocal: false,
      stdFxFeePct: 3.0,
      stdCrossBorderFeePct: 0,
      customStoreMult: 1.0,
      storeTiers: null,
      shortName: { ar: 'أمريكا', en: 'United States' },
      meta: 'USD • Pre-tax'
    },
    {
      code: 'EU',
      currency: 'EUR',
      symbol: { ar: '€', en: 'EUR' },
      fxToLocal: 0.95,
      decimals: 2,
      vatRate: 0.20,
      taxInclusiveStore: true,
      inAppCrossBorderLocal: false,
      stdFxFeePct: 2.0,
      stdCrossBorderFeePct: 0,
      customStoreMult: 1.12,
      storeTiers: {
        '4.99': 5.99,
        '9.99': 9.99,
        '19.99': 22.99,
        '49.99': 59.99,
        '99.99': 99.99
      },
      shortName: { ar: 'أوروبا', en: 'Europe' },
      meta: 'EUR • ~20% VAT incl.'
    },
    {
      code: 'EG',
      currency: 'EGP',
      symbol: { ar: 'ج.م', en: 'EGP' },
      fxToLocal: 53.82,
      decimals: 2,
      vatRate: 0.14,
      taxInclusiveStore: true,
      inAppCrossBorderLocal: true,
      stdFxFeePct: 3.0,
      stdCrossBorderFeePct: 3.0,
      customStoreMult: 1.0,
      storeTiers: {
        '4.99': 249.99,
        '9.99': 499.99,
        '19.99': 999.99,
        '49.99': 2499.99,
        '99.99': 4999.99
      },
      shortName: { ar: 'مصر', en: 'Egypt' },
      meta: 'EGP • 3% FX/DCC'
    }
  ];

  const DEVICES = [
    { id: 'ios', iconKey: 'device_ios', short: 'iOS', title: { ar: 'App Store', en: 'App Store' }, tag: 'iOS', storeName: { ar: 'App Store', en: 'App Store' } },
    { id: 'android', iconKey: 'device_android', short: 'Android', title: { ar: 'Google Play', en: 'Google Play' }, tag: 'Android', storeName: { ar: 'Google Play', en: 'Google Play' } },
    { id: 'huawei', iconKey: 'device_huawei', short: 'Huawei', title: { ar: 'AppGallery', en: 'AppGallery' }, tag: 'Huawei', storeName: { ar: 'AppGallery', en: 'AppGallery' } },
    { id: 'pc', iconKey: 'device_pc', short: 'Web', title: { ar: 'PC / Web', en: 'PC / Web' }, tag: 'Web', storeName: { ar: 'متجر الويب الرسمي', en: 'Official Web Store' } }
  ];

  const PACK_PRESETS = [4.99, 9.99, 19.99, 49.99, 99.99];
  const MONTHLY_PRESETS = [1, 2, 4, 8, 12];
  const US_TAX_PRESETS = [0, 7, 9];

  const GAMER_MIN_TX_SAR = 50;
  const GAMER_CAP_SAR = 100;
  const GAMER_FALLBACK_FOREIGN_CB_PCT = 1.0;
  const GAMER_FALLBACK_LOCAL_CB_PCT = 0.6;

  const CARD_PRESETS = [
    {
      id: 'mada',
      iconKey: 'card_mada',
      saOnlyUi: true,
      short: { ar: 'بطاقة مدى / دفع محلي', en: 'Mada / Local Debit' }
    },
    {
      id: 'gamer',
      iconKey: 'card_gamer',
      short: { ar: 'بطاقة ألعاب / قيمرز', en: 'Gamer Card (10%)' }
    },
    {
      id: 'travel',
      iconKey: 'card_travel',
      short: { ar: 'بطاقة سفر / بنك رقمي', en: 'Travel / 0% FX Card' }
    },
    {
      id: 'standard',
      iconKey: 'card_standard',
      short: { ar: 'بطاقة بنك عادية', en: 'Standard Bank Card' }
    },
    {
      id: 'custom',
      iconKey: 'card_custom',
      short: { ar: 'مخصص', en: 'Custom Card' }
    }
  ];

  function t(key, vars) {
    return window.TACTIKOPS_I18N ? window.TACTIKOPS_I18N.t(key, vars) : key;
  }

  function getLang() {
    return window.TACTIKOPS_I18N ? window.TACTIKOPS_I18N.getLang() : 'ar';
  }

  function L(obj) {
    if (!obj) return '';
    if (typeof obj === 'string') return obj;
    const lang = getLang();
    return obj[lang] !== undefined ? obj[lang] : (obj.ar || obj.en || '');
  }

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function safeNum(val, fallback, min, max) {
    const cleaned = typeof val === 'string'
      ? val.replace(/[٠-٩]/g, d => String(d.charCodeAt(0) - 0x0660)).replace(/[۰-۹]/g, d => String(d.charCodeAt(0) - 0x06F0)).replace(/٫/g, '.').trim()
      : val;
    if (cleaned === '' || cleaned === null || cleaned === undefined) return fallback;
    const n = Number(cleaned);
    if (!Number.isFinite(n)) return fallback;
    return Math.min(max, Math.max(min, n));
  }

  function roundDec(val, dec) {
    const p = Math.pow(10, dec);
    return Math.round((Number(val) || 0) * p) / p;
  }

  function getCountry(code) {
    return COUNTRIES.find(c => c.code === code) || COUNTRIES[0];
  }

  function getDevice(id) {
    return DEVICES.find(d => d.id === id) || DEVICES[0];
  }

  function getCardPreset(id) {
    return CARD_PRESETS.find(c => c.id === id) || CARD_PRESETS[1];
  }

  function getFlagSvg(code, small = false) {
    const raw = window.TACTIKOPS_DATA?.COUNTRY_FLAGS?.[code] || '';
    if (!raw) return '';
    return small ? raw.replace('class="flag-svg"', 'class="flag-svg flag-svg-sm"') : raw;
  }

  function getTacticalSvg(key) {
    return window.TACTIKOPS_DATA?.TACTICAL_SVGS?.[key] || '';
  }

  function getEffectiveFx(country, overridesObj) {
    if (!country || country.code === 'US') return 1.0;
    const map = overridesObj || (st && st.fxOverrides) || {};
    const raw = map[country.code];
    if (raw !== undefined && raw !== null && raw !== '') {
      return safeNum(raw, country.fxToLocal, 0.001, 100000);
    }
    return country.fxToLocal;
  }

  function convertSarToCountry(sarVal, country, fxOverride) {
    if (!sarVal || sarVal <= 0) return 0;
    if (country.code === 'SA') return sarVal;
    const fx = Number.isFinite(fxOverride) && fxOverride > 0 ? fxOverride : getEffectiveFx(country);
    const raw = (sarVal / 3.75) * fx;
    return country.decimals === 3 ? Math.round(raw * 10) / 10 : Math.round(raw);
  }

  function getPresetCardParams(presetId, country, fx) {
    if (presetId === 'mada') {
      return {
        cashbackPct: 0,
        minTxLocal: 0,
        cashbackCapLocal: 0,
        fxFeePct: 0,
        crossBorderLocalFeePct: 0
      };
    }
    if (presetId === 'gamer') {
      return {
        cashbackPct: 10,
        minTxLocal: convertSarToCountry(GAMER_MIN_TX_SAR, country, fx),
        cashbackCapLocal: convertSarToCountry(GAMER_CAP_SAR, country, fx),
        fxFeePct: country.code === 'SA' ? 2.3 : country.stdFxFeePct,
        crossBorderLocalFeePct: country.code === 'SA' ? 1.15 : country.stdCrossBorderFeePct
      };
    }
    if (presetId === 'travel') {
      return {
        cashbackPct: 0,
        minTxLocal: 0,
        cashbackCapLocal: 0,
        fxFeePct: 0,
        crossBorderLocalFeePct: 0
      };
    }
    // 'standard' adapts automatically to each country's real bank fee profile
    return {
      cashbackPct: 0,
      minTxLocal: 0,
      cashbackCapLocal: 0,
      fxFeePct: country.stdFxFeePct,
      crossBorderLocalFeePct: country.stdCrossBorderFeePct
    };
  }

  function defaultState() {
    return {
      country: 'SA',
      device: 'ios',
      currencyMode: 'local', // 'local' | 'usd'
      packPreset: '19.99',
      customPackUsd: 19.99,
      customPackLocal: 89.99,
      customInputSource: 'usd', // 'local' | 'usd'
      storePriceOverrideLocal: null,
      usStateTaxPct: 0,
      monthlyCount: 4,
      cardPreset: 'gamer',
      cashbackPct: 10,
      minTxLocal: 50,
      cashbackCapLocal: 100,
      fxFeePct: 2.3,
      crossBorderLocalFeePct: 1.15,
      webBonusPct: 5.0,
      voucherDiscountPct: 2.5,
      appGalleryPointsPct: 0,
      fxOverrides: {}
    };
  }

  function loadState() {
    const def = defaultState();
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return def;
      const p = JSON.parse(raw);
      const merged = { ...def, ...p };
      if (!COUNTRIES.some(c => c.code === merged.country)) merged.country = def.country;
      if (!DEVICES.some(d => d.id === merged.device)) merged.device = def.device;

      const country = getCountry(merged.country);
      if (country.code === 'US') {
        merged.currencyMode = 'usd';
      } else if (merged.currencyMode !== 'local' && merged.currencyMode !== 'usd') {
        merged.currencyMode = 'local';
      }

      const cleanFx = {};
      if (p.fxOverrides && typeof p.fxOverrides === 'object') {
        for (const c of COUNTRIES) {
          if (c.code === 'US') continue;
          const v = Number(p.fxOverrides[c.code]);
          if (Number.isFinite(v) && v >= 0.001 && v <= 100000) {
            cleanFx[c.code] = v;
          }
        }
      }
      merged.fxOverrides = cleanFx;

      const fx = getEffectiveFx(country, cleanFx);
      const validPresets = [...PACK_PRESETS.map(String), 'custom'];
      if (!validPresets.includes(String(merged.packPreset))) merged.packPreset = def.packPreset;
      merged.packPreset = String(merged.packPreset);
      merged.customPackUsd = safeNum(merged.customPackUsd, 19.99, 0.01, 100000);
      merged.customPackLocal = safeNum(merged.customPackLocal, roundDec(merged.customPackUsd * fx, country.decimals), 0.01, 10000000);
      merged.customInputSource = merged.customInputSource === 'local' ? 'local' : 'usd';

      if (p.storePriceOverrideLocal !== null && p.storePriceOverrideLocal !== undefined && p.storePriceOverrideLocal !== '') {
        const ov = Number(p.storePriceOverrideLocal);
        merged.storePriceOverrideLocal = (Number.isFinite(ov) && ov >= 0.01 && ov <= 10000000) ? ov : null;
      } else {
        merged.storePriceOverrideLocal = null;
      }

      merged.usStateTaxPct = safeNum(merged.usStateTaxPct, 0, 0, 20);
      merged.monthlyCount = Math.round(safeNum(merged.monthlyCount, 4, 1, 20));
      if (!CARD_PRESETS.some(c => c.id === merged.cardPreset)) merged.cardPreset = def.cardPreset;

      merged.cashbackPct = safeNum(merged.cashbackPct, def.cashbackPct, 0, 50);
      merged.minTxLocal = safeNum(merged.minTxLocal, 0, 0, 1000000);
      merged.cashbackCapLocal = safeNum(merged.cashbackCapLocal, def.cashbackCapLocal, 0, 1000000);
      merged.fxFeePct = safeNum(merged.fxFeePct, def.fxFeePct, 0, 25);
      merged.crossBorderLocalFeePct = safeNum(merged.crossBorderLocalFeePct, def.crossBorderLocalFeePct, 0, 25);
      merged.webBonusPct = safeNum(merged.webBonusPct, def.webBonusPct, 0, 50);
      merged.voucherDiscountPct = safeNum(merged.voucherDiscountPct, def.voucherDiscountPct, 0, 50);
      merged.appGalleryPointsPct = safeNum(merged.appGalleryPointsPct, 0, 0, 50);
      return merged;
    } catch {
      return def;
    }
  }

  let st = loadState();
  let currentStep = 1; // 1: Country/Device, 2: Pack/Monthly, 3: Card (+Advanced), 4: Comparison Output
  let advancedOpen = false;
  let overrideEditorOpen = Boolean(st.storePriceOverrideLocal);
  let confirmTimer = null;
  let lastComputed = null;

  function persist() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(st)); } catch {}
  }

  function reducedMotion() {
    return Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  function isLocalDisplay(country) {
    return Boolean(country && country.code !== 'US' && st.currencyMode !== 'usd');
  }

  function getActiveCurrencyCode(country) {
    return isLocalDisplay(country) ? country.currency : 'USD';
  }

  function getActiveCurrencySymbol(country) {
    return isLocalDisplay(country) ? L(country.symbol) : '$';
  }

  function fmtUsd(amount) {
    const n = Number(amount);
    const safe = Number.isFinite(n) ? n : 0;
    return `$${safe.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }

  function fmtLocal(amount, country) {
    const n = Number(amount);
    const safe = Number.isFinite(n) ? n : 0;
    if (!country || country.code === 'US') return fmtUsd(safe);
    const dec = country.decimals;
    const sym = L(country.symbol);
    const numStr = safe.toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec });
    return `${numStr} ${sym}`;
  }

  function fmtDisplay(localAmount, country, fx) {
    const safe = Number.isFinite(Number(localAmount)) ? Number(localAmount) : 0;
    if (isLocalDisplay(country)) {
      return fmtLocal(safe, country);
    }
    const rate = fx && fx > 0 ? fx : getEffectiveFx(country);
    return fmtUsd(safe / rate);
  }

  function fmtSignedDisplay(localAmount, country, fx) {
    const raw = Number.isFinite(Number(localAmount)) ? Number(localAmount) : 0;
    const useLocal = isLocalDisplay(country);
    const rate = fx && fx > 0 ? fx : getEffectiveFx(country);
    const val = useLocal ? raw : (raw / rate);
    const sign = val > 0.0005 ? '+' : (val < -0.0005 ? '-' : '');
    const absVal = Math.abs(val);
    if (!useLocal || country.code === 'US') {
      return `${sign}$${absVal.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    }
    const numStr = absVal.toLocaleString('en-US', { minimumFractionDigits: country.decimals, maximumFractionDigits: country.decimals });
    return `${sign}${numStr} ${L(country.symbol)}`;
  }

  function fmtPct(n) {
    const v = Number(n);
    if (!Number.isFinite(v)) return '0%';
    return `${Number(v.toFixed(2))}%`;
  }

  function getCardPresetSub(cp, country, fx) {
    const isAr = getLang() === 'ar';
    const params = getPresetCardParams(cp.id, country, fx);
    if (cp.id === 'mada') {
      return isAr
        ? '0% دولي • 0% عابر حدود • 0% كاش باك'
        : '0% FX • 0% cross-border • 0% cashback';
    }
    if (cp.id === 'gamer') {
      const capStr = country.code === 'US' ? `$${params.cashbackCapLocal}` : `${params.cashbackCapLocal} ${L(country.symbol)}`;
      const minStr = country.code === 'US' ? `$${params.minTxLocal}` : `${params.minTxLocal} ${L(country.symbol)}`;
      const cbPart = params.crossBorderLocalFeePct > 0
        ? (isAr ? ` • ${params.crossBorderLocalFeePct}% محلي خارجي` : ` • ${params.crossBorderLocalFeePct}% cross-border`)
        : '';
      return isAr
        ? `10% (≥${minStr}) • سقف ${capStr} • ${params.fxFeePct}% FX${cbPart}`
        : `10% (≥${minStr}) • ${capStr} cap • ${params.fxFeePct}% FX${cbPart}`;
    }
    if (cp.id === 'travel') {
      return isAr ? '0% FX حقيقي • 0% عابر حدود' : '0% real FX • 0% cross-border';
    }
    if (cp.id === 'standard') {
      const parts = [];
      if (params.fxFeePct > 0) parts.push(`${params.fxFeePct}% FX`);
      if (params.crossBorderLocalFeePct > 0) {
        parts.push(country.code === 'EG'
          ? `${params.crossBorderLocalFeePct}% DCC`
          : (isAr ? `${params.crossBorderLocalFeePct}% عابر حدود` : `${params.crossBorderLocalFeePct}% cross-border`));
      }
      return isAr
        ? `0% كاش باك • ${parts.join(' + ') || '0% رسوم'}`
        : `0% cashback • ${parts.join(' + ') || '0% fees'}`;
    }
    return isAr ? 'كاش باك، حد أدنى، سقف، FX وعابر حدود' : 'Edit cashback, min tx, cap, FX & DCC';
  }

  function getRouteSvg(id) {
    const svgs = window.TACTIKOPS_DATA?.TACTICAL_SVGS || {};
    if (id === 'web_official') return svgs.route_web || '';
    if (id === 'voucher') return svgs.route_voucher || '';
    if (id === 'inapp_card') return svgs.route_inapp || '';
    return svgs.route_baseline || '';
  }

  // Determine exact billing layer: foreign currency (FX) vs cross-border local (DCC) vs domestic
  function getChannelBilling(country, device, routeId) {
    if (routeId === 'web_official' || routeId === 'voucher') {
      const isForeignCurrency = country.currency !== 'USD';
      return {
        billingCurrency: 'USD',
        isForeignCurrency,
        isCrossBorderLocal: false
      };
    }

    // In-app store or baseline route
    if (device.id === 'pc') {
      const isForeignCurrency = country.currency !== 'USD';
      return {
        billingCurrency: 'USD',
        isForeignCurrency,
        isCrossBorderLocal: false
      };
    }

    // Critical Kuwait distinction: App Store (iOS) bills in USD; Google Play bills locally in KWD
    if (country.code === 'KW') {
      if (device.id === 'android') {
        return {
          billingCurrency: 'KWD',
          isForeignCurrency: false,
          isCrossBorderLocal: false
        };
      }
      return {
        billingCurrency: 'USD',
        isForeignCurrency: true,
        isCrossBorderLocal: false
      };
    }

    return {
      billingCurrency: country.currency,
      isForeignCurrency: false,
      isCrossBorderLocal: Boolean(country.inAppCrossBorderLocal)
    };
  }

  function getStoreTierPrice(country, packKey, fx, usStateTaxPct) {
    const key = String(packKey);
    if (country.code === 'US') {
      const usd = safeNum(packKey, 19.99, 0.01, 100000);
      return roundDec(usd * (1 + (safeNum(usStateTaxPct, 0, 0, 20) / 100)), 2);
    }
    if (country.storeTiers && Object.prototype.hasOwnProperty.call(country.storeTiers, key)) {
      return country.storeTiers[key];
    }
    const usd = safeNum(packKey, 19.99, 0.01, 100000);
    return roundDec(usd * fx * (country.customStoreMult || 1), country.decimals);
  }

  function resolvePackAmounts(country, fx) {
    if (st.packPreset === 'custom') {
      if (st.customInputSource === 'local' && country.code !== 'US') {
        const baseLocal = safeNum(st.customPackLocal, roundDec(19.99 * fx, country.decimals), 0.01, 10000000);
        const packUsd = baseLocal / fx;
        return { packUsd, baseLocal };
      }
      const packUsd = safeNum(st.customPackUsd, 19.99, 0.01, 100000);
      return { packUsd, baseLocal: packUsd * fx };
    }
    const packUsd = safeNum(st.packPreset, 19.99, 0.01, 100000);
    return { packUsd, baseLocal: packUsd * fx };
  }

  function resolveStoreGrossLocal(country, device, fx, packUsd, baseLocal, usStateTaxPct) {
    if (st.storePriceOverrideLocal !== null && Number.isFinite(Number(st.storePriceOverrideLocal)) && Number(st.storePriceOverrideLocal) >= 0.01) {
      return roundDec(Number(st.storePriceOverrideLocal), country.decimals);
    }
    if (device.id === 'pc') {
      if (country.code === 'US') {
        return roundDec(packUsd * (1 + usStateTaxPct / 100), 2);
      }
      return roundDec(packUsd * fx, country.decimals);
    }
    if (country.code === 'US') {
      return roundDec(packUsd * (1 + usStateTaxPct / 100), 2);
    }
    if (st.packPreset !== 'custom' && country.storeTiers && Object.prototype.hasOwnProperty.call(country.storeTiers, st.packPreset)) {
      return country.storeTiers[st.packPreset];
    }
    if (st.packPreset === 'custom' && st.customInputSource === 'local') {
      return roundDec(baseLocal, country.decimals);
    }
    return roundDec(packUsd * fx * (country.customStoreMult || 1), country.decimals);
  }

  function computeCashback(grossLocal, monthlyCount, cashbackPct, cashbackCapLocal, opts = {}) {
    if (grossLocal <= 0 || monthlyCount <= 0) {
      return { perTx: 0, monthlyTotal: 0, capReached: false, belowMinTx: false, appliedCbPct: 0, capSpendThreshold: 0 };
    }

    let effectiveCbPct = safeNum(cashbackPct, 0, 0, 50);
    let belowMinTx = false;
    const minTxLocal = safeNum(opts.minTxLocal, 0, 0, 1000000);

    if (effectiveCbPct > 0 && minTxLocal > 0 && grossLocal < minTxLocal - 0.0001) {
      belowMinTx = true;
      if (opts.isGamerFallback) {
        effectiveCbPct = opts.isForeignCurrency ? GAMER_FALLBACK_FOREIGN_CB_PCT : GAMER_FALLBACK_LOCAL_CB_PCT;
      } else {
        effectiveCbPct = 0;
      }
    }

    if (effectiveCbPct <= 0) {
      return { perTx: 0, monthlyTotal: 0, capReached: false, belowMinTx, appliedCbPct: 0, capSpendThreshold: 0 };
    }

    const uncappedMonthly = grossLocal * monthlyCount * (effectiveCbPct / 100);
    let actualMonthly = uncappedMonthly;
    let capReached = false;
    const capSpendThreshold = cashbackCapLocal > 0 ? (cashbackCapLocal / (effectiveCbPct / 100)) : 0;

    if (cashbackCapLocal > 0 && uncappedMonthly > cashbackCapLocal + 0.0001) {
      actualMonthly = cashbackCapLocal;
      capReached = true;
    }

    return {
      perTx: actualMonthly / monthlyCount,
      monthlyTotal: actualMonthly,
      capReached,
      belowMinTx,
      appliedCbPct: effectiveCbPct,
      capSpendThreshold
    };
  }

  function computeRadarAlerts(context) {
    const {
      country, device, fx, monthlyCount, routes, best,
      cardCbPct, cardMinTx, cardCbCap, cardFxRate, webBonusPct
    } = context;

    const alerts = [];

    // 0. Saudi Arabia $19.99 Pack Pricing Gap (89.99 SAR vs 2x $9.99 = 79.98 SAR, ~10 SAR cheaper)
    if (country.code === 'SA' && st.packPreset === '19.99' && device.id !== 'pc') {
      const twoNinePacks = roundDec((country.storeTiers['9.99'] || 39.99) * 2, 2);
      const activeSingle = roundDec(context.storeGrossLocal || country.storeTiers['19.99'] || 89.99, 2);
      const diffSar = roundDec(activeSingle - twoNinePacks, 2);
      if (diffSar >= 1) {
        alerts.push({
          id: 'sa_pack19_split',
          severity: 'warn',
          title: t('topup.radarSaPack19Title'),
          body: t('topup.radarSaPack19Body', {
            single: fmtDisplay(activeSingle, country, fx),
            twoPacks: fmtDisplay(twoNinePacks, country, fx),
            diff: fmtDisplay(diffSar, country, fx)
          }),
          metrics: { activeSingle, twoNinePacks, diffSar }
        });
      }
    }

    // 0b. High-Spend Profile (500+ SAR / $135+ monthly) Cashback Cap & Split-Card Alert
    let profileSpendTier = '';
    try {
      const rawProf = localStorage.getItem('tactikops_profile_v1');
      if (rawProf) {
        const parsedProf = JSON.parse(rawProf);
        profileSpendTier = String(parsedProf?.spendTier || '');
      }
    } catch {}
    if (profileSpendTier === '500_2000' || profileSpendTier === '2000_plus') {
      const capDisplay = cardCbCap > 0
        ? fmtDisplay(cardCbCap, country, fx)
        : fmtDisplay(convertSarToCountry(GAMER_CAP_SAR, country, fx), country, fx);
      alerts.push({
        id: 'profile_high_spend',
        severity: 'strategy',
        title: t('topup.radarHighSpendTitle'),
        body: t('topup.radarHighSpendBody', { cap: capDisplay })
      });
    }

    // 1. Minimum Spend Basket Trap (e.g. 50 SAR Gamer Card min when pack < 50 SAR)
    const trapRoute = (!best.isBaseline && best.belowMinTx)
      ? best
      : routes.find(r => !r.isBaseline && r.belowMinTx);

    if (trapRoute && cardMinTx > 0 && cardCbPct > 0) {
      const g = trapRoute.grossLocal;
      const expectedSingleCb = g * (cardCbPct / 100);
      const cappedSingleExpected = cardCbCap > 0
        ? Math.min(expectedSingleCb, cardCbCap / Math.max(1, monthlyCount))
        : expectedSingleCb;
      const lossPerTx = Math.max(0, cappedSingleExpected - trapRoute.cashbackPerTx);

      const bundleCount = Math.max(2, Math.ceil(cardMinTx / Math.max(0.01, g)));
      const bundleGross = g * bundleCount;
      const separateBundleCb = trapRoute.cashbackPerTx * bundleCount;
      const combinedBundleCbRaw = bundleGross * (cardCbPct / 100);
      const combinedBundleCb = cardCbCap > 0 ? Math.min(cardCbCap, combinedBundleCbRaw) : combinedBundleCbRaw;
      const instantBundleGain = Math.max(0, combinedBundleCb - separateBundleCb);

      if (lossPerTx > 0.001 || instantBundleGain > 0.001) {
        alerts.push({
          id: 'basket_trap',
          severity: 'warn',
          title: t('topup.radarBasketTrapTitle', { min: fmtDisplay(cardMinTx, country, fx) }),
          body: t('topup.radarBasketTrapBody', {
            single: fmtDisplay(g, country, fx),
            loss: fmtDisplay(lossPerTx, country, fx),
            count: bundleCount,
            bundle: fmtDisplay(bundleGross, country, fx),
            gain: fmtDisplay(instantBundleGain, country, fx)
          }),
          metrics: { lossPerTx, bundleCount, bundleGross, instantBundleGain }
        });
      }
    }

    // 2. Split-Card Strategy (monthly spend exceeds cashback cap on a card that charges FX/cross-border fees)
    const splitRoute = (!best.isBaseline && best.capReached && best.feeRate > 0)
      ? best
      : routes.find(r => !r.isBaseline && r.capReached && r.feeRate > 0);

    if (splitRoute && cardCbCap > 0 && splitRoute.appliedCbPct > 0) {
      const totalMonthlyGross = splitRoute.grossLocal * monthlyCount;
      const capSpend = cardCbCap / (splitRoute.appliedCbPct / 100);
      const excessSpend = Math.max(0, totalMonthlyGross - capSpend);
      const monthlyExtraSavings = excessSpend * splitRoute.feeRate;
      const annualExtraSavings = monthlyExtraSavings * 12;

      if (excessSpend > 0.01 && monthlyExtraSavings >= 0.01) {
        alerts.push({
          id: 'split_card',
          severity: 'strategy',
          title: t('topup.radarSplitTitle'),
          body: t('topup.radarSplitBody', {
            total: fmtDisplay(totalMonthlyGross, country, fx),
            capSpend: fmtDisplay(capSpend, country, fx),
            excess: fmtDisplay(excessSpend, country, fx),
            monthly: fmtDisplay(monthlyExtraSavings, country, fx),
            annual: fmtDisplay(annualExtraSavings, country, fx)
          }),
          metrics: { totalMonthlyGross, capSpend, excessSpend, monthlyExtraSavings, annualExtraSavings }
        });
      }
    }

    // 3. MCC Verification for Gamer Card on App Store / Google Play
    if (st.cardPreset === 'gamer' && (device.id === 'ios' || device.id === 'android')) {
      alerts.push({
        id: 'mcc_check',
        severity: 'info',
        title: t('topup.radarMccTitle'),
        body: t('topup.radarMccBody', { pct: Number(cardCbPct.toFixed(1)) })
      });
    }

    // 4. Special Country Alerts: Kuwait + iOS (USD billing) & Egypt (3% FX/DCC + limits)
    if (country.code === 'KW' && device.id === 'ios') {
      const inAppRoute = routes.find(r => r.id === 'inapp_card');
      const saveTx = inAppRoute ? inAppRoute.feeLocal : 0;
      const saveMo = saveTx * monthlyCount;
      alerts.push({
        id: 'country_kw_ios',
        severity: cardFxRate > 0 ? 'warn' : 'info',
        title: t('topup.radarKwIosTitle'),
        body: cardFxRate > 0 && saveTx > 0.0005
          ? t('topup.radarKwIosBody', {
              saveTx: fmtDisplay(saveTx, country, fx),
              saveMo: fmtDisplay(saveMo, country, fx)
            })
          : t('topup.radarKwIosZeroBody'),
        metrics: { saveTx, saveMo }
      });
    } else if (country.code === 'EG') {
      alerts.push({
        id: 'country_eg_dcc',
        severity: 'info',
        title: t('topup.radarEgTitle'),
        body: t('topup.radarEgBody')
      });
    }

    // 5. Official Web Top-Up Center Event Points Reminder
    if (webBonusPct > 0) {
      alerts.push({
        id: 'web_event_note',
        severity: 'info',
        title: t('topup.radarWebTitle'),
        body: t('topup.radarWebBody', { pct: Number(webBonusPct.toFixed(1)) })
      });
    }

    return alerts;
  }

  function computeAllRoutes() {
    const country = getCountry(st.country);
    const device = getDevice(st.device);
    const fx = getEffectiveFx(country);
    const usStateTaxPct = country.code === 'US' ? safeNum(st.usStateTaxPct, 0, 0, 20) : 0;
    const monthlyCount = Math.round(safeNum(st.monthlyCount, 4, 1, 20));
    const { packUsd, baseLocal } = resolvePackAmounts(country, fx);

    const storeGrossLocal = resolveStoreGrossLocal(country, device, fx, packUsd, baseLocal, usStateTaxPct);
    const webGrossLocal = roundDec(packUsd * fx, country.decimals);

    const webBonusPct = safeNum(st.webBonusPct, 5, 0, 50);
    const webBonusMult = 1 + (webBonusPct / 100);

    const voucherDiscountPct = safeNum(st.voucherDiscountPct, 2.5, 0, 50);
    const voucherDiscMult = Math.max(0.1, 1 - (voucherDiscountPct / 100));
    const voucherGrossLocal = roundDec(webGrossLocal * voucherDiscMult, country.decimals);

    const appGalleryPointsPct = device.id === 'huawei' ? safeNum(st.appGalleryPointsPct, 0, 0, 50) : 0;
    const appGalleryMult = 1 + (appGalleryPointsPct / 100);

    const cardFxRate = safeNum(st.fxFeePct, 0, 0, 25) / 100;
    const cardCrossBorderRate = safeNum(st.crossBorderLocalFeePct, 0, 0, 25) / 100;
    const cardCbPct = safeNum(st.cashbackPct, 0, 0, 50);
    const cardCbCap = safeNum(st.cashbackCapLocal, 0, 0, 1000000);
    const cardMinTx = safeNum(st.minTxLocal, 0, 0, 1000000);
    const isGamerFallback = st.cardPreset === 'gamer';

    // Baseline = In-App Store with Country's Standard Bank Card (0% cashback)
    const baselineBilling = getChannelBilling(country, device, 'baseline');
    const baselineFeeRate = baselineBilling.isForeignCurrency
      ? (country.stdFxFeePct / 100)
      : (baselineBilling.isCrossBorderLocal ? (country.stdCrossBorderFeePct / 100) : 0);
    const baselineEffectiveLocal = Math.max(0.01, storeGrossLocal * (1 + baselineFeeRate));

    function buildRoute(opts) {
      const billing = getChannelBilling(country, device, opts.id);
      const grossLocal = Math.max(0.01, Number(opts.grossLocal) || 0.01);

      let feeRate = 0;
      let feeType = 'none'; // 'fx' | 'cross_border' | 'none'
      if (billing.isForeignCurrency) {
        feeRate = opts.fxFeeRate;
        feeType = feeRate > 0 ? 'fx' : 'none';
      } else if (billing.isCrossBorderLocal) {
        feeRate = opts.crossBorderFeeRate;
        feeType = feeRate > 0 ? 'cross_border' : 'none';
      }

      const feeLocal = grossLocal * feeRate;

      const cb = computeCashback(grossLocal, monthlyCount, opts.cbPct, opts.cbCap, {
        minTxLocal: opts.minTxLocal,
        isGamerFallback: Boolean(opts.isGamerFallback),
        isForeignCurrency: billing.isForeignCurrency
      });

      const netCostLocal = Math.max(0.01, grossLocal + feeLocal - cb.perTx);
      const valueMult = Math.max(1, Number(opts.valueMult) || 1);
      // Exact division formula: EffectiveCost = NetPaid / (1 + bonusPct)
      const effectiveCostLocal = Math.max(0.01, netCostLocal / valueMult);

      const savingsPerTx = baselineEffectiveLocal - effectiveCostLocal;
      const savingsMonthly = savingsPerTx * monthlyCount;
      const savingsAnnual = savingsMonthly * 12;
      const savingsPct = baselineEffectiveLocal > 0 ? (savingsPerTx / baselineEffectiveLocal) * 100 : 0;

      return {
        id: opts.id,
        title: opts.title,
        subtitle: opts.subtitle,
        safetyBadge: opts.safetyBadge,
        isBaseline: Boolean(opts.isBaseline),
        billingCurrency: billing.billingCurrency,
        isForeignCurrency: billing.isForeignCurrency,
        isCrossBorderLocal: billing.isCrossBorderLocal,
        grossLocal,
        feeRate,
        feeType,
        feeLocal,
        fxLocal: feeLocal, // backward-compatible alias
        cashbackPerTx: cb.perTx,
        cashbackMonthly: cb.monthlyTotal,
        capReached: cb.capReached,
        belowMinTx: cb.belowMinTx,
        appliedCbPct: cb.appliedCbPct,
        netCostLocal,
        effectiveCostLocal,
        valueMult,
        bonusPct: opts.bonusPct || 0,
        bonusKind: opts.bonusKind || null, // 'web' | 'appgallery' | null
        savingsPerTx,
        savingsMonthly,
        savingsAnnual,
        savingsPct
      };
    }

    const storeLabel = L(device.storeName);

    const routes = [
      buildRoute({
        id: 'web_official',
        title: t('topup.routeWebTitle'),
        subtitle: t('topup.routeWebSub', { bonus: Number(webBonusPct.toFixed(1)) }),
        safetyBadge: t('topup.safetyOfficial'),
        grossLocal: webGrossLocal,
        fxFeeRate: cardFxRate,
        crossBorderFeeRate: cardCrossBorderRate,
        cbPct: cardCbPct,
        cbCap: cardCbCap,
        minTxLocal: cardMinTx,
        isGamerFallback,
        valueMult: webBonusMult,
        bonusPct: webBonusPct,
        bonusKind: webBonusPct > 0 ? 'web' : null
      }),
      buildRoute({
        id: 'voucher',
        title: t('topup.routeVoucherTitle'),
        subtitle: t('topup.routeVoucherSub', { disc: Number(voucherDiscountPct.toFixed(1)) }),
        safetyBadge: t('topup.safetyVoucher'),
        grossLocal: voucherGrossLocal,
        fxFeeRate: cardFxRate,
        crossBorderFeeRate: cardCrossBorderRate,
        cbPct: cardCbPct,
        cbCap: cardCbCap,
        minTxLocal: cardMinTx,
        isGamerFallback,
        valueMult: 1
      }),
      buildRoute({
        id: 'inapp_card',
        title: t('topup.routeInAppTitle', { store: storeLabel }),
        subtitle: t('topup.routeInAppSub', { country: L(country.shortName) }),
        safetyBadge: t('topup.safetyOfficial'),
        grossLocal: storeGrossLocal,
        fxFeeRate: cardFxRate,
        crossBorderFeeRate: cardCrossBorderRate,
        cbPct: cardCbPct,
        cbCap: cardCbCap,
        minTxLocal: cardMinTx,
        isGamerFallback,
        valueMult: appGalleryMult,
        bonusPct: appGalleryPointsPct,
        bonusKind: appGalleryPointsPct > 0 ? 'appgallery' : null
      }),
      buildRoute({
        id: 'baseline',
        title: t('topup.routeBaselineTitle', { store: storeLabel }),
        subtitle: t('topup.routeBaselineSub', { country: L(country.shortName) }),
        safetyBadge: t('topup.safetyBaseline'),
        isBaseline: true,
        grossLocal: storeGrossLocal,
        fxFeeRate: country.stdFxFeePct / 100,
        crossBorderFeeRate: country.stdCrossBorderFeePct / 100,
        cbPct: 0,
        cbCap: 0,
        minTxLocal: 0,
        isGamerFallback: false,
        valueMult: 1
      })
    ];

    routes.sort((a, b) => {
      const diff = a.effectiveCostLocal - b.effectiveCostLocal;
      if (Math.abs(diff) > 0.0001) return diff;
      const tieOrder = { web_official: 0, voucher: 1, inapp_card: 2, baseline: 3 };
      return (tieOrder[a.id] ?? 9) - (tieOrder[b.id] ?? 9);
    });

    const best = routes[0];
    const baseline = routes.find(r => r.isBaseline) || routes[routes.length - 1];

    const radarAlerts = computeRadarAlerts({
      country,
      device,
      fx,
      monthlyCount,
      storeGrossLocal,
      routes,
      best,
      cardCbPct,
      cardMinTx,
      cardCbCap,
      cardFxRate,
      webBonusPct
    });

    return {
      country,
      device,
      fx,
      usStateTaxPct,
      packUsd,
      baseLocal,
      baseGrossLocal: storeGrossLocal,
      storeGrossLocal,
      webGrossLocal,
      storeOverrideActive: st.storePriceOverrideLocal !== null,
      monthlyCount,
      routes,
      best,
      baseline,
      radarAlerts
    };
  }

  function renderCurrencyToggleHtml(country) {
    if (country.code === 'US') {
      return `
        <div class="currency-toggle-static" aria-label="USD">
          ${getFlagSvg('US', true)}
          <span class="mono-num">USD $</span>
        </div>
      `;
    }
    const localOn = isLocalDisplay(country);
    return `
      <div class="currency-toggle" role="group" aria-label="${esc(t('topup.currencyToggleAria'))}">
        <button type="button" id="topup-cur-local" onclick="TACTIKOPS_TOPUP.setCurrencyMode('local')" class="currency-toggle-btn ${localOn ? 'is-active' : ''}" aria-pressed="${localOn}">
          ${getFlagSvg(country.code, true)}
          <span class="mono-num">${esc(country.currency)}</span>
        </button>
        <button type="button" id="topup-cur-usd" onclick="TACTIKOPS_TOPUP.setCurrencyMode('usd')" class="currency-toggle-btn ${!localOn ? 'is-active' : ''}" aria-pressed="${!localOn}">
          ${getTacticalSvg('currency_usd')}
          <span class="mono-num">USD $</span>
        </button>
      </div>
    `;
  }

  function renderUsStateTaxHtml(country) {
    if (country.code !== 'US') return '';
    const tax = safeNum(st.usStateTaxPct, 0, 0, 20);
    const chips = US_TAX_PRESETS.map(p => `
      <button type="button" data-us-tax="${p}" onclick="TACTIKOPS_TOPUP.setUsStateTax(${p})" class="quick-chip mono-num ${Math.abs(tax - p) < 0.001 ? 'border-accent text-[#EAECEF]' : ''}">${p}%</button>
    `).join('');

    return `
      <div class="p-2.5 rounded bg-[#080A0D] border border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div class="min-w-0">
          <label for="topup-us-tax" class="text-xs font-bold text-[#EAECEF] block">${esc(t('topup.usStateTaxLabel'))}</label>
          <span class="mono-num text-[11px] text-muted">${esc(fmtPct(tax))}</span>
        </div>
        <div class="flex flex-wrap items-center gap-1.5 shrink-0">
          ${chips}
          <input id="topup-us-tax" type="number" lang="en" inputmode="decimal" min="0" max="20" step="0.25" value="${tax}" placeholder="${esc(t('topup.usStateTaxCustomPh'))}" onchange="TACTIKOPS_TOPUP.setUsStateTax(this.value)" class="tactik-input w-20 px-2 py-1 mono-num text-xs font-bold text-center" dir="ltr" />
          <span class="mono-num text-xs text-muted">%</span>
        </div>
      </div>
    `;
  }

  function renderStoreOverrideHtml(country, device, storeGrossLocal) {
    const isActive = st.storePriceOverrideLocal !== null;
    const isOpen = overrideEditorOpen || isActive;
    const step = country.decimals === 3 ? '0.001' : '0.01';
    const curVal = isActive ? roundDec(st.storePriceOverrideLocal, country.decimals) : roundDec(storeGrossLocal, country.decimals);

    return `
      <div class="pt-1 space-y-2">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <button type="button" id="topup-override-toggle" onclick="TACTIKOPS_TOPUP.toggleStoreOverrideEditor()" class="override-trigger-btn ${isActive ? 'is-active' : ''}">
            <span class="mono-num text-[11px] font-bold">${esc(isActive ? `${t('topup.overrideActiveBadge')}: ${fmtLocal(curVal, country)}` : t('topup.overrideToggleBtn'))}</span>
          </button>
          ${isActive ? `
            <button type="button" id="topup-override-clear" onclick="TACTIKOPS_TOPUP.clearStorePriceOverride()" class="text-[11px] font-bold text-[#F87171] hover:text-[#FCA5A5] transition-colors">
              ${esc(t('topup.overrideClearBtn'))}
            </button>
          ` : ''}
        </div>
        ${isOpen ? `
          <div class="p-2.5 rounded bg-[#080A0D] border ${isActive ? 'border-accent/60' : 'border-white/[0.08]'} flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div class="min-w-0">
              <label for="topup-store-override" class="text-xs font-bold text-[#EAECEF] block">${esc(t('topup.overrideInputLabel', { store: L(device.storeName), cur: country.currency }))}</label>
              <span class="text-[11px] text-muted">${esc(t('topup.overrideHint'))}</span>
            </div>
            <div class="flex items-center gap-2 shrink-0">
              <input id="topup-store-override" type="number" lang="en" inputmode="decimal" min="0.01" max="10000000" step="${step}" value="${curVal}" onchange="TACTIKOPS_TOPUP.setStorePriceOverride(this.value)" class="tactik-input w-28 px-2.5 py-1.5 mono-num text-sm font-bold text-center" dir="ltr" />
              <span class="mono-num text-xs font-bold text-accent-2">${esc(country.currency)}</span>
            </div>
          </div>
        ` : ''}
      </div>
    `;
  }

  function renderAdvancedDrawerHtml(country, device, fx, storeGrossLocal) {
    const showFxInput = country.code !== 'US';
    const fxStep = country.decimals === 3 ? '0.001' : '0.01';
    const isHuawei = device.id === 'huawei';
    const isOverride = st.storePriceOverrideLocal !== null;

    return `
      <details id="topup-advanced-drawer" class="adv-drawer" ${advancedOpen ? 'open' : ''} ontoggle="TACTIKOPS_TOPUP.onToggleAdvanced(this.open)">
        <summary>
          <span>${esc(t('topup.advTitle'))}</span>
          <span class="flex items-center gap-2 text-xs text-muted">
            <span class="hidden sm:inline">${esc(t('topup.advHint'))}</span>
            <svg class="w-4 h-4 adv-chevron" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <path d="M5 7.5L10 12.5L15 7.5" stroke-linecap="square" />
            </svg>
          </span>
        </summary>
        <div class="adv-drawer-body space-y-3">
          ${showFxInput ? `
            <div class="p-2.5 rounded bg-[#080A0D] border border-white/[0.07] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div class="flex items-center gap-2 min-w-0">
                ${getFlagSvg(country.code, true)}
                <div class="min-w-0">
                  <label for="topup-fx-rate" class="text-xs font-bold text-[#EAECEF] block">${esc(t('topup.fxRateLabel'))}</label>
                  <span class="mono-num text-[11px] text-accent-2">${esc(t('topup.fxEstBadge'))} • <span dir="ltr" class="inline-block">1 USD = ${fx} ${country.currency}</span></span>
                </div>
              </div>
              <div class="flex items-center gap-2 shrink-0">
                <input id="topup-fx-rate" type="number" lang="en" inputmode="decimal" min="0.001" max="100000" step="${fxStep}" value="${fx}" onchange="TACTIKOPS_TOPUP.setFxRate(this.value)" class="tactik-input w-28 px-2.5 py-1.5 mono-num text-sm font-bold text-center" dir="ltr" />
                <span class="mono-num text-xs font-bold text-muted">${esc(country.currency)}</span>
              </div>
            </div>
          ` : renderUsStateTaxHtml(country)}

          <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div>
              <label for="topup-cb-pct" class="text-xs font-bold text-[#B4BAC5] block mb-1">${esc(t('topup.cbPctLabel'))}</label>
              <input id="topup-cb-pct" type="number" lang="en" inputmode="decimal" min="0" max="50" step="0.5" value="${st.cashbackPct}" onchange="TACTIKOPS_TOPUP.setCardField('cashbackPct', this.value)" class="tactik-input w-full px-3 py-2 mono-num text-sm font-bold text-center" dir="ltr" />
            </div>
            <div>
              <label for="topup-cb-min" class="text-xs font-bold text-[#B4BAC5] block mb-1">${esc(t('topup.cbMinTxLabel', { cur: country.currency }))}</label>
              <input id="topup-cb-min" type="number" lang="en" inputmode="decimal" min="0" max="1000000" step="1" value="${st.minTxLocal}" onchange="TACTIKOPS_TOPUP.setCardField('minTxLocal', this.value)" class="tactik-input w-full px-3 py-2 mono-num text-sm font-bold text-center" dir="ltr" />
            </div>
            <div>
              <label for="topup-cb-cap" class="text-xs font-bold text-[#B4BAC5] block mb-1">${esc(t('topup.cbCapLabel', { cur: country.currency }))}</label>
              <input id="topup-cb-cap" type="number" lang="en" inputmode="decimal" min="0" max="1000000" step="1" value="${st.cashbackCapLocal}" onchange="TACTIKOPS_TOPUP.setCardField('cashbackCapLocal', this.value)" class="tactik-input w-full px-3 py-2 mono-num text-sm font-bold text-center" dir="ltr" />
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label for="topup-fx-pct" class="text-xs font-bold text-[#B4BAC5] block mb-1">${esc(t('topup.fxPctLabel'))}</label>
              <input id="topup-fx-pct" type="number" lang="en" inputmode="decimal" min="0" max="25" step="0.05" value="${st.fxFeePct}" onchange="TACTIKOPS_TOPUP.setCardField('fxFeePct', this.value)" class="tactik-input w-full px-3 py-2 mono-num text-sm font-bold text-center" dir="ltr" />
            </div>
            <div>
              <label for="topup-cross-pct" class="text-xs font-bold text-[#B4BAC5] block mb-1">${esc(t('topup.crossBorderPctLabel'))}</label>
              <input id="topup-cross-pct" type="number" lang="en" inputmode="decimal" min="0" max="25" step="0.05" value="${st.crossBorderLocalFeePct}" onchange="TACTIKOPS_TOPUP.setCardField('crossBorderLocalFeePct', this.value)" class="tactik-input w-full px-3 py-2 mono-num text-sm font-bold text-center" dir="ltr" />
            </div>
          </div>

          <div class="grid grid-cols-1 ${isHuawei ? 'sm:grid-cols-3' : 'sm:grid-cols-2'} gap-2.5 pt-2 border-t border-white/[0.07]">
            <div>
              <label for="topup-web-bonus" class="text-xs font-bold text-[#B4BAC5] block mb-1">${esc(t('topup.webBonusLabel'))}</label>
              <input id="topup-web-bonus" type="number" lang="en" inputmode="decimal" min="0" max="50" step="0.5" value="${st.webBonusPct}" onchange="TACTIKOPS_TOPUP.setRateField('webBonusPct', this.value)" class="tactik-input w-full px-3 py-2 mono-num text-sm font-bold text-center" dir="ltr" />
            </div>
            <div>
              <label for="topup-voucher-disc" class="text-xs font-bold text-[#B4BAC5] block mb-1">${esc(t('topup.voucherDiscLabel'))}</label>
              <input id="topup-voucher-disc" type="number" lang="en" inputmode="decimal" min="0" max="50" step="0.5" value="${st.voucherDiscountPct}" onchange="TACTIKOPS_TOPUP.setRateField('voucherDiscountPct', this.value)" class="tactik-input w-full px-3 py-2 mono-num text-sm font-bold text-center" dir="ltr" />
            </div>
            ${isHuawei ? `
              <div>
                <div class="flex items-center justify-between gap-1 mb-1">
                  <label for="topup-appgallery-pts" class="text-xs font-bold text-[#B4BAC5] truncate">${esc(t('topup.appGalleryPointsLabel'))}</label>
                </div>
                <input id="topup-appgallery-pts" type="number" lang="en" inputmode="decimal" min="0" max="50" step="0.5" value="${st.appGalleryPointsPct}" onchange="TACTIKOPS_TOPUP.setRateField('appGalleryPointsPct', this.value)" class="tactik-input w-full px-3 py-2 mono-num text-sm font-bold text-center" dir="ltr" />
                <span class="mono-num text-[10px] text-accent-2 block mt-0.5">${esc(t('topup.appGalleryEstBadge'))}</span>
              </div>
            ` : ''}
          </div>

          ${currentStep === 4 ? `
            <div class="pt-2 border-t border-white/[0.07] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div class="min-w-0">
                <label for="topup-store-override-adv" class="text-xs font-bold text-[#B4BAC5] block">${esc(t('topup.overrideInputLabel', { store: L(device.storeName), cur: country.currency }))}</label>
                <span class="text-[11px] text-muted">${esc(t('topup.overrideHint'))}</span>
              </div>
              <div class="flex items-center gap-2 shrink-0">
                <input id="topup-store-override-adv" type="number" lang="en" inputmode="decimal" min="0.01" max="10000000" step="${fxStep}" value="${roundDec(storeGrossLocal, country.decimals)}" onchange="TACTIKOPS_TOPUP.setStorePriceOverride(this.value)" class="tactik-input w-28 px-2.5 py-1.5 mono-num text-sm font-bold text-center" dir="ltr" />
                ${isOverride ? `<button type="button" onclick="TACTIKOPS_TOPUP.clearStorePriceOverride()" class="text-xs font-bold text-[#F87171]">${esc(t('topup.overrideClearBtn'))}</button>` : ''}
              </div>
            </div>
          ` : ''}
        </div>
      </details>
    `;
  }

  function renderRadarHtml(alerts) {
    if (!alerts || alerts.length === 0) return '';
    const itemsHtml = alerts.map(a => {
      const sevClass = a.severity === 'warn'
        ? 'is-warn'
        : (a.severity === 'strategy' ? 'is-strategy' : 'is-info');
      return `
        <li class="radar-item ${sevClass}" data-radar-id="${esc(a.id)}">
          <span class="radar-pip" aria-hidden="true"></span>
          <div class="min-w-0 space-y-0.5">
            <strong class="text-xs font-extrabold text-[#EAECEF] block leading-snug">${esc(a.title)}</strong>
            <p class="text-[11.5px] text-[#B4BAC5] leading-relaxed">${esc(a.body)}</p>
          </div>
        </li>
      `;
    }).join('');

    return `
      <aside id="topup-tactical-radar" class="tactical-radar" aria-label="${esc(t('topup.radarTitle'))}">
        <div class="tactical-radar-head">
          <div class="flex items-center gap-2 min-w-0 text-accent">
            ${getTacticalSvg('radar_icon')}
            <h3 class="font-display text-xs sm:text-sm font-extrabold text-[#EAECEF] truncate">${esc(t('topup.radarTitle'))}</h3>
          </div>
          <span class="mono-num text-[10px] font-bold tracking-widest text-accent-2 uppercase">${esc(t('topup.radarTag'))} • ${alerts.length}</span>
        </div>
        <ul class="tactical-radar-list">${itemsHtml}</ul>
      </aside>
    `;
  }

  function renderRoutesHtml(data) {
    const { country, fx, monthlyCount, routes, best } = data;
    const isAr = getLang() === 'ar';

    return routes.map((r, idx) => {
      const isBest = idx === 0;
      const rankNum = idx + 1;
      const savingsClass = r.savingsPerTx > 0.005 ? 'text-[#34D399]' : (r.savingsPerTx < -0.005 ? 'text-[#F87171]' : 'text-muted');
      const barWidth = Math.max(12, Math.min(100, Math.round((best.effectiveCostLocal / Math.max(0.01, r.effectiveCostLocal)) * 100)));
      const savePctTag = (!r.isBaseline && r.savingsPct > 0.1)
        ? t('topup.savePctLabel', { pct: r.savingsPct.toFixed(1) })
        : t('topup.baselineZero');

      const billingTag = r.isForeignCurrency
        ? t('topup.billingForeignTag')
        : (r.isCrossBorderLocal ? t('topup.billingLocalCrossTag') : t('topup.billingLocalDomesticTag'));

      const feeLabel = r.feeType === 'fx'
        ? `${t('topup.bkFx')} (${fmtPct(r.feeRate * 100)})`
        : (r.feeType === 'cross_border'
            ? `${t('topup.bkCross')} (${fmtPct(r.feeRate * 100)})`
            : t('topup.bkFeeZero'));

      const minTxStr = fmtDisplay(st.minTxLocal, country, fx);
      const effectiveLine = r.bonusPct > 0
        ? (r.bonusKind === 'appgallery'
            ? t('topup.effectiveAfterPoints', { val: fmtDisplay(r.effectiveCostLocal, country, fx), pct: Number(r.bonusPct.toFixed(1)) })
            : t('topup.effectiveAfterBonus', { val: fmtDisplay(r.effectiveCostLocal, country, fx), pct: Number(r.bonusPct.toFixed(1)) }))
        : '';

      return `
        <div class="topup-route-row ${isBest ? 'is-best' : ''} space-y-3" data-route="${esc(r.id)}">
          <div class="flex flex-col sm:flex-row sm:items-start justify-between gap-2.5">
            <div class="flex items-start gap-2.5 min-w-0">
              ${getRouteSvg(r.id)}
              <div class="min-w-0 space-y-0.5">
                <div class="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                  <span class="mono-num text-xs font-extrabold ${isBest ? 'text-accent' : 'text-muted'}">${isBest ? esc(t('topup.bestBadge')) : `#${rankNum}`}</span>
                  <span class="text-[11px] font-semibold text-muted">${esc(r.safetyBadge)}</span>
                  <span class="mono-num text-[10.5px] text-muted border border-white/[0.1] px-1.5 py-0.25 rounded-sm">${esc(billingTag)}</span>
                  ${r.capReached ? `<span class="mono-num text-[11px] font-bold text-accent-2">• ${esc(t('topup.capReachedBadge'))}</span>` : ''}
                  ${r.belowMinTx ? `<span class="inline-block text-[11px] font-bold text-[#F59E0B] bg-[#F59E0B]/10 border border-[#F59E0B]/30 px-1.5 py-0.5 rounded-sm">${esc(t('topup.gamerMinWarnBadge', { min: minTxStr, pct: Number(st.cashbackPct.toFixed(1)) }))} (${r.appliedCbPct}%)</span>` : ''}
                </div>
                <h3 class="font-display text-sm sm:text-base font-extrabold text-[#EAECEF] leading-snug">${esc(r.title)}</h3>
                <p class="text-xs text-muted">${esc(r.subtitle)}</p>
              </div>
            </div>

            <div class="flex items-baseline justify-between sm:block ${isAr ? 'sm:text-left' : 'sm:text-right'} shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-white/[0.06] gap-2">
              <span class="text-[11px] text-muted sm:block">${esc(t('topup.netCostLabel'))}</span>
              <div class="${isAr ? 'text-left' : 'text-right'}">
                <span class="tabular-big text-lg sm:text-xl font-extrabold ${isBest ? 'text-accent-2' : 'text-[#EAECEF]'} inline-block ltr-num" dir="ltr">${esc(fmtDisplay(r.netCostLocal, country, fx))}</span>
                ${effectiveLine ? `<span class="mono-num text-[11px] font-bold text-[#34D399] block mt-0.5">${esc(effectiveLine)}</span>` : ''}
              </div>
            </div>
          </div>

          <div class="space-y-1">
            <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] mono-num">
              <span class="${savingsClass} font-bold">${esc(savePctTag)}</span>
              <span class="text-muted">${esc(t('topup.instantSavingsLabel'))}: <strong class="${savingsClass} inline-block ltr-num" dir="ltr">${r.isBaseline ? esc(t('topup.baselineZero')) : esc(fmtSignedDisplay(r.savingsPerTx, country, fx))}</strong></span>
            </div>
            <div class="kinetic-bar-track">
              <div class="kinetic-bar-fill ${isBest ? 'is-winner' : ''}" data-bar-scale="${(barWidth / 100).toFixed(3)}" style="transform: scaleX(${(barWidth / 100).toFixed(3)})"></div>
            </div>
          </div>

          <div class="topup-breakdown-bars text-[11px] mono-num text-muted">
            <div class="space-y-1">
              <div class="flex items-center justify-between gap-1">
                <span>${esc(t('topup.bkBase'))}</span>
                <span class="text-[#EAECEF] ltr-num" dir="ltr">${esc(fmtDisplay(r.grossLocal, country, fx))}</span>
              </div>
              <div class="kinetic-bar-track">
                <div class="kinetic-bar-fill" data-bar-scale="${Math.min(1, Math.max(0.08, r.grossLocal / Math.max(0.01, data.baseline.netCostLocal))).toFixed(3)}" style="transform: scaleX(${Math.min(1, Math.max(0.08, r.grossLocal / Math.max(0.01, data.baseline.netCostLocal))).toFixed(3)})"></div>
              </div>
            </div>
            <div class="space-y-1">
              <div class="flex items-center justify-between gap-1">
                <span class="truncate">${esc(feeLabel)}</span>
                <span class="${r.feeLocal > 0.005 ? 'text-[#F87171]' : 'text-[#34D399]'} ltr-num" dir="ltr">+${esc(fmtDisplay(r.feeLocal, country, fx))}</span>
              </div>
              <div class="kinetic-bar-track">
                <div class="kinetic-bar-fill ${r.feeLocal > 0.005 ? 'is-danger' : 'is-ok'}" data-bar-scale="${r.feeLocal > 0.005 ? Math.min(1, Math.max(0.12, (r.feeRate / 0.05))).toFixed(3) : '0.04'}" style="transform: scaleX(${r.feeLocal > 0.005 ? Math.min(1, Math.max(0.12, (r.feeRate / 0.05))).toFixed(3) : '0.04'})"></div>
              </div>
            </div>
            <div class="space-y-1">
              <div class="flex items-center justify-between gap-1">
                <span>${esc(t('topup.bkCb'))}</span>
                <span class="${r.cashbackPerTx > 0.005 ? 'text-[#34D399]' : 'text-muted'} ltr-num" dir="ltr">-${esc(fmtDisplay(r.cashbackPerTx, country, fx))}</span>
              </div>
              <div class="kinetic-bar-track">
                <div class="kinetic-bar-fill is-ok" data-bar-scale="${r.cashbackPerTx > 0.005 ? Math.min(1, Math.max(0.12, r.cashbackPerTx / Math.max(0.01, r.grossLocal * 0.12))).toFixed(3) : '0.03'}" style="transform: scaleX(${r.cashbackPerTx > 0.005 ? Math.min(1, Math.max(0.12, r.cashbackPerTx / Math.max(0.01, r.grossLocal * 0.12))).toFixed(3) : '0.03'})"></div>
              </div>
            </div>
          </div>

          <div class="flex flex-wrap items-center justify-end gap-x-4 gap-y-1 pt-1 text-[11px] mono-num">
            <span class="${savingsClass} font-bold">${esc(t('topup.annualSavingsLabel', { count: monthlyCount }))}: <span class="inline-block ltr-num" dir="ltr">${r.isBaseline ? '—' : esc(fmtSignedDisplay(r.savingsAnnual, country, fx))}</span></span>
          </div>
        </div>
      `;
    }).join('');
  }

  function renderPackTrapVisualLoopHtml(country, fx) {
    const isSa = country.code === 'SA';
    const singleVal = isSa ? (country.storeTiers['19.99'] || 89.99) : roundDec(19.99 * fx, country.decimals);
    const doubleVal = isSa ? roundDec((country.storeTiers['9.99'] || 39.99) * 2, 2) : roundDec(9.99 * 2 * fx, country.decimals);
    const diffVal = roundDec(Math.max(0, singleVal - doubleVal), country.decimals);
    if (!isSa && diffVal < 0.01) return '';

    return `
      <div class="visual-loop-card space-y-2.5" aria-label="${esc(t('visual.topupTrapTitle'))}">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <span class="text-xs font-extrabold text-[#EAECEF]">${esc(t('visual.topupTrapTitle'))}</span>
          <span class="mono-num text-[11px] font-bold text-[#34D399]">${esc(t('visual.topupTrapSave', { diff: fmtDisplay(diffVal || 10.01, country, fx) }))}</span>
        </div>
        <div class="pack-trap-loop">
          <div class="pack-trap-box is-trap">
            <span class="text-[10.5px] text-muted block">${esc(t('visual.topupTrapSingle'))}</span>
            <strong class="mono-num text-sm font-extrabold text-[#F87171] ltr-num" dir="ltr">${esc(fmtDisplay(singleVal, country, fx))}</strong>
          </div>
          <span class="mono-num text-xs font-extrabold text-accent-2 text-center">VS</span>
          <div class="pack-trap-box is-smart">
            <span class="text-[10.5px] text-muted block">${esc(t('visual.topupTrapDouble'))}</span>
            <strong class="mono-num text-sm font-extrabold text-[#34D399] ltr-num" dir="ltr">${esc(fmtDisplay(doubleVal, country, fx))}</strong>
          </div>
        </div>
      </div>
    `;
  }

  function renderThresholdGaugeHtml(data) {
    const { country, fx, best, monthlyCount } = data;
    const minTx = safeNum(st.minTxLocal, 0, 0, 1000000);
    const capLocal = safeNum(st.cashbackCapLocal, 0, 0, 1000000);
    const cbPct = safeNum(st.cashbackPct, 0, 0, 50);
    const targetMin = minTx > 0 ? minTx : convertSarToCountry(GAMER_MIN_TX_SAR, country, fx);
    const targetCap = capLocal > 0 ? capLocal : convertSarToCountry(GAMER_CAP_SAR, country, fx);

    const txGross = best.grossLocal;
    const minRatio = Math.max(0, Math.min(1, txGross / Math.max(0.01, targetMin)));
    const minQualified = txGross >= targetMin - 0.001;

    const monthlyCb = best.cashbackMonthly || 0;
    const capRatio = Math.max(0, Math.min(1, monthlyCb / Math.max(0.01, targetCap)));
    const arcLen = 126; // semi-circle r=40 circumference/2 = pi*40 ~= 125.66
    const minDash = (arcLen * (1 - minRatio)).toFixed(2);
    const capDash = (arcLen * (1 - capRatio)).toFixed(2);

    return `
      <div class="topup-gauge-grid">
        <div class="visual-loop-card flex items-center gap-3">
          <svg viewBox="0 0 100 58" class="w-20 h-12 shrink-0" aria-hidden="true">
            <path d="M 10 50 A 40 40 0 0 1 90 50" fill="none" stroke="rgba(255,255,255,0.09)" stroke-width="6" stroke-linecap="butt" />
            <path d="M 10 50 A 40 40 0 0 1 90 50" fill="none" stroke="${minQualified ? '#34D399' : '#F59E0B'}" stroke-width="6" stroke-linecap="butt" stroke-dasharray="${arcLen}" stroke-dashoffset="${minDash}" data-gauge-start="${arcLen}" data-gauge-target="${minDash}" />
          </svg>
          <div class="min-w-0 space-y-0.5">
            <span class="text-[11px] font-bold text-muted block">${esc(t('visual.topupMinTitle'))}</span>
            <strong class="mono-num text-xs font-extrabold ${minQualified ? 'text-[#34D399]' : 'text-[#F59E0B]'} block">
              ${esc(minQualified ? t('visual.topupMinHit', { pct: Number((cbPct || 10).toFixed(1)) }) : t('visual.topupMinMiss', { val: fmtDisplay(targetMin, country, fx) }))}
            </strong>
            <span class="mono-num text-[10.5px] text-muted ltr-num block" dir="ltr">${esc(fmtDisplay(txGross, country, fx))} / ${esc(fmtDisplay(targetMin, country, fx))}</span>
          </div>
        </div>

        <div class="visual-loop-card flex items-center gap-3">
          <svg viewBox="0 0 100 58" class="w-20 h-12 shrink-0" aria-hidden="true">
            <path d="M 10 50 A 40 40 0 0 1 90 50" fill="none" stroke="rgba(255,255,255,0.09)" stroke-width="6" stroke-linecap="butt" />
            <path d="M 10 50 A 40 40 0 0 1 90 50" fill="none" stroke="${best.capReached ? '#FF6B1A' : '#FFB067'}" stroke-width="6" stroke-linecap="butt" stroke-dasharray="${arcLen}" stroke-dashoffset="${capDash}" data-gauge-start="${arcLen}" data-gauge-target="${capDash}" />
          </svg>
          <div class="min-w-0 space-y-0.5">
            <span class="text-[11px] font-bold text-muted block">${esc(t('visual.topupCapTitle'))} (${monthlyCount}×)</span>
            <strong class="mono-num text-xs font-extrabold ${best.capReached ? 'text-accent' : 'text-[#EAECEF]'} block">
              ${esc(t('visual.topupCapUsed', { used: fmtDisplay(monthlyCb, country, fx), cap: fmtDisplay(targetCap, country, fx) }))}
            </strong>
            <span class="mono-num text-[10.5px] text-muted ltr-num block" dir="ltr">${Math.round(capRatio * 100)}%</span>
          </div>
        </div>
      </div>
    `;
  }

  function formatCrumbPackHtml(data) {
    const { country, fx, storeGrossLocal, monthlyCount } = data;
    return `<span class="mono-num ltr-num" dir="ltr">${esc(fmtDisplay(storeGrossLocal, country, fx))}</span><span class="opacity-45 mx-1" aria-hidden="true">•</span><span class="mono-num ltr-num" dir="ltr">${monthlyCount}×</span>`;
  }

  function renderLockedScreenHtml() {
    const voted = typeof window.hasVotedTool === 'function' && window.hasVotedTool('topup_comparator');
    return `
      <div class="topup-lock-stage">
        <!-- Non-interactive blurred wireframe preview (zero final numbers, inert + aria-hidden) -->
        <div class="topup-lock-preview" inert aria-hidden="true">
          <div class="flex items-center justify-between gap-3 pb-4 border-b border-white/[0.07]">
            <div class="h-3.5 w-32 bg-white/10 rounded-sm"></div>
            <div class="h-3.5 w-16 bg-white/10 rounded-sm"></div>
          </div>
          <div class="grid grid-cols-3 gap-2.5 pt-4">
            <div class="h-14 bg-[#12151A] border border-white/[0.08] rounded-sm"></div>
            <div class="h-14 bg-[#12151A] border border-white/[0.08] rounded-sm"></div>
            <div class="h-14 bg-[#12151A] border border-white/[0.08] rounded-sm"></div>
          </div>
          <div class="space-y-2.5 pt-4">
            <div class="h-20 bg-[#12151A] border border-white/[0.08] rounded-sm"></div>
            <div class="h-20 bg-[#12151A] border border-white/[0.08] rounded-sm"></div>
            <div class="h-16 bg-[#12151A] border border-white/[0.08] rounded-sm"></div>
          </div>
        </div>

        <!-- Sharp Matte Tactical Calibration Lock Overlay -->
        <div class="topup-lock-overlay">
          <div class="topup-lock-card">
            <div class="flex items-center justify-center gap-2 text-accent">
              <svg class="w-6 h-6 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" aria-hidden="true">
                <rect x="4" y="11" width="16" height="10" />
                <path stroke-linecap="square" d="M8 11V7a4 4 0 0 1 8 0v4" />
                <rect x="11" y="15" width="2" height="3" fill="currentColor" stroke="none" />
              </svg>
              <span class="topup-lock-tag mono-num text-[11px] font-bold uppercase tracking-widest text-accent-2">${esc(t('topup.lockTag'))}</span>
            </div>

            <div class="space-y-2 text-center">
              <h2 class="font-display text-lg sm:text-xl font-extrabold text-[#EAECEF] leading-snug">${esc(t('topup.lockTitle'))}</h2>
              <p class="text-xs sm:text-sm text-[#B4BAC5] leading-relaxed">${esc(t('topup.lockBody'))}</p>
            </div>

            <div class="pt-1 flex justify-center">
              <button type="button" id="btn-vote-topup-lock" onclick="voteTopupInterest()" ${voted ? 'disabled' : ''} class="${voted ? 'btn-ghost opacity-75 cursor-default' : 'btn-molten'} py-2.5 px-6 text-xs sm:text-sm font-bold">
                ${esc(voted ? t('topup.lockCtaDone') : t('topup.lockCta'))}
              </button>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function render() {
    const root = document.getElementById('topup-root');
    if (!root) return;

    if (!isQaUnlocked()) {
      root.innerHTML = renderLockedScreenHtml();
      return;
    }

    const data = computeAllRoutes();
    lastComputed = data;
    const { country, device, fx, packUsd, baseLocal, storeGrossLocal, monthlyCount, best, radarAlerts, usStateTaxPct } = data;
    const cardObj = getCardPreset(st.cardPreset);
    const useLocal = isLocalDisplay(country);
    const activeCurCode = getActiveCurrencyCode(country);

    const crumbs = [
      {
        step: 1,
        html: `${getFlagSvg(country.code, true)}<span>${esc(L(country.shortName))} • ${esc(device.short)}</span>`
      },
      {
        step: 2,
        html: formatCrumbPackHtml(data)
      },
      {
        step: 3,
        html: `<span>${esc(L(cardObj.short))}</span>`
      },
      {
        step: 4,
        html: `<span>${esc(t('topup.crumbResult'))}</span>`
      }
    ];

    const crumbsHtml = crumbs.map((c, idx) => {
      const isCurrent = currentStep === c.step;
      const isDone = currentStep > c.step;
      const cls = isCurrent ? 'is-current' : (isDone ? 'is-done' : '');
      const sep = idx > 0 ? '<span class="focus-crumb-sep" aria-hidden="true">/</span>' : '';
      return `${sep}<button type="button" id="topup-crumb-${c.step}" onclick="TACTIKOPS_TOPUP.goToStep(${c.step})" class="focus-crumb-btn ${cls}" ${isCurrent ? 'aria-current="step"' : ''}>${c.html}</button>`;
    }).join('');

    let bodyHtml = '';

    if (currentStep === 1) {
      const countryCards = COUNTRIES.map(c => {
        const active = c.code === st.country;
        return `
          <button type="button" data-country="${c.code}" onclick="TACTIKOPS_TOPUP.setCountry('${c.code}')" class="country-choice-btn ${active ? 'is-active' : ''}">
            ${getFlagSvg(c.code)}
            <div class="min-w-0">
              <strong class="text-sm block text-[#EAECEF] leading-tight truncate">${esc(L(c.shortName))}</strong>
              <span class="mono-num text-[11px] block mt-0.5 truncate ${active ? 'text-accent-2' : 'text-muted'}" dir="ltr">${esc(c.meta)}</span>
            </div>
          </button>
        `;
      }).join('');

      const deviceCards = DEVICES.map(d => {
        const active = d.id === st.device;
        return `
          <button type="button" data-device="${d.id}" onclick="TACTIKOPS_TOPUP.pickDeviceAndAdvance('${d.id}', this)" class="icon-choice-btn ${active ? 'is-active' : ''}">
            ${getTacticalSvg(d.iconKey)}
            <div class="min-w-0">
              <strong class="text-sm block text-[#EAECEF] leading-tight truncate">${esc(L(d.title))}</strong>
              <span class="mono-num text-[11px] block mt-0.5 ${active ? 'text-accent-2' : 'text-muted'}">${esc(d.tag)}</span>
            </div>
          </button>
        `;
      }).join('');

      bodyHtml = `
        <div class="space-y-5">
          <div class="space-y-0.5">
            <h2 class="font-display text-lg sm:text-xl font-extrabold text-[#EAECEF]">${esc(t('topup.step1Title'))}</h2>
            <p class="text-xs sm:text-sm text-muted">${esc(t('topup.step1Sub'))}</p>
          </div>

          <div class="space-y-2.5">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <span class="text-xs font-bold text-muted uppercase tracking-wider">${esc(t('topup.countryLabel'))}</span>
              ${country.code !== 'US' ? `<span class="mono-num text-xs text-muted ltr-num" dir="ltr">${esc(t('topup.countryNote', { fx: fx, cur: country.currency }))}</span>` : ''}
            </div>
            <div class="grid grid-cols-2 sm:grid-cols-3 gap-2">${countryCards}</div>
          </div>

          <div class="tac-section space-y-2.5">
            <span class="text-xs font-bold text-muted uppercase tracking-wider block">${esc(t('topup.deviceLabel'))}</span>
            <div class="grid grid-cols-2 gap-2">${deviceCards}</div>
          </div>

          <div class="pt-3 border-t border-white/[0.07] flex items-center justify-between gap-2">
            <button type="button" onclick="TACTIKOPS_TOPUP.goToStep(4)" class="btn-ghost py-2.5 px-4 text-xs sm:text-sm font-bold">${esc(t('topup.showResultsBtn'))}</button>
            <button type="button" onclick="TACTIKOPS_TOPUP.goToStep(2)" class="btn-molten py-2.5 px-6 text-sm">${esc(t('topup.nextBtn'))}</button>
          </div>
        </div>
      `;
    } else if (currentStep === 2) {
      const packBtns = PACK_PRESETS.map(p => {
        const active = st.packPreset === String(p);
        const tierLocal = getStoreTierPrice(country, p, fx, usStateTaxPct);
        const primaryPrice = useLocal ? fmtLocal(tierLocal, country) : fmtUsd(p);
        const subRef = useLocal
          ? fmtUsd(p)
          : (country.code !== 'US' ? `≈ ${fmtLocal(tierLocal, country)}` : (usStateTaxPct > 0 ? `+${usStateTaxPct}% → ${fmtUsd(tierLocal)}` : ''));
        return `
          <button type="button" data-pack="${p}" onclick="TACTIKOPS_TOPUP.pickPackAndAdvance('${p}', this)" class="pack-choice-btn ${active ? 'is-active' : ''}">
            <span class="mono-num text-sm sm:text-base font-extrabold block ltr-num" dir="ltr">${esc(primaryPrice)}</span>
            ${subRef ? `<span class="pack-ref-sub mono-num ltr-num" dir="ltr">${esc(subRef)}</span>` : ''}
          </button>
        `;
      }).join('') + `
        <button type="button" data-pack="custom" onclick="TACTIKOPS_TOPUP.setPackPreset('custom')" class="pack-choice-btn ${st.packPreset === 'custom' ? 'is-active' : ''}">
          <span class="text-xs sm:text-sm font-extrabold block">${esc(t('topup.customPackBtn'))}</span>
          <span class="pack-ref-sub mono-num">${esc(activeCurCode)}</span>
        </button>
      `;

      const customVal = useLocal
        ? roundDec(baseLocal, country.decimals)
        : roundDec(packUsd, 2);
      const customEqText = useLocal
        ? `≈ ${fmtUsd(packUsd)} USD`
        : (country.code !== 'US' ? `≈ ${fmtLocal(baseLocal, country)}` : '');

      const freqBtns = MONTHLY_PRESETS.map(cnt => `
        <button type="button" onclick="TACTIKOPS_TOPUP.setMonthlyCount(${cnt}, false)" class="quick-chip mono-num ${monthlyCount === cnt ? 'border-accent text-[#EAECEF]' : ''}">${cnt}×</button>
      `).join('');

      bodyHtml = `
        <div class="space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <h2 class="font-display text-lg sm:text-xl font-extrabold text-[#EAECEF]">${esc(t('topup.step2Title'))}</h2>
            ${renderCurrencyToggleHtml(country)}
          </div>

          <div class="space-y-2.5">
            <div class="grid grid-cols-2 sm:grid-cols-3 gap-2">${packBtns}</div>
            ${renderPackTrapVisualLoopHtml(country, fx)}

            ${st.packPreset === 'custom' ? `
              <div class="pt-2 flex flex-wrap items-center gap-2.5 p-3 rounded bg-[#080A0D] border border-white/[0.08]">
                <label for="topup-custom-amount" class="text-xs font-bold text-[#EAECEF] shrink-0">${esc(t('topup.customAmountLabel', { cur: getActiveCurrencySymbol(country) }))}</label>
                <div class="flex items-center gap-2">
                  <input id="topup-custom-amount" type="text" lang="en" inputmode="decimal" value="${customVal}" oninput="TACTIKOPS_TOPUP.onCustomAmountInput(this.value)" onchange="TACTIKOPS_TOPUP.commitCustomAmount(this.value)" class="tactik-input w-36 px-3 py-2 mono-num text-base font-extrabold text-center" dir="ltr" />
                  <span class="mono-num text-xs font-bold text-accent-2">${esc(activeCurCode)}</span>
                </div>
                ${customEqText ? `<span id="topup-custom-eq" class="mono-num text-xs text-muted ltr-num" dir="ltr">${esc(customEqText)}</span>` : ''}
              </div>
            ` : ''}
          </div>

          <button type="button" onclick="TACTIKOPS_TOPUP.goToStep(3)" class="btn-molten w-full py-3 px-6 text-sm">${esc(t('topup.nextBtn'))}</button>

          <details class="adv-drawer controls-drawer">
            <summary>
              <span>${esc(t('spatial.controlsLabel'))}</span>
              <span class="flex items-center gap-2 text-xs text-muted">
                <span id="topup-monthly-badge" class="mono-num text-[11px] font-bold text-accent-2">${monthlyCount}× / ${esc(t('topup.monthWord'))}</span>
                <svg class="w-4 h-4 adv-chevron" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                  <path d="M5 7.5L10 12.5L15 7.5" stroke-linecap="square" />
                </svg>
              </span>
            </summary>
            <div class="adv-drawer-body space-y-4">
              ${renderUsStateTaxHtml(country)}
              ${renderStoreOverrideHtml(country, device, storeGrossLocal)}

              <div class="tac-section space-y-2.5">
                <div class="flex items-center justify-between gap-2">
                  <label for="topup-monthly-count" class="text-xs font-bold text-muted uppercase tracking-wider">${esc(t('topup.monthlyLabel'))}</label>
                  <span class="mono-num text-xs font-bold text-accent-2">${monthlyCount}× / ${esc(t('topup.monthWord'))}</span>
                </div>
                <input id="topup-monthly-count" type="range" min="1" max="20" step="1" value="${monthlyCount}" oninput="TACTIKOPS_TOPUP.setMonthlyCount(this.value, true)" onchange="TACTIKOPS_TOPUP.setMonthlyCount(this.value, false)" class="w-full accent-[#FF6B1A] cursor-pointer" />
                <div class="flex flex-wrap gap-1.5">${freqBtns}</div>
              </div>

              <div class="pt-2 border-t border-white/[0.07]">
                <button type="button" onclick="TACTIKOPS_TOPUP.goToStep(1)" class="btn-ghost py-2 px-4 text-xs font-bold">${esc(t('topup.backBtn'))}</button>
              </div>
            </div>
          </details>
        </div>
      `;
    } else if (currentStep === 3) {
      const visiblePresets = CARD_PRESETS.filter(cp => !cp.saOnlyUi || country.code === 'SA');
      const cardBtns = visiblePresets.map(cp => {
        const active = cp.id === st.cardPreset;
        const isFeaturedMada = cp.id === 'mada' && country.code === 'SA';
        return `
          <button type="button" data-card="${cp.id}" onclick="TACTIKOPS_TOPUP.pickCardAndAdvance('${cp.id}', this)" class="icon-choice-btn ${active ? 'is-active' : ''} ${isFeaturedMada ? 'sm:col-span-2 card-mada-featured' : ''}">
            ${getTacticalSvg(cp.iconKey)}
            <div class="min-w-0 flex-1">
              <div class="flex flex-wrap items-center gap-2">
                <strong class="text-sm text-[#EAECEF] leading-snug">${esc(L(cp.short))}</strong>
                ${isFeaturedMada ? `<span class="mono-num text-[10px] font-bold text-[#34D399] border border-[#34D399]/35 bg-[#34D399]/10 px-1.5 py-0.25 rounded-sm">${esc(t('topup.madaFeaturedBadge'))}</span>` : ''}
              </div>
              <span class="text-xs block mt-0.5 ${active ? 'text-accent-2' : 'text-muted'}">${esc(getCardPresetSub(cp, country, fx))}</span>
            </div>
          </button>
        `;
      }).join('');

      bodyHtml = `
        <div class="space-y-5">
          <div class="flex flex-wrap items-start justify-between gap-3">
            <div class="space-y-0.5">
              <h2 class="font-display text-lg sm:text-xl font-extrabold text-[#EAECEF]">${esc(t('topup.step3Title'))}</h2>
              <p class="text-xs sm:text-sm text-muted">${esc(t('topup.step3Sub'))}</p>
            </div>
            ${renderCurrencyToggleHtml(country)}
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">${cardBtns}</div>

          ${renderAdvancedDrawerHtml(country, device, fx, storeGrossLocal)}

          <div class="pt-3 border-t border-white/[0.07] flex items-center justify-between gap-2">
            <button type="button" onclick="TACTIKOPS_TOPUP.goToStep(2)" class="btn-ghost py-2.5 px-5 text-sm font-bold">${esc(t('topup.backBtn'))}</button>
            <button type="button" id="btn-topup-compare" onclick="TACTIKOPS_TOPUP.goToStep(4)" class="btn-molten py-2.5 px-6 text-sm">${esc(t('topup.showResultsBtn'))}</button>
          </div>
        </div>
      `;
    } else {
      const packMetaHtml = useLocal
        ? `<span class="inline-block ltr-num" dir="ltr">${esc(fmtLocal(storeGrossLocal, country))}</span> <span class="inline-block ltr-num opacity-75" dir="ltr">(${esc(fmtUsd(packUsd))})</span> <span class="opacity-45">•</span> <span class="inline-block ltr-num" dir="ltr">${monthlyCount}×</span>`
        : `<span class="inline-block ltr-num" dir="ltr">${esc(fmtUsd(packUsd))}</span> <span class="opacity-45">•</span> <span class="inline-block ltr-num" dir="ltr">${monthlyCount}×</span>`;

      const bestEffNote = best.bonusPct > 0
        ? `<span class="mono-num text-[11px] font-bold text-[#34D399] block mt-1">${esc(best.bonusKind === 'appgallery'
            ? t('topup.effectiveAfterPoints', { val: fmtDisplay(best.effectiveCostLocal, country, fx), pct: Number(best.bonusPct.toFixed(1)) })
            : t('topup.effectiveAfterBonus', { val: fmtDisplay(best.effectiveCostLocal, country, fx), pct: Number(best.bonusPct.toFixed(1)) }))}</span>`
        : '';

      const bestNetRoll = useLocal ? best.netCostLocal : (best.netCostLocal / Math.max(0.0001, fx));
      const bestMoRoll = useLocal ? best.savingsMonthly : (best.savingsMonthly / Math.max(0.0001, fx));
      const bestYrRoll = useLocal ? best.savingsAnnual : (best.savingsAnnual / Math.max(0.0001, fx));
      const rollDec = useLocal ? country.decimals : 2;
      const rollPrefix = (!useLocal || country.code === 'US') ? '$' : '';
      const rollSuffix = (!useLocal || country.code === 'US') ? '' : ` ${L(country.symbol)}`;

      bodyHtml = `
        <div class="space-y-4">
          <!-- Chamfered #1 Winner Panel (Big Number + Currency Toggle) -->
          <div class="result-hero-chamfer">
            <div class="flex flex-wrap items-center justify-between gap-2.5">
              <div class="flex items-center gap-2 min-w-0">
                ${getFlagSvg(country.code, true)}
                <span class="mono-num text-xs font-bold text-accent-2">${esc(t('topup.kpiBestTitle'))}</span>
                ${data.storeOverrideActive ? `<span class="mono-num text-[10px] font-bold text-[#EAECEF] bg-white/10 px-1.5 py-0.5 rounded-sm">${esc(t('topup.overrideActiveBadge'))}</span>` : ''}
              </div>
              ${renderCurrencyToggleHtml(country)}
            </div>
            <div class="flex flex-wrap items-baseline justify-between gap-2 mt-1.5">
              <h2 class="font-display text-lg sm:text-xl font-extrabold text-[#EAECEF]">${esc(best.title)}</h2>
              <span class="mono-num text-xs text-muted flex items-center gap-1 flex-wrap">${packMetaHtml}</span>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-3 pt-3 border-t border-white/[0.07]">
              <div>
                <span class="text-[11px] text-muted block">${esc(t('topup.netCostLabel'))}</span>
                <strong class="tabular-big text-2xl sm:text-3xl font-extrabold text-[#EAECEF] inline-block mt-0.5 ltr-num" dir="ltr" data-roll-key="topup-net" data-roll-val="${bestNetRoll.toFixed(4)}" data-roll-dec="${rollDec}" data-roll-prefix="${esc(rollPrefix)}" data-roll-suffix="${esc(rollSuffix)}">${esc(fmtDisplay(best.netCostLocal, country, fx))}</strong>
                ${bestEffNote}
              </div>
              <div>
                <span class="text-[11px] text-muted block">${esc(t('topup.kpiMonthlyTitle', { count: monthlyCount }))}</span>
                <strong class="tabular-big text-2xl sm:text-3xl font-extrabold text-[#34D399] inline-block mt-0.5 ltr-num" dir="ltr" data-roll-key="topup-mo" data-roll-val="${bestMoRoll.toFixed(4)}" data-roll-dec="${rollDec}" data-roll-signed="1" data-roll-prefix="${esc(rollPrefix)}" data-roll-suffix="${esc(rollSuffix)}">${esc(fmtSignedDisplay(best.savingsMonthly, country, fx))}</strong>
              </div>
              <div>
                <span class="text-[11px] text-muted block">${esc(t('topup.kpiAnnualTitle'))}</span>
                <strong class="tabular-big text-2xl sm:text-3xl font-extrabold text-[#34D399] inline-block mt-0.5 ltr-num" dir="ltr" data-roll-key="topup-yr" data-roll-val="${bestYrRoll.toFixed(4)}" data-roll-dec="${rollDec}" data-roll-signed="1" data-roll-prefix="${esc(rollPrefix)}" data-roll-suffix="${esc(rollSuffix)}">${esc(fmtSignedDisplay(best.savingsAnnual, country, fx))}</strong>
              </div>
            </div>
          </div>

          <!-- Visual Mini-Loops: Pack Trap + 50/100 SAR Threshold & Cap Arc Gauges -->
          ${renderPackTrapVisualLoopHtml(country, fx)}
          ${renderThresholdGaugeHtml(data)}

          <!-- Single Primary Action -->
          <button type="button" id="btn-copy-topup" onclick="TACTIKOPS_TOPUP.copyComparison()" class="btn-molten w-full py-3 px-5 text-sm sm:text-base flex items-center justify-center gap-2">
            <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24" aria-hidden="true">
              <rect x="9" y="9" width="11" height="11" />
              <path stroke-linecap="square" d="M5 15H4V4h11v1" />
            </svg>
            <span>${esc(t('topup.copyBtn'))}</span>
          </button>

          <!-- Progressive Disclosure Drawer: Radar + All 4 Routes + FX/Card Controls + Reset -->
          <details id="topup-controls-drawer" class="adv-drawer controls-drawer" ${advancedOpen ? 'open' : ''} ontoggle="TACTIKOPS_TOPUP.onToggleAdvanced(this.open)">
            <summary>
              <span>${esc(t('spatial.controlsLabel'))}</span>
              <span class="flex items-center gap-2 text-xs text-muted">
                <span class="mono-num text-[11px] text-accent-2">${data.routes.length}</span>
                <svg class="w-4 h-4 adv-chevron" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                  <path d="M5 7.5L10 12.5L15 7.5" stroke-linecap="square" />
                </svg>
              </span>
            </summary>
            <div class="adv-drawer-body space-y-4">
              ${renderRadarHtml(radarAlerts)}

              <div id="topup-routes-list" class="space-y-2.5">
                ${renderRoutesHtml(data)}
              </div>

              ${renderAdvancedDrawerHtml(country, device, fx, storeGrossLocal)}

              <div class="pt-2 border-t border-white/[0.07]">
                <button type="button" onclick="TACTIKOPS_TOPUP.resetDefaults()" class="btn-ghost py-2 px-4 text-xs font-bold">
                  ${esc(t('topup.resetBtn'))}
                </button>
              </div>
            </div>
          </details>
        </div>
      `;
    }

    root.innerHTML = `
      <div class="qa-preview-bar" role="status">
        <span class="mono-num text-[11px] font-bold text-accent-2">${esc(t('topup.qaBannerLabel'))}</span>
        <button type="button" id="btn-topup-qa-exit" onclick="TACTIKOPS_TOPUP.exitQaMode()" class="qa-exit-btn">${esc(t('topup.qaExitBtn'))}</button>
      </div>

      <div class="tool-progress-track" aria-hidden="true">
        <div class="tool-progress-fill" style="width: ${currentStep * 25}%"></div>
      </div>

      <nav class="focus-crumb-bar" aria-label="Top-Up Steps">
        <div class="focus-crumb-list">${crumbsHtml}</div>
        <span class="focus-step-index ltr-num" dir="ltr"><strong>0${currentStep}</strong> / 04</span>
      </nav>

      <div class="p-4 sm:p-6">
        ${bodyHtml}
      </div>

      <!-- Quiet Compact Inline Mandatory Legal & Financial Disclosure (Red Rules #1 & #4) -->
      <div class="legal-inline-strip">
        <p>${t('topup.disclaimerCompact')}</p>
      </div>
    `;

    if (window.TACTIKOPS_MOTION) {
      window.TACTIKOPS_MOTION.reveal(root);
      window.TACTIKOPS_MOTION.hydrateCounters(root);
      window.TACTIKOPS_MOTION.hydrateRadialGauges(root);
      window.TACTIKOPS_MOTION.hydrateAnimatedBars(root);
    }
  }

  function goToStep(stepNum, autoFocusId = null) {
    if (confirmTimer) {
      clearTimeout(confirmTimer);
      confirmTimer = null;
    }
    currentStep = Math.max(1, Math.min(4, stepNum));
    render();
    if (window.TACTIKOPS_UI) {
      window.TACTIKOPS_UI.smoothScrollToShell('topup-shell');
      if (autoFocusId) {
        setTimeout(() => window.TACTIKOPS_UI.smartFocusInput(autoFocusId), 60);
      }
    }
  }

  function applyCardPresetValues(presetId, country, fx) {
    if (presetId === 'custom') return;
    const p = getPresetCardParams(presetId, country, fx);
    st.cashbackPct = p.cashbackPct;
    st.minTxLocal = p.minTxLocal;
    st.cashbackCapLocal = p.cashbackCapLocal;
    st.fxFeePct = p.fxFeePct;
    st.crossBorderLocalFeePct = p.crossBorderLocalFeePct;
  }

  function setCountry(code) {
    const next = getCountry(code);
    const fx = getEffectiveFx(next);
    st.country = next.code;
    st.currencyMode = next.code === 'US' ? 'usd' : 'local';
    st.storePriceOverrideLocal = null;
    overrideEditorOpen = false;

    if (st.cardPreset === 'mada' && next.code !== 'SA') {
      st.cardPreset = 'standard';
    }
    if (st.cardPreset !== 'custom') {
      applyCardPresetValues(st.cardPreset, next, fx);
    }

    if (st.packPreset === 'custom') {
      st.customPackLocal = roundDec(st.customPackUsd * fx, next.decimals);
      st.customInputSource = next.code === 'US' ? 'usd' : 'local';
    }
    persist();
    render();
  }

  function setCurrencyMode(mode) {
    const country = getCountry(st.country);
    const fx = getEffectiveFx(country);
    const nextMode = (country.code === 'US' || mode === 'usd') ? 'usd' : 'local';
    if (st.currencyMode === nextMode) return;

    const { packUsd, baseLocal } = resolvePackAmounts(country, fx);
    st.customPackUsd = roundDec(packUsd, 4);
    st.customPackLocal = roundDec(baseLocal, country.decimals);
    st.customInputSource = nextMode === 'local' ? 'local' : 'usd';
    st.currencyMode = nextMode;
    persist();
    render();
  }

  function setFxRate(rawVal) {
    const country = getCountry(st.country);
    if (country.code === 'US') return;
    const nextFx = safeNum(rawVal, country.fxToLocal, 0.001, 100000);
    if (!st.fxOverrides) st.fxOverrides = {};
    st.fxOverrides[country.code] = nextFx;
    if (st.packPreset === 'custom') {
      if (st.customInputSource === 'local') {
        st.customPackUsd = roundDec(st.customPackLocal / nextFx, 4);
      } else {
        st.customPackLocal = roundDec(st.customPackUsd * nextFx, country.decimals);
      }
    }
    persist();
    render();
  }

  function setUsStateTax(rawVal) {
    st.usStateTaxPct = safeNum(rawVal, 0, 0, 20);
    persist();
    render();
  }

  function toggleStoreOverrideEditor() {
    overrideEditorOpen = !overrideEditorOpen;
    render();
    if (overrideEditorOpen && window.TACTIKOPS_UI) {
      setTimeout(() => window.TACTIKOPS_UI.smartFocusInput('topup-store-override'), 50);
    }
  }

  function setStorePriceOverride(rawVal) {
    const country = getCountry(st.country);
    const cleaned = String(rawVal ?? '').replace(/[٠-٩]/g, d => String(d.charCodeAt(0) - 0x0660)).replace(/[۰-۹]/g, d => String(d.charCodeAt(0) - 0x06F0)).replace(/٫/g, '.').trim();
    if (cleaned === '') {
      st.storePriceOverrideLocal = null;
      overrideEditorOpen = false;
    } else {
      const n = safeNum(cleaned, null, 0.01, 10000000);
      st.storePriceOverrideLocal = n !== null ? roundDec(n, country.decimals) : null;
      overrideEditorOpen = st.storePriceOverrideLocal !== null;
    }
    persist();
    render();
  }

  function clearStorePriceOverride() {
    st.storePriceOverrideLocal = null;
    overrideEditorOpen = false;
    persist();
    render();
  }

  function setDevice(id) {
    if (DEVICES.some(d => d.id === id)) {
      st.device = id;
      persist();
      render();
    }
  }

  function pickDeviceAndAdvance(id, btnEl) {
    if (!DEVICES.some(d => d.id === id)) return;
    st.device = id;
    persist();
    if (btnEl) btnEl.classList.add('is-active', 'is-confirming');
    if (confirmTimer) clearTimeout(confirmTimer);
    confirmTimer = setTimeout(() => {
      confirmTimer = null;
      goToStep(2);
    }, reducedMotion() ? 0 : 140);
  }

  function setPackPreset(val) {
    const country = getCountry(st.country);
    const fx = getEffectiveFx(country);
    st.storePriceOverrideLocal = null;
    overrideEditorOpen = false;
    if (val === 'custom') {
      const { packUsd, baseLocal } = resolvePackAmounts(country, fx);
      st.packPreset = 'custom';
      st.customPackUsd = roundDec(packUsd, 2);
      st.customPackLocal = roundDec(baseLocal, country.decimals);
      st.customInputSource = isLocalDisplay(country) ? 'local' : 'usd';
    } else {
      const num = safeNum(val, 19.99, 0.01, 100000);
      st.packPreset = String(val);
      st.customPackUsd = num;
      st.customPackLocal = roundDec(num * fx, country.decimals);
      st.customInputSource = 'usd';
    }
    persist();
    render();
    if (val === 'custom' && window.TACTIKOPS_UI) {
      setTimeout(() => window.TACTIKOPS_UI.smartFocusInput('topup-custom-amount'), 50);
    }
  }

  function pickPackAndAdvance(val, btnEl) {
    const country = getCountry(st.country);
    const fx = getEffectiveFx(country);
    const num = safeNum(val, 19.99, 0.01, 100000);
    st.packPreset = String(val);
    st.storePriceOverrideLocal = null;
    overrideEditorOpen = false;
    st.customPackUsd = num;
    st.customPackLocal = roundDec(num * fx, country.decimals);
    st.customInputSource = 'usd';
    persist();
    if (btnEl) btnEl.classList.add('is-active', 'is-confirming');
    if (confirmTimer) clearTimeout(confirmTimer);
    confirmTimer = setTimeout(() => {
      confirmTimer = null;
      goToStep(3);
    }, reducedMotion() ? 0 : 140);
  }

  function onCustomAmountInput(rawVal) {
    const country = getCountry(st.country);
    const fx = getEffectiveFx(country);
    const cleaned = String(rawVal ?? '').replace(/[٠-٩]/g, d => String(d.charCodeAt(0) - 0x0660)).replace(/[۰-۹]/g, d => String(d.charCodeAt(0) - 0x06F0)).replace(/٫/g, '.').trim();
    const n = Number(cleaned);
    if (!Number.isFinite(n) || n <= 0) return;

    st.packPreset = 'custom';
    if (isLocalDisplay(country)) {
      st.customPackLocal = Math.min(10000000, n);
      st.customPackUsd = st.customPackLocal / fx;
      st.customInputSource = 'local';
    } else {
      st.customPackUsd = Math.min(100000, n);
      st.customPackLocal = st.customPackUsd * fx;
      st.customInputSource = 'usd';
    }
    persist();

    const eqEl = document.getElementById('topup-custom-eq');
    if (eqEl) {
      eqEl.textContent = isLocalDisplay(country)
        ? `≈ ${fmtUsd(st.customPackUsd)} USD`
        : (country.code !== 'US' ? `≈ ${fmtLocal(st.customPackLocal, country)}` : '');
    }
    const crumb2 = document.getElementById('topup-crumb-2');
    if (crumb2) {
      const data = computeAllRoutes();
      lastComputed = data;
      crumb2.innerHTML = formatCrumbPackHtml(data);
    }
  }

  function commitCustomAmount(rawVal) {
    const country = getCountry(st.country);
    const fx = getEffectiveFx(country);
    st.packPreset = 'custom';
    if (isLocalDisplay(country)) {
      st.customPackLocal = safeNum(rawVal, roundDec(19.99 * fx, country.decimals), 0.01, 10000000);
      st.customPackUsd = st.customPackLocal / fx;
      st.customInputSource = 'local';
    } else {
      st.customPackUsd = safeNum(rawVal, 19.99, 0.01, 100000);
      st.customPackLocal = st.customPackUsd * fx;
      st.customInputSource = 'usd';
    }
    persist();
    render();
  }

  function setCustomPack(val) {
    commitCustomAmount(val);
  }

  function setMonthlyCount(val, partialOnly) {
    st.monthlyCount = Math.round(safeNum(val, 4, 1, 20));
    persist();
    if (partialOnly) {
      const badge = document.getElementById('topup-monthly-badge');
      if (badge) badge.textContent = `${st.monthlyCount}× / ${t('topup.monthWord')}`;
      const crumb = document.getElementById('topup-crumb-2');
      if (crumb) {
        const data = computeAllRoutes();
        lastComputed = data;
        crumb.innerHTML = formatCrumbPackHtml(data);
      }
      return;
    }
    render();
  }

  function setCardPreset(id) {
    const preset = CARD_PRESETS.find(c => c.id === id);
    if (!preset) return;
    st.cardPreset = preset.id;
    const country = getCountry(st.country);
    const fx = getEffectiveFx(country);
    applyCardPresetValues(preset.id, country, fx);
    persist();
    render();
  }

  function pickCardAndAdvance(id, btnEl) {
    const preset = CARD_PRESETS.find(c => c.id === id);
    if (!preset) return;
    st.cardPreset = preset.id;
    const country = getCountry(st.country);
    const fx = getEffectiveFx(country);
    if (preset.id === 'custom') {
      advancedOpen = true;
      persist();
      render();
      if (window.TACTIKOPS_UI) {
        setTimeout(() => window.TACTIKOPS_UI.smartFocusInput('topup-cb-pct'), 60);
      }
      return;
    }
    applyCardPresetValues(preset.id, country, fx);
    persist();
    if (btnEl) btnEl.classList.add('is-active', 'is-confirming');
    if (confirmTimer) clearTimeout(confirmTimer);
    confirmTimer = setTimeout(() => {
      confirmTimer = null;
      goToStep(4);
    }, reducedMotion() ? 0 : 140);
  }

  function onToggleAdvanced(isOpen) {
    advancedOpen = Boolean(isOpen);
  }

  function setCardField(field, val) {
    st.cardPreset = 'custom';
    if (field === 'cashbackPct') st.cashbackPct = safeNum(val, 0, 0, 50);
    if (field === 'minTxLocal') st.minTxLocal = safeNum(val, 0, 0, 1000000);
    if (field === 'cashbackCapLocal') st.cashbackCapLocal = safeNum(val, 0, 0, 1000000);
    if (field === 'fxFeePct') st.fxFeePct = safeNum(val, 0, 0, 25);
    if (field === 'crossBorderLocalFeePct') st.crossBorderLocalFeePct = safeNum(val, 0, 0, 25);
    persist();
    render();
  }

  function setRateField(field, val) {
    if (field === 'webBonusPct') st.webBonusPct = safeNum(val, 5, 0, 50);
    if (field === 'voucherDiscountPct') st.voucherDiscountPct = safeNum(val, 2.5, 0, 50);
    if (field === 'appGalleryPointsPct') st.appGalleryPointsPct = safeNum(val, 0, 0, 50);
    persist();
    render();
  }

  function resetDefaults() {
    st = defaultState();
    advancedOpen = false;
    overrideEditorOpen = false;
    persist();
    render();
    if (typeof window.showToast === 'function') {
      window.showToast(t('topup.resetToast'), 'info');
    }
  }

  function buildCopyText() {
    const data = lastComputed || computeAllRoutes();
    const { country, device, fx, packUsd, storeGrossLocal, monthlyCount, routes, storeOverrideActive, usStateTaxPct } = data;
    const useLocal = isLocalDisplay(country);

    const headerLine = useLocal
      ? t('topup.copyHeader', {
          country: L(country.shortName),
          cur: country.currency,
          pack: fmtLocal(storeGrossLocal, country),
          usd: packUsd.toFixed(2)
        })
      : t('topup.copyHeaderUsd', {
          country: L(country.shortName),
          usd: packUsd.toFixed(2)
        });

    const lines = [
      headerLine,
      t('topup.copyMeta', { store: L(device.storeName), count: monthlyCount })
    ];
    if (country.code !== 'US') {
      lines.push(t('topup.copyFxLine', { fx, cur: country.currency }));
    } else if (usStateTaxPct > 0) {
      lines.push(t('topup.copyStateTaxLine', { pct: Number(usStateTaxPct.toFixed(2)) }));
    }
    if (storeOverrideActive) {
      lines.push(t('topup.copyStoreOverrideLine', { val: fmtLocal(storeGrossLocal, country) }));
    }
    lines.push('');

    routes.forEach((r, i) => {
      const rankTag = i === 0 ? `#1 (${t('topup.bestBadge')})` : `#${i + 1}`;
      const savePart = r.isBaseline
        ? t('topup.baselineZero')
        : `${fmtSignedDisplay(r.savingsPerTx, country, fx)} (${t('topup.copyAnnual')}: ${fmtSignedDisplay(r.savingsAnnual, country, fx)})`;
      lines.push(`${rankTag} ${r.title}`);
      lines.push(`   ${t('topup.netCostLabel')}: ${fmtDisplay(r.netCostLocal, country, fx)} | ${t('topup.instantSavingsLabel')}: ${savePart}`);
      if (r.bonusPct > 0) {
        lines.push(`   ${t('topup.copyEffectiveLine', { val: fmtDisplay(r.effectiveCostLocal, country, fx) })}`);
      }
    });
    lines.push('');
    lines.push(t('topup.copyNote'));
    lines.push('TactikOps | https://tactikops.pages.dev');
    return lines.join('\n');
  }

  function copyComparison() {
    const text = buildCopyText();
    const toastMsg = t('topup.copiedToast');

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

  function getState() {
    return { ...st, fxOverrides: { ...(st.fxOverrides || {}) } };
  }

  return {
    COUNTRIES,
    DEVICES,
    PACK_PRESETS,
    CARD_PRESETS,
    render,
    rerender: render,
    computeAllRoutes,
    buildCopyText,
    getState,
    isQaUnlocked,
    hasQaUrlParam,
    exitQaMode,
    goToStep,
    setCountry,
    setCurrencyMode,
    setFxRate,
    setUsStateTax,
    toggleStoreOverrideEditor,
    setStorePriceOverride,
    clearStorePriceOverride,
    setDevice,
    pickDeviceAndAdvance,
    setPackPreset,
    pickPackAndAdvance,
    onCustomAmountInput,
    commitCustomAmount,
    setCustomPack,
    setMonthlyCount,
    setCardPreset,
    pickCardAndAdvance,
    onToggleAdvanced,
    setCardField,
    setRateField,
    resetDefaults,
    copyComparison
  };
})();
