/* =====================================================================
   TactikOps — Smart Top-Up Recipe Engine (js/topup.js)
   v=tactikops27 • Strict Conditional UI • Multi-Card Route Solver
   True In-App Split Math • Mada Local/FX Distinction • 100% Clean Official Routes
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
    return true;
  }

  function exitQaMode() {
    try { sessionStorage.removeItem(QA_SESSION_KEY); } catch {}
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

  // Verified 2026 Regional Store Pricing Matrix & Standard Bank Fee Profiles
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
      shortName: { ar: 'السعودية', en: 'Saudi Arabia' }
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
      shortName: { ar: 'الإمارات', en: 'UAE' }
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
      shortName: { ar: 'الكويت', en: 'Kuwait' }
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
      shortName: { ar: 'أمريكا', en: 'United States' }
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
      shortName: { ar: 'أوروبا', en: 'Europe' }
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
      shortName: { ar: 'مصر', en: 'Egypt' }
    }
  ];

  const DEVICES = [
    { id: 'ios', iconKey: 'device_ios', short: 'iOS', title: { ar: 'App Store', en: 'App Store' }, storeName: { ar: 'App Store', en: 'App Store' } },
    { id: 'android', iconKey: 'device_android', short: 'Android', title: { ar: 'Google Play', en: 'Google Play' }, storeName: { ar: 'Google Play', en: 'Google Play' } },
    { id: 'huawei', iconKey: 'device_huawei', short: 'Huawei', title: { ar: 'AppGallery', en: 'AppGallery' }, storeName: { ar: 'AppGallery', en: 'AppGallery' } },
    { id: 'pc', iconKey: 'device_pc', short: 'Web', title: { ar: 'PC / Web', en: 'PC / Web' }, storeName: { ar: 'متجر الويب الرسمي', en: 'Official Web Store' } }
  ];

  const PACK_PRESETS = [4.99, 9.99, 19.99, 49.99, 99.99];
  const PACK_GEMS_MAP = {
    '4.99': '2,500',
    '9.99': '5,000',
    '19.99': '10,000',
    '49.99': '25,000',
    '99.99': '50,000'
  };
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
      short: { ar: 'بطاقة مدى (محلية للمتجر)', en: 'Mada (Local Store)' }
    },
    {
      id: 'gamer',
      iconKey: 'card_gamer',
      short: { ar: 'بطاقة ألعاب / قيمرز (10%)', en: 'Gamer Card (10%)' }
    },
    {
      id: 'travel',
      iconKey: 'card_travel',
      short: { ar: 'بطاقة سفر (0% رسوم عملة)', en: 'Travel Card (0% FX)' }
    },
    {
      id: 'standard',
      iconKey: 'card_standard',
      short: { ar: 'بطاقة بنك عادية', en: 'Standard Bank Card' }
    },
    {
      id: 'custom',
      iconKey: 'card_custom',
      short: { ar: 'بطاقة مخصصة', en: 'Custom Card' }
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
    return CARD_PRESETS.find(c => c.id === id) || CARD_PRESETS[3];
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
      // Mada is a domestic store card: 0% cross-border in local SAR store,
      // but NEVER 0% FX on foreign USD web billing — applies standard bank FX fee.
      return {
        cashbackPct: 0,
        minTxLocal: 0,
        cashbackCapLocal: 0,
        fxFeePct: country.stdFxFeePct,
        crossBorderLocalFeePct: 0,
        isLocalStoreCard: true,
        isGamerFallback: false
      };
    }
    if (presetId === 'gamer') {
      return {
        cashbackPct: 10,
        minTxLocal: convertSarToCountry(GAMER_MIN_TX_SAR, country, fx),
        cashbackCapLocal: convertSarToCountry(GAMER_CAP_SAR, country, fx),
        fxFeePct: country.code === 'SA' ? 2.3 : country.stdFxFeePct,
        crossBorderLocalFeePct: country.code === 'SA' ? 1.15 : country.stdCrossBorderFeePct,
        isLocalStoreCard: false,
        isGamerFallback: true
      };
    }
    if (presetId === 'travel') {
      return {
        cashbackPct: 0,
        minTxLocal: 0,
        cashbackCapLocal: 0,
        fxFeePct: 0,
        crossBorderLocalFeePct: 0,
        isLocalStoreCard: false,
        isGamerFallback: false
      };
    }
    return {
      cashbackPct: 0,
      minTxLocal: 0,
      cashbackCapLocal: 0,
      fxFeePct: country.stdFxFeePct,
      crossBorderLocalFeePct: country.stdCrossBorderFeePct,
      isLocalStoreCard: false,
      isGamerFallback: false
    };
  }

  function normalizeOwnedCards(cards, countryCode, fallbackPreset) {
    const validIds = CARD_PRESETS
      .filter(c => !c.saOnlyUi || countryCode === 'SA')
      .map(c => c.id);
    const list = Array.isArray(cards) ? cards.filter(id => validIds.includes(id)) : [];
    const dedup = [...new Set(list)];
    if (dedup.length > 0) return dedup;
    if (fallbackPreset && validIds.includes(fallbackPreset)) return [fallbackPreset];
    return [countryCode === 'SA' ? 'mada' : 'standard'];
  }

  function defaultState() {
    // Default SA -> mada (0% cashback pre-selected); non-SA -> standard
    return {
      country: 'SA',
      device: 'ios',
      currencyMode: 'local', // 'local' | 'usd'
      packPreset: '19.99',
      customPackUsd: 19.99,
      customPackLocal: 89.99,
      customInputSource: 'usd',
      storePriceOverrideLocal: null,
      usStateTaxPct: 0,
      monthlyCount: 1,
      ownedCards: ['mada'],
      cardPreset: 'mada',
      cashbackPct: 0,
      minTxLocal: 0,
      cashbackCapLocal: 0,
      fxFeePct: 2.3,
      crossBorderLocalFeePct: 0,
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
      merged.monthlyCount = Math.round(safeNum(merged.monthlyCount, 1, 1, 20));

      // Strict mada guard: remove mada whenever country !== 'SA'
      if (!CARD_PRESETS.some(c => c.id === merged.cardPreset)) {
        merged.cardPreset = country.code === 'SA' ? 'mada' : 'standard';
      }
      if (country.code !== 'SA' && merged.cardPreset === 'mada') {
        merged.cardPreset = 'standard';
      }

      const rawOwned = Array.isArray(p.ownedCards) ? p.ownedCards : [merged.cardPreset];
      merged.ownedCards = normalizeOwnedCards(rawOwned, country.code, merged.cardPreset);
      if (!merged.ownedCards.includes(merged.cardPreset)) {
        merged.cardPreset = merged.ownedCards[0];
      }

      if (merged.cardPreset !== 'custom') {
        const presetParams = getPresetCardParams(merged.cardPreset, country, fx);
        merged.cashbackPct = presetParams.cashbackPct;
        merged.minTxLocal = presetParams.minTxLocal;
        merged.cashbackCapLocal = presetParams.cashbackCapLocal;
        merged.fxFeePct = presetParams.fxFeePct;
        merged.crossBorderLocalFeePct = presetParams.crossBorderLocalFeePct;
      } else {
        merged.cashbackPct = safeNum(merged.cashbackPct, 0, 0, 50);
        merged.minTxLocal = safeNum(merged.minTxLocal, 0, 0, 1000000);
        merged.cashbackCapLocal = safeNum(merged.cashbackCapLocal, 0, 0, 1000000);
        merged.fxFeePct = safeNum(merged.fxFeePct, country.stdFxFeePct, 0, 25);
        merged.crossBorderLocalFeePct = safeNum(merged.crossBorderLocalFeePct, country.stdCrossBorderFeePct, 0, 25);
      }

      merged.webBonusPct = safeNum(merged.webBonusPct, def.webBonusPct, 0, 50);
      merged.voucherDiscountPct = safeNum(merged.voucherDiscountPct, def.voucherDiscountPct, 0, 50);
      merged.appGalleryPointsPct = safeNum(merged.appGalleryPointsPct, 0, 0, 50);
      return merged;
    } catch {
      return def;
    }
  }

  let st = loadState();
  let currentStep = 1; // 1: Country + Pack + Owned Cards, 2: Single Winning Recipe
  let controlsOpen = false;
  let overrideEditorOpen = Boolean(st.storePriceOverrideLocal);
  let lastComputed = null;

  function persist() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(st)); } catch {}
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

  function getChannelBilling(country, device, routeId) {
    if (routeId === 'web_official' || routeId === 'voucher') {
      const isForeignCurrency = country.currency !== 'USD';
      return {
        billingCurrency: 'USD',
        isForeignCurrency,
        isCrossBorderLocal: false
      };
    }

    if (device.id === 'pc') {
      const isForeignCurrency = country.currency !== 'USD';
      return {
        billingCurrency: 'USD',
        isForeignCurrency,
        isCrossBorderLocal: false
      };
    }

    if (country.code === 'KW') {
      if (device.id === 'android') {
        return { billingCurrency: 'KWD', isForeignCurrency: false, isCrossBorderLocal: false };
      }
      return { billingCurrency: 'USD', isForeignCurrency: true, isCrossBorderLocal: false };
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
    if (device.id !== 'pc' && st.storePriceOverrideLocal !== null && Number.isFinite(Number(st.storePriceOverrideLocal)) && Number(st.storePriceOverrideLocal) >= 0.01) {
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

  function resolveCardParams(cardId, country, fx) {
    if (cardId === 'custom') {
      return {
        id: 'custom',
        cashbackPct: safeNum(st.cashbackPct, 0, 0, 50),
        minTxLocal: safeNum(st.minTxLocal, 0, 0, 1000000),
        cashbackCapLocal: safeNum(st.cashbackCapLocal, 0, 0, 1000000),
        fxFeePct: safeNum(st.fxFeePct, country.stdFxFeePct, 0, 25),
        crossBorderLocalFeePct: safeNum(st.crossBorderLocalFeePct, country.stdCrossBorderFeePct, 0, 25),
        isLocalStoreCard: false,
        isGamerFallback: false
      };
    }
    const preset = getPresetCardParams(cardId, country, fx);
    if (cardId === 'gamer' && st.cardPreset === 'gamer') {
      return {
        id: 'gamer',
        cashbackPct: safeNum(st.cashbackPct, preset.cashbackPct, 0, 50),
        minTxLocal: safeNum(st.minTxLocal, preset.minTxLocal, 0, 1000000),
        cashbackCapLocal: safeNum(st.cashbackCapLocal, preset.cashbackCapLocal, 0, 1000000),
        fxFeePct: safeNum(st.fxFeePct, preset.fxFeePct, 0, 25),
        crossBorderLocalFeePct: safeNum(st.crossBorderLocalFeePct, preset.crossBorderLocalFeePct, 0, 25),
        isLocalStoreCard: false,
        isGamerFallback: true
      };
    }
    return { id: cardId, ...preset };
  }

  function hasCashbackCardSelected(country, fx) {
    const owned = normalizeOwnedCards(st.ownedCards, country.code, st.cardPreset);
    return owned.some(id => {
      if (id === 'gamer') return true;
      if (id === 'custom') return safeNum(st.cashbackPct, 0, 0, 50) > 0;
      return false;
    });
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
      cardCbPct, cardMinTx, cardCbCap, cardFxRate, webBonusPct, splitComparison
    } = context;

    const alerts = [];

    // 1. Saudi Arabia $19.99 Split Price Trap (computed with REAL card fees & cashback, never contradictions)
    if (splitComparison && splitComparison.realDiffLocal >= 0.5 && best.id !== 'inapp_split') {
      alerts.push({
        id: 'sa_pack19_split',
        severity: 'warn',
        title: t('topup.radarSaPack19Title'),
        body: t('topup.radarSaPack19Body', {
          single: fmtDisplay(splitComparison.singleNetLocal, country, fx),
          twoPacks: fmtDisplay(splitComparison.splitNetLocal, country, fx),
          diff: fmtDisplay(splitComparison.realDiffLocal, country, fx)
        }),
        metrics: splitComparison
      });
    }

    // 2. High-Spend Profile Alert — STRICTLY ONLY when cardCbPct > 0 && cardCbCap > 0
    let profileSpendTier = '';
    try {
      const rawProf = localStorage.getItem('tactikops_profile_v1');
      if (rawProf) {
        const parsedProf = JSON.parse(rawProf);
        profileSpendTier = String(parsedProf?.spendTier || '');
      }
    } catch {}
    if (cardCbPct > 0 && cardCbCap > 0 && (profileSpendTier === '500_2000' || profileSpendTier === '2000_plus')) {
      const capDisplay = fmtDisplay(cardCbCap, country, fx);
      alerts.push({
        id: 'profile_high_spend',
        severity: 'strategy',
        title: t('topup.radarHighSpendTitle', { cap: capDisplay }),
        body: t('topup.radarHighSpendBody', { cap: capDisplay })
      });
    }

    // 3. Minimum Spend Basket Trap (only if winning/active cashback card actually hits belowMinTx)
    const trapRoute = (!best.isBaseline && best.belowMinTx && best.cardCbPct > 0)
      ? best
      : null;
    if (trapRoute && trapRoute.cardMinTx > 0 && trapRoute.cardCbPct > 0) {
      const g = trapRoute.txGrossLocal || trapRoute.grossLocal;
      const expectedSingleCb = g * (trapRoute.cardCbPct / 100);
      const cappedSingleExpected = trapRoute.cardCbCap > 0
        ? Math.min(expectedSingleCb, trapRoute.cardCbCap / Math.max(1, monthlyCount))
        : expectedSingleCb;
      const actualPerTxCb = trapRoute.cashbackPerTx / Math.max(1, trapRoute.splitCount || 1);
      const lossPerTx = Math.max(0, cappedSingleExpected - actualPerTxCb);

      const bundleCount = Math.max(2, Math.ceil(trapRoute.cardMinTx / Math.max(0.01, g)));
      const bundleGross = g * bundleCount;
      const separateBundleCb = actualPerTxCb * bundleCount;
      const combinedBundleCbRaw = bundleGross * (trapRoute.cardCbPct / 100);
      const combinedBundleCb = trapRoute.cardCbCap > 0 ? Math.min(trapRoute.cardCbCap, combinedBundleCbRaw) : combinedBundleCbRaw;
      const instantBundleGain = Math.max(0, combinedBundleCb - separateBundleCb);

      if (lossPerTx > 0.001 || instantBundleGain > 0.001) {
        alerts.push({
          id: 'basket_trap',
          severity: 'warn',
          title: t('topup.radarBasketTrapTitle', { min: fmtDisplay(trapRoute.cardMinTx, country, fx) }),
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

    // 4. Split-Card Cashback Cap Strategy (when monthly spend exceeds cap on winning/cashback card)
    const capRoute = (!best.isBaseline && best.capReached && best.cardCbCap > 0 && best.appliedCbPct > 0)
      ? best
      : routes.find(r => !r.isBaseline && r.capReached && r.cardCbCap > 0 && r.appliedCbPct > 0 && r.feeRate > 0);
    if (capRoute && capRoute.feeRate > 0) {
      const totalMonthlyGross = capRoute.grossLocal * monthlyCount;
      const capSpend = capRoute.cardCbCap / (capRoute.appliedCbPct / 100);
      const excessSpend = Math.max(0, totalMonthlyGross - capSpend);
      const monthlyExtraSavings = excessSpend * capRoute.feeRate;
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

    // 5. Merchant Category Verification for Gamer Card when in-app wins
    if (best.cardId === 'gamer' && (best.id === 'inapp_card' || best.id === 'inapp_split') && (device.id === 'ios' || device.id === 'android')) {
      const mccPct = Number(best.cardCbPct.toFixed(1));
      alerts.push({
        id: 'mcc_check',
        severity: 'info',
        title: t('topup.radarMccTitle', { pct: mccPct }),
        body: t('topup.radarMccBody', { pct: mccPct })
      });
    }

    // 6. Special Country Alerts: Kuwait + iOS (USD billing) & Egypt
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

    // 7. Official Web Event Points Note — STRICTLY ONLY when web_official wins!
    if (webBonusPct > 0 && best && best.id === 'web_official') {
      const webPct = Number(webBonusPct.toFixed(1));
      alerts.push({
        id: 'web_event_note',
        severity: 'info',
        title: t('topup.radarWebTitle', { pct: webPct }),
        body: t('topup.radarWebBody', { pct: webPct })
      });
    }

    return alerts;
  }

  function computeAllRoutes() {
    const country = getCountry(st.country);
    const device = getDevice(st.device);
    const fx = getEffectiveFx(country);
    const usStateTaxPct = country.code === 'US' ? safeNum(st.usStateTaxPct, 0, 0, 20) : 0;
    const ownedCards = normalizeOwnedCards(st.ownedCards, country.code, st.cardPreset);
    const hasCbOwned = hasCashbackCardSelected(country, fx);
    const monthlyCount = hasCbOwned ? Math.round(safeNum(st.monthlyCount, 1, 1, 20)) : 1;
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

    const canSplitSa19 = country.code === 'SA'
      && String(st.packPreset) === '19.99'
      && device.id !== 'pc'
      && st.storePriceOverrideLocal === null;
    const splitUnitGrossLocal = canSplitSa19 ? (country.storeTiers['9.99'] || 39.99) : 0;
    const splitCount = canSplitSa19 ? 2 : 1;
    const splitTotalGrossLocal = canSplitSa19 ? roundDec(splitUnitGrossLocal * splitCount, country.decimals) : 0;

    // Baseline = Single In-App Store purchase on the user's primary card (or standard bank card)
    const primaryCardParams = resolveCardParams(ownedCards[0], country, fx);
    const baselineBilling = getChannelBilling(country, device, 'baseline');
    const baselineStdFeeRate = baselineBilling.isForeignCurrency
      ? (country.stdFxFeePct / 100)
      : (baselineBilling.isCrossBorderLocal ? (country.stdCrossBorderFeePct / 100) : 0);
    const baselineOwnFeeRate = baselineBilling.isForeignCurrency
      ? (primaryCardParams.fxFeePct / 100)
      : (baselineBilling.isCrossBorderLocal ? (primaryCardParams.crossBorderLocalFeePct / 100) : 0);
    // Use user's primary card in-app single net (for single-card mada = 89.99, gamer = 82.03, standard = 91.02)
    // so cash savings is honest and directly comparable!
    const primarySingleCb = computeCashback(storeGrossLocal, monthlyCount, primaryCardParams.cashbackPct, primaryCardParams.cashbackCapLocal, {
      minTxLocal: primaryCardParams.minTxLocal,
      isGamerFallback: primaryCardParams.isGamerFallback,
      isForeignCurrency: baselineBilling.isForeignCurrency
    });
    const baselineCashLocal = Math.max(0.01, storeGrossLocal * (1 + baselineOwnFeeRate) - primarySingleCb.perTx);
    const baselineStdLocal = Math.max(0.01, storeGrossLocal * (1 + baselineStdFeeRate));

    function buildRoute(opts) {
      const billing = getChannelBilling(country, device, opts.id);
      const count = Math.max(1, Number(opts.splitCount) || 1);
      const txGrossLocal = Math.max(0.01, Number(opts.txGrossLocal || opts.grossLocal) || 0.01);
      const grossLocal = count > 1 ? roundDec(txGrossLocal * count, country.decimals) : txGrossLocal;

      let feeRate = 0;
      let feeType = 'none';
      if (billing.isForeignCurrency) {
        // Mada on USD ALWAYS applies standard bank FX fee (never 0% FX!)
        feeRate = opts.isLocalStoreCard ? (country.stdFxFeePct / 100) : opts.fxFeeRate;
        feeType = feeRate > 0 ? 'fx' : 'none';
      } else if (billing.isCrossBorderLocal) {
        feeRate = opts.crossBorderFeeRate;
        feeType = feeRate > 0 ? 'cross_border' : 'none';
      }

      const feeLocal = grossLocal * feeRate;

      // For split purchases (e.g., 2 x 39.99), cashback min-tx rule applies PER transaction,
      // and monthly cap applies across monthlyCount * splitCount transactions!
      const cb = computeCashback(txGrossLocal, monthlyCount * count, opts.cbPct, opts.cbCap, {
        minTxLocal: opts.minTxLocal,
        isGamerFallback: Boolean(opts.isGamerFallback),
        isForeignCurrency: billing.isForeignCurrency
      });
      const cashbackForPack = cb.perTx * count;

      const netCostLocal = Math.max(0.01, grossLocal + feeLocal - cashbackForPack);
      const valueMult = Math.max(1, Number(opts.valueMult) || 1);
      const effectiveCostLocal = Math.max(0.01, netCostLocal / valueMult);

      // Real cash savings (strictly cash paid vs baseline single in-app, NEVER inflated by +5% bonus)
      const cashSavingsPerTx = baselineCashLocal - netCostLocal;
      const savingsPerTx = baselineCashLocal - netCostLocal;
      const savingsMonthly = savingsPerTx * monthlyCount;
      const savingsAnnual = savingsMonthly * 12;
      const savingsPct = baselineCashLocal > 0 ? (savingsPerTx / baselineCashLocal) * 100 : 0;

      const cardPreset = getCardPreset(opts.cardId);
      return {
        id: opts.id,
        routeKey: `${opts.id}:${opts.cardId}`,
        channelId: opts.id,
        cardId: opts.cardId,
        cardName: L(cardPreset.short),
        isLocalStoreCard: Boolean(opts.isLocalStoreCard),
        isSplit: count > 1,
        splitCount: count,
        txGrossLocal,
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
        fxLocal: feeLocal,
        cashbackPerTx: cashbackForPack,
        cashbackMonthly: cb.monthlyTotal,
        capReached: cb.capReached,
        belowMinTx: cb.belowMinTx,
        appliedCbPct: cb.appliedCbPct,
        cardCbPct: opts.cbPct || 0,
        cardMinTx: opts.minTxLocal || 0,
        cardCbCap: opts.cbCap || 0,
        netCostLocal,
        effectiveCostLocal,
        valueMult,
        bonusPct: opts.bonusPct || 0,
        bonusKind: opts.bonusKind || null,
        cashSavingsPerTx,
        savingsPerTx,
        savingsMonthly,
        savingsAnnual,
        savingsPct
      };
    }

    const storeLabel = L(device.storeName);
    const isAr = getLang() === 'ar';
    const routes = [];

    // Evaluate EVERY channel across EVERY card the player owns
    ownedCards.forEach(cardId => {
      const cp = resolveCardParams(cardId, country, fx);
      const cardFxRate = cp.fxFeePct / 100;
      const cardCbRate = cp.crossBorderLocalFeePct / 100;
      const madaWebTag = cp.isLocalStoreCard
        ? (isAr
            ? ` • مدى محلية للمتجر (رسوم عملة دولية ${fmtPct(country.stdFxFeePct)})`
            : ` • Mada is local-store (${fmtPct(country.stdFxFeePct)} USD bank FX)`)
        : '';

      // 1. Official Web Store (USD)
      routes.push(buildRoute({
        id: 'web_official',
        cardId,
        isLocalStoreCard: cp.isLocalStoreCard,
        title: t('topup.routeWebTitle'),
        subtitle: `${L(getCardPreset(cardId).short)}${madaWebTag}`,
        safetyBadge: t('topup.safetyOfficial'),
        grossLocal: webGrossLocal,
        fxFeeRate: cardFxRate,
        crossBorderFeeRate: cardCbRate,
        cbPct: cp.cashbackPct,
        cbCap: cp.cashbackCapLocal,
        minTxLocal: cp.minTxLocal,
        isGamerFallback: cp.isGamerFallback,
        valueMult: webBonusMult,
        bonusPct: webBonusPct,
        bonusKind: webBonusPct > 0 ? 'web' : null
      }));

      // 2. Official In-App Single Pack (when device !== 'pc')
      if (device.id !== 'pc') {
        routes.push(buildRoute({
          id: 'inapp_card',
          cardId,
          isLocalStoreCard: cp.isLocalStoreCard,
          title: t('topup.routeInAppTitle', { store: storeLabel }),
          subtitle: isAr
            ? `باقة مفردة • ${L(getCardPreset(cardId).short)}`
            : `Single pack • ${L(getCardPreset(cardId).short)}`,
          safetyBadge: t('topup.safetyOfficial'),
          grossLocal: storeGrossLocal,
          fxFeeRate: cardFxRate,
          crossBorderFeeRate: cardCbRate,
          cbPct: cp.cashbackPct,
          cbCap: cp.cashbackCapLocal,
          minTxLocal: cp.minTxLocal,
          isGamerFallback: cp.isGamerFallback,
          valueMult: appGalleryMult,
          bonusPct: appGalleryPointsPct,
          bonusKind: appGalleryPointsPct > 0 ? 'appgallery' : null
        }));
      }

      // 3. Official In-App Split Route (SA $19.99 -> 2 x $9.99 = 79.98 SAR)
      if (canSplitSa19) {
        routes.push(buildRoute({
          id: 'inapp_split',
          cardId,
          isLocalStoreCard: cp.isLocalStoreCard,
          splitCount: 2,
          txGrossLocal: splitUnitGrossLocal,
          grossLocal: splitTotalGrossLocal,
          title: isAr
            ? `${storeLabel} (مقسّمة 2×$9.99)`
            : `${storeLabel} (Split 2×$9.99)`,
          subtitle: isAr
            ? `باقتان 39.99 ر.س • ${L(getCardPreset(cardId).short)}`
            : `Two 39.99 SAR packs • ${L(getCardPreset(cardId).short)}`,
          safetyBadge: t('topup.safetyOfficial'),
          fxFeeRate: cardFxRate,
          crossBorderFeeRate: cardCbRate,
          cbPct: cp.cashbackPct,
          cbCap: cp.cashbackCapLocal,
          minTxLocal: cp.minTxLocal,
          isGamerFallback: cp.isGamerFallback,
          valueMult: appGalleryMult,
          bonusPct: appGalleryPointsPct,
          bonusKind: appGalleryPointsPct > 0 ? 'appgallery' : null
        }));
      }
    });

    // Sort by effective cost (true value), tie-breaking by lowest real cash net paid
    routes.sort((a, b) => {
      const effDiff = a.effectiveCostLocal - b.effectiveCostLocal;
      if (Math.abs(effDiff) > 0.0001) return effDiff;
      const netDiff = a.netCostLocal - b.netCostLocal;
      if (Math.abs(netDiff) > 0.0001) return netDiff;
      const tieOrder = { web_official: 0, inapp_split: 1, inapp_card: 2 };
      return (tieOrder[a.id] ?? 9) - (tieOrder[b.id] ?? 9);
    });

    const best = routes[0];
    const inAppRoutes = routes.filter(r => r.id === 'inapp_split' || r.id === 'inapp_card');
    const bestInApp = inAppRoutes[0] || null;

    // Runner-up: if Web wins, show the cheapest in-app option; otherwise show #2 distinct channel/card
    let runnerUp = null;
    if (best && best.id === 'web_official' && bestInApp) {
      runnerUp = bestInApp;
    } else {
      runnerUp = routes.find(r => r.routeKey !== best.routeKey) || null;
    }

    // Real split comparison for SA $19.99 (same card single vs split)
    let splitComparison = null;
    if (canSplitSa19) {
      const bestSplit = routes.find(r => r.id === 'inapp_split');
      const matchingSingle = bestSplit
        ? (routes.find(r => r.id === 'inapp_card' && r.cardId === bestSplit.cardId) || routes.find(r => r.id === 'inapp_card'))
        : null;
      if (bestSplit && matchingSingle) {
        splitComparison = {
          cardId: bestSplit.cardId,
          singleNetLocal: roundDec(matchingSingle.netCostLocal, country.decimals),
          splitNetLocal: roundDec(bestSplit.netCostLocal, country.decimals),
          realDiffLocal: roundDec(matchingSingle.netCostLocal - bestSplit.netCostLocal, country.decimals),
          splitBelowMinTx: bestSplit.belowMinTx,
          splitAppliedCbPct: bestSplit.appliedCbPct,
          singleAppliedCbPct: matchingSingle.appliedCbPct
        };
      }
    }

    // Active cashback card (if any owned card has cashback > 0)
    const activeCashbackCard = ownedCards
      .map(id => resolveCardParams(id, country, fx))
      .find(p => p.cashbackPct > 0) || null;

    const baseline = {
      id: 'baseline',
      isBaseline: true,
      netCostLocal: baselineCashLocal,
      effectiveCostLocal: baselineCashLocal,
      stdNetLocal: baselineStdLocal
    };

    const radarAlerts = computeRadarAlerts({
      country,
      device,
      fx,
      monthlyCount,
      storeGrossLocal,
      routes,
      best,
      cardCbPct: activeCashbackCard ? activeCashbackCard.cashbackPct : 0,
      cardMinTx: activeCashbackCard ? activeCashbackCard.minTxLocal : 0,
      cardCbCap: activeCashbackCard ? activeCashbackCard.cashbackCapLocal : 0,
      cardFxRate: best ? best.feeRate : (country.stdFxFeePct / 100),
      webBonusPct,
      splitComparison
    });

    return {
      country,
      device,
      fx,
      usStateTaxPct,
      ownedCards,
      hasCbOwned,
      activeCashbackCard,
      packUsd,
      baseLocal,
      baseGrossLocal: storeGrossLocal,
      storeGrossLocal,
      webGrossLocal,
      storeOverrideActive: device.id !== 'pc' && st.storePriceOverrideLocal !== null,
      monthlyCount,
      routes,
      best,
      bestInApp,
      runnerUp,
      baseline,
      splitComparison,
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
    // Strictly hidden on PC/Web (no mobile app store price to override)
    if (device.id === 'pc') return '';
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

  function renderThresholdGaugeHtml(data) {
    const { country, fx, best, monthlyCount, activeCashbackCard } = data;
    const cbPct = activeCashbackCard ? safeNum(activeCashbackCard.cashbackPct, 0, 0, 50) : safeNum(st.cashbackPct, 0, 0, 50);
    // Strict conditional gate: return '' immediately when cashback <= 0
    if (cbPct <= 0) return '';

    const minTx = activeCashbackCard ? safeNum(activeCashbackCard.minTxLocal, 0, 0, 1000000) : safeNum(st.minTxLocal, 0, 0, 1000000);
    const capLocal = activeCashbackCard ? safeNum(activeCashbackCard.cashbackCapLocal, 0, 0, 1000000) : safeNum(st.cashbackCapLocal, 0, 0, 1000000);
    if (minTx <= 0 && capLocal <= 0) return '';

    const cbRoute = (best && best.cardCbPct > 0)
      ? best
      : (data.routes.find(r => r.cardCbPct > 0) || best);

    const arcLen = 126;
    const cards = [];

    if (minTx > 0 && cbRoute) {
      const txGross = cbRoute.txGrossLocal || cbRoute.grossLocal;
      const minRatio = Math.max(0, Math.min(1, txGross / Math.max(0.01, minTx)));
      const minQualified = txGross >= minTx - 0.001;
      const minDash = (arcLen * (1 - minRatio)).toFixed(2);
      cards.push(`
        <div class="visual-loop-card flex items-center gap-3">
          <svg viewBox="0 0 100 58" class="w-20 h-12 shrink-0" aria-hidden="true">
            <path d="M 10 50 A 40 40 0 0 1 90 50" fill="none" stroke="rgba(255,255,255,0.09)" stroke-width="6" stroke-linecap="butt" />
            <path d="M 10 50 A 40 40 0 0 1 90 50" fill="none" stroke="${minQualified ? '#34D399' : '#F59E0B'}" stroke-width="6" stroke-linecap="butt" stroke-dasharray="${arcLen}" stroke-dashoffset="${minDash}" data-gauge-start="${arcLen}" data-gauge-target="${minDash}" />
          </svg>
          <div class="min-w-0 space-y-0.5">
            <span class="text-[11px] font-bold text-muted block">${esc(t('visual.topupMinTitle'))}</span>
            <strong class="mono-num text-xs font-extrabold ${minQualified ? 'text-[#34D399]' : 'text-[#F59E0B]'} block">
              ${esc(minQualified ? t('visual.topupMinHit', { pct: Number(cbPct.toFixed(1)) }) : t('visual.topupMinMiss', { val: fmtDisplay(minTx, country, fx) }))}
            </strong>
            <span class="mono-num text-[10.5px] text-muted ltr-num block" dir="ltr">${esc(fmtDisplay(txGross, country, fx))} / ${esc(fmtDisplay(minTx, country, fx))}</span>
          </div>
        </div>
      `);
    }

    if (capLocal > 0 && cbRoute) {
      const monthlyCb = cbRoute.cashbackMonthly || 0;
      const capRatio = Math.max(0, Math.min(1, monthlyCb / Math.max(0.01, capLocal)));
      const capDash = (arcLen * (1 - capRatio)).toFixed(2);
      cards.push(`
        <div class="visual-loop-card flex items-center gap-3">
          <svg viewBox="0 0 100 58" class="w-20 h-12 shrink-0" aria-hidden="true">
            <path d="M 10 50 A 40 40 0 0 1 90 50" fill="none" stroke="rgba(255,255,255,0.09)" stroke-width="6" stroke-linecap="butt" />
            <path d="M 10 50 A 40 40 0 0 1 90 50" fill="none" stroke="${cbRoute.capReached ? '#FF6B1A' : '#FFB067'}" stroke-width="6" stroke-linecap="butt" stroke-dasharray="${arcLen}" stroke-dashoffset="${capDash}" data-gauge-start="${arcLen}" data-gauge-target="${capDash}" />
          </svg>
          <div class="min-w-0 space-y-0.5">
            <span class="text-[11px] font-bold text-muted block">${esc(t('visual.topupCapTitle'))} (${monthlyCount}×)</span>
            <strong class="mono-num text-xs font-extrabold ${cbRoute.capReached ? 'text-accent' : 'text-[#EAECEF]'} block">
              ${esc(t('visual.topupCapUsed', { used: fmtDisplay(monthlyCb, country, fx), cap: fmtDisplay(capLocal, country, fx) }))}
            </strong>
            <span class="mono-num text-[10.5px] text-muted ltr-num block" dir="ltr">${Math.round(capRatio * 100)}%</span>
          </div>
        </div>
      `);
    }

    if (cards.length === 0) return '';
    return `<div class="topup-gauge-grid">${cards.join('')}</div>`;
  }

  function renderPackTrapVisualLoopHtml(country, fx, splitComparison) {
    if (!splitComparison || splitComparison.realDiffLocal < 0.5) return '';
    const isAr = getLang() === 'ar';
    return `
      <div class="visual-loop-card space-y-2.5" aria-label="${esc(t('visual.topupTrapTitle'))}">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <span class="text-xs font-extrabold text-[#EAECEF]">${esc(t('visual.topupTrapTitle'))}</span>
          <span class="mono-num text-[11px] font-bold text-[#34D399]">${esc(t('visual.topupTrapSave', { diff: fmtDisplay(splitComparison.realDiffLocal, country, fx) }))}</span>
        </div>
        <div class="pack-trap-loop">
          <div class="pack-trap-box is-trap">
            <span class="text-[10.5px] text-muted block">${esc(t('visual.topupTrapSingle'))}</span>
            <strong class="mono-num text-sm font-extrabold text-[#F87171] ltr-num" dir="ltr">${esc(fmtDisplay(splitComparison.singleNetLocal, country, fx))}</strong>
          </div>
          <span class="text-xs font-extrabold text-accent-2 text-center">${isAr ? 'مقابل' : 'vs'}</span>
          <div class="pack-trap-box is-smart">
            <span class="text-[10.5px] text-muted block">${esc(t('visual.topupTrapDouble'))}</span>
            <strong class="mono-num text-sm font-extrabold text-[#34D399] ltr-num" dir="ltr">${esc(fmtDisplay(splitComparison.splitNetLocal, country, fx))}</strong>
          </div>
        </div>
      </div>
    `;
  }

  function renderSingleControlsDrawerHtml(data) {
    const { country, device, fx, storeGrossLocal, monthlyCount, ownedCards, hasCbOwned } = data;
    const isAr = getLang() === 'ar';
    const showFxInput = country.code !== 'US';
    const fxStep = country.decimals === 3 ? '0.001' : '0.01';
    const isHuawei = device.id === 'huawei';
    const useLocal = isLocalDisplay(country);
    const activeCurCode = getActiveCurrencyCode(country);
    const customVal = useLocal ? roundDec(data.baseLocal, country.decimals) : roundDec(data.packUsd, 2);

    // Strict conditional field rules:
    // - cbPct/minTx/cap ONLY when gamer or custom is selected
    // - fxFeePct/crossBorderPct hidden when ONLY mada is selected
    const showCbFields = ownedCards.includes('gamer') || ownedCards.includes('custom');
    const isMadaOnly = ownedCards.length === 1 && ownedCards[0] === 'mada';
    const showFeeFields = !isMadaOnly;

    const deviceBtnsHtml = DEVICES.map(d => `
      <button type="button" onclick="TACTIKOPS_TOPUP.setDevice('${d.id}')" class="quick-chip ${d.id === st.device ? 'is-active' : ''}">
        ${esc(L(d.title))}
      </button>
    `).join('');

    const visiblePresets = CARD_PRESETS.filter(cp => !cp.saOnlyUi || country.code === 'SA');
    const cardBtnsHtml = visiblePresets.map(cp => {
      const owned = ownedCards.includes(cp.id);
      return `
        <button type="button" onclick="TACTIKOPS_TOPUP.toggleOwnedCard('${cp.id}')" class="quick-chip ${owned ? 'is-active' : ''}" aria-pressed="${owned}">
          ${esc(L(cp.short))}
        </button>
      `;
    }).join('');

    return `
      <details id="topup-controls-drawer" class="adv-drawer controls-drawer" ${controlsOpen ? 'open' : ''} ontoggle="TACTIKOPS_TOPUP.onToggleAdvanced(this.open)">
        <summary>
          <span class="text-xs sm:text-sm font-extrabold text-[#EAECEF]">${esc(t('v25.topupEditPricesDrawer'))}</span>
          <span class="flex items-center gap-2 text-xs text-muted">
            <span class="mono-num text-[11px] text-accent-2">${esc(L(device.title))}</span>
            <svg class="w-4 h-4 adv-chevron" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <path d="M5 7.5L10 12.5L15 7.5" stroke-linecap="square" />
            </svg>
          </span>
        </summary>
        <div class="adv-drawer-body space-y-4">
          <div class="space-y-2">
            <span class="text-xs font-bold text-muted block">${esc(t('topup.deviceLabel'))}</span>
            <div class="flex flex-wrap gap-1.5">${deviceBtnsHtml}</div>
          </div>

          <div class="space-y-2">
            <span class="text-xs font-bold text-muted block">${isAr ? 'البطاقات المتوفرة لديك (يمكن اختيار أكثر من بطاقة)' : 'Your available cards (multi-select)'}</span>
            <div class="flex flex-wrap gap-1.5">${cardBtnsHtml}</div>
          </div>

          <div class="p-3 rounded bg-[#080A0D] border border-white/[0.08] flex flex-wrap items-center gap-2.5">
            <label for="topup-custom-amount" class="text-xs font-bold text-[#EAECEF] shrink-0">${esc(t('topup.customAmountLabel', { cur: getActiveCurrencySymbol(country) }))}</label>
            <input id="topup-custom-amount" type="text" lang="en" inputmode="decimal" value="${customVal}" oninput="TACTIKOPS_TOPUP.onCustomAmountInput(this.value)" onchange="TACTIKOPS_TOPUP.commitCustomAmount(this.value)" class="tactik-input w-32 px-3 py-1.5 mono-num text-sm font-bold text-center" dir="ltr" />
            <span class="mono-num text-xs text-muted">${esc(activeCurCode)}</span>
          </div>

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

          ${renderStoreOverrideHtml(country, device, storeGrossLocal)}

          ${showCbFields ? `
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2 border-t border-white/[0.07]">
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
          ` : ''}

          ${showFeeFields ? `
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
          ` : ''}

          <div class="grid grid-cols-1 ${isHuawei ? 'sm:grid-cols-2' : 'sm:grid-cols-1'} gap-2.5 pt-2 border-t border-white/[0.07]">
            <div>
              <label for="topup-web-bonus" class="text-xs font-bold text-[#B4BAC5] block mb-1">${esc(t('topup.webBonusLabel'))}</label>
              <input id="topup-web-bonus" type="number" lang="en" inputmode="decimal" min="0" max="50" step="0.5" value="${st.webBonusPct}" onchange="TACTIKOPS_TOPUP.setRateField('webBonusPct', this.value)" class="tactik-input w-full px-3 py-2 mono-num text-sm font-bold text-center" dir="ltr" />
            </div>
            ${isHuawei ? `
              <div>
                <label for="topup-appgallery-pts" class="text-xs font-bold text-[#B4BAC5] block mb-1">${esc(t('topup.appGalleryPointsLabel'))}</label>
                <input id="topup-appgallery-pts" type="number" lang="en" inputmode="decimal" min="0" max="50" step="0.5" value="${st.appGalleryPointsPct}" onchange="TACTIKOPS_TOPUP.setRateField('appGalleryPointsPct', this.value)" class="tactik-input w-full px-3 py-2 mono-num text-sm font-bold text-center" dir="ltr" />
                <span class="mono-num text-[10px] text-accent-2 block mt-0.5">${esc(t('topup.appGalleryEstBadge'))}</span>
              </div>
            ` : ''}
          </div>

          ${hasCbOwned ? `
            <div class="tac-section space-y-2">
              <div class="flex items-center justify-between gap-2">
                <label for="topup-monthly-count" class="text-xs font-bold text-muted">${esc(t('topup.monthlyLabel'))}</label>
                <span id="topup-monthly-badge" class="mono-num text-xs font-bold text-accent-2">${monthlyCount}× / ${esc(t('topup.monthWord'))}</span>
              </div>
              <input id="topup-monthly-count" type="range" min="1" max="20" step="1" value="${monthlyCount}" oninput="TACTIKOPS_TOPUP.setMonthlyCount(this.value, true)" onchange="TACTIKOPS_TOPUP.setMonthlyCount(this.value, false)" class="w-full accent-[#FF6B1A] cursor-pointer" />
            </div>
          ` : ''}

          ${renderThresholdGaugeHtml(data)}

          <div class="pt-2 border-t border-white/[0.07]">
            <button type="button" onclick="TACTIKOPS_TOPUP.resetDefaults()" class="btn-ghost py-2 px-4 text-xs font-bold">
              ${esc(t('topup.resetBtn'))}
            </button>
          </div>
        </div>
      </details>
    `;
  }

  function render() {
    const root = document.getElementById('topup-root');
    if (!root) return;

    const data = computeAllRoutes();
    lastComputed = data;
    const {
      country, device, fx, packUsd, storeGrossLocal, monthlyCount,
      best, runnerUp, radarAlerts, usStateTaxPct, ownedCards, hasCbOwned, splitComparison
    } = data;
    const useLocal = isLocalDisplay(country);
    const step = currentStep === 2 ? 2 : 1;
    const isAr = getLang() === 'ar';

    const stepperHtml = `
      <nav class="guided-stepper-bar" aria-label="Top-Up Steps">
        <button type="button" id="topup-step-btn-1" onclick="TACTIKOPS_TOPUP.goToStep(1)" class="guided-step-btn ${step === 1 ? 'is-current' : 'is-done'}" ${step === 1 ? 'aria-current="step"' : ''}>
          <span class="guided-step-num" dir="ltr">1</span>
          <span>${esc(t('v25.topupStep1Label'))}</span>
        </button>
        <span class="guided-step-line ${step > 1 ? 'is-done' : ''}" aria-hidden="true"></span>
        <button type="button" id="topup-step-btn-2" onclick="TACTIKOPS_TOPUP.goToStep(2)" class="guided-step-btn ${step === 2 ? 'is-current' : ''}" ${step === 2 ? 'aria-current="step"' : ''}>
          <span class="guided-step-num" dir="ltr">2</span>
          <span>${esc(t('v25.topupStep2Label'))}</span>
        </button>
      </nav>
    `;

    let bodyHtml = '';

    if (step === 1) {
      const countryCards = COUNTRIES.map(c => {
        const active = c.code === st.country;
        return `
          <button type="button" data-country="${c.code}" onclick="TACTIKOPS_TOPUP.setCountry('${c.code}')" class="country-choice-btn min-h-[54px] ${active ? 'is-active' : ''}">
            ${getFlagSvg(c.code)}
            <div class="min-w-0">
              <strong class="text-sm block text-[#EAECEF] leading-tight truncate">${esc(L(c.shortName))}</strong>
              <span class="mono-num text-[11px] block mt-0.5 truncate ${active ? 'text-accent-2' : 'text-muted'}" dir="ltr">${esc(c.currency)}</span>
            </div>
          </button>
        `;
      }).join('');

      const packBtns = PACK_PRESETS.map(p => {
        const key = String(p);
        const active = st.packPreset === key;
        const gemsLabel = PACK_GEMS_MAP[key] || key;
        const tierLocal = getStoreTierPrice(country, p, fx, usStateTaxPct);
        const primaryPrice = useLocal ? fmtLocal(tierLocal, country) : fmtUsd(p);
        // Hide price trap badge when device === 'pc'
        const isSaTrap = country.code === 'SA' && key === '19.99' && device.id !== 'pc';
        return `
          <button type="button" data-pack="${p}" onclick="TACTIKOPS_TOPUP.setPackPreset('${p}')" class="guided-choice-btn is-centered min-h-[64px] ${active ? 'is-active' : ''}">
            <strong class="mono-num text-base sm:text-lg font-extrabold text-[#EAECEF] ltr-num" dir="ltr">${esc(gemsLabel)}</strong>
            <span class="mono-num text-xs font-bold ${active ? 'text-accent-2' : 'text-muted'} ltr-num" dir="ltr">${esc(primaryPrice)}</span>
            ${isSaTrap ? `<span class="text-[10px] font-bold text-[#FCA5A5]">${isAr ? 'فخ سعر المتجر' : 'Store price trap'}</span>` : ''}
          </button>
        `;
      }).join('');

      const visibleCards = CARD_PRESETS.filter(cp => !cp.saOnlyUi || country.code === 'SA');
      const cardMultiBtns = visibleCards.map(cp => {
        const selected = ownedCards.includes(cp.id);
        return `
          <button type="button" data-card-owned="${cp.id}" onclick="TACTIKOPS_TOPUP.toggleOwnedCard('${cp.id}')" class="guided-choice-btn min-h-[48px] text-start ${selected ? 'is-active' : ''}" aria-pressed="${selected}">
            <span class="flex items-center justify-between gap-2 w-full">
              <strong class="text-xs sm:text-sm font-extrabold text-[#EAECEF]">${esc(L(cp.short))}</strong>
              <span class="mono-num text-[11px] font-bold ${selected ? 'text-accent-2' : 'text-muted'}">${selected ? (isAr ? 'مفعّلة' : 'ON') : '+'}</span>
            </span>
          </button>
        `;
      }).join('');

      const monthlyChoices = [1, 2, 4, 8, 12];
      const monthlyBtns = monthlyChoices.map(cnt => `
        <button type="button" onclick="TACTIKOPS_TOPUP.setMonthlyCount(${cnt}, false)" class="quick-chip mono-num ${monthlyCount === cnt ? 'is-active' : ''}" dir="ltr">${cnt}×</button>
      `).join('');

      bodyHtml = `
        <div class="space-y-5">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <h2 class="font-display text-lg sm:text-xl font-extrabold text-[#EAECEF]">${esc(t('v25.topupStep1Title'))}</h2>
            ${renderCurrencyToggleHtml(country)}
          </div>

          <div class="space-y-2.5">
            <span class="text-xs font-bold text-muted block">${esc(t('v25.topupPickCountry'))}</span>
            <div class="grid grid-cols-2 sm:grid-cols-3 gap-2">${countryCards}</div>
          </div>

          <div class="tac-section space-y-2.5">
            <span class="text-xs font-bold text-muted block">${esc(t('v25.topupPickPack'))}</span>
            <div class="grid grid-cols-2 sm:grid-cols-5 gap-2">${packBtns}</div>
          </div>

          <div class="tac-section space-y-2.5">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <span class="text-xs font-bold text-muted block">${isAr ? 'وش البطاقات اللي عندك؟ (يمكنك اختيار أكثر من بطاقة)' : 'Which cards do you have? (multi-select)'}</span>
              <span class="mono-num text-[11px] text-accent-2">${ownedCards.length} ${isAr ? 'مختارة' : 'selected'}</span>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">${cardMultiBtns}</div>
          </div>

          ${hasCbOwned ? `
            <div class="p-3 rounded bg-[#080A0D] border border-white/[0.08] flex flex-wrap items-center justify-between gap-2.5">
              <div class="min-w-0">
                <span class="text-xs font-bold text-[#EAECEF] block">${isAr ? 'كم مرة تشحن شهرياً؟ (اختياري لحساب سقف الكاش باك)' : 'Monthly top-ups? (optional, for cashback cap)'}</span>
                <span class="mono-num text-[11px] text-muted">${monthlyCount}× / ${esc(t('topup.monthWord'))}</span>
              </div>
              <div class="flex flex-wrap items-center gap-1.5">${monthlyBtns}</div>
            </div>
          ` : ''}

          <div class="pt-1 flex justify-end">
            <button type="button" id="btn-topup-compare" onclick="TACTIKOPS_TOPUP.goToStep(2)" class="btn-molten w-full sm:w-auto min-w-[200px] min-h-[48px] px-7 py-3 text-sm sm:text-base">
              ${esc(t('v25.topupCompareNowBtn'))}
            </button>
          </div>
        </div>
      `;
    } else {
      const gemsLabel = PACK_GEMS_MAP[st.packPreset] || (useLocal ? fmtLocal(storeGrossLocal, country) : fmtUsd(packUsd));
      const bestNetRoll = useLocal ? best.netCostLocal : (best.netCostLocal / Math.max(0.0001, fx));
      const bestSaveRoll = useLocal ? best.cashSavingsPerTx : (best.cashSavingsPerTx / Math.max(0.0001, fx));
      const rollDec = useLocal ? country.decimals : 2;
      const rollPrefix = (!useLocal || country.code === 'US') ? '$' : '';
      const rollSuffix = (!useLocal || country.code === 'US') ? '' : ` ${L(country.symbol)}`;

      const channelKindBadge = best.isSplit
        ? (isAr ? 'مقسّمة 2×$9.99' : 'Split 2×$9.99')
        : (best.id === 'web_official'
            ? (isAr ? 'متجر الويب (دولار)' : 'Official Web (USD)')
            : (isAr ? 'باقة مفردة' : 'Single Pack'));

      // Separate bonus line (strictly decoupled from net cash paid)
      const bonusSeparateLine = best.bonusPct > 0
        ? (best.bonusKind === 'appgallery'
            ? (isAr
                ? `+${Number(best.bonusPct.toFixed(1))}% نقاط AppGallery إضافية (القيمة الفعلية تعادل ${fmtDisplay(best.effectiveCostLocal, country, fx)})`
                : `+${Number(best.bonusPct.toFixed(1))}% extra AppGallery points (effective value ${fmtDisplay(best.effectiveCostLocal, country, fx)})`)
            : (isAr
                ? `+${Number(best.bonusPct.toFixed(1))}% بونص عملة إضافية على الويب (القيمة الفعلية تعادل ${fmtDisplay(best.effectiveCostLocal, country, fx)})`
                : `+${Number(best.bonusPct.toFixed(1))}% extra web currency bonus (effective value ${fmtDisplay(best.effectiveCostLocal, country, fx)})`))
        : '';

      const madaForeignNote = (best.isLocalStoreCard && best.isForeignCurrency)
        ? (isAr
            ? `ملاحظة: مدى بطاقة محلية للمتجر — الدفع بالدولار على الويب يطبّق رسوم عملة البنك (${fmtPct(country.stdFxFeePct)}).`
            : `Note: Mada is a local-store card — USD web billing incurs standard bank FX fee (${fmtPct(country.stdFxFeePct)}).`)
        : '';

      // Single runner-up line (e.g., cheapest in-app option when web wins)
      let runnerUpHtml = '';
      if (runnerUp) {
        const diffLocal = roundDec(runnerUp.netCostLocal - best.netCostLocal, country.decimals);
        const runnerPrefix = (best.id === 'web_official' && (runnerUp.id === 'inapp_split' || runnerUp.id === 'inapp_card'))
          ? (isAr ? 'أرخص خيار داخل المتجر:' : 'Cheapest in-app option:')
          : (isAr ? 'ثاني أفضل خيار:' : 'Second-best option:');
        const diffText = diffLocal > 0.005
          ? (isAr ? `أغلى بـ ${fmtDisplay(diffLocal, country, fx)}` : `+${fmtDisplay(diffLocal, country, fx)} more`)
          : (diffLocal < -0.005
              ? (isAr ? `أقل نقداً بـ ${fmtDisplay(Math.abs(diffLocal), country, fx)} بدون البونص` : `${fmtDisplay(Math.abs(diffLocal), country, fx)} less cash without bonus`)
              : (isAr ? 'نفس الصافي النقدي' : 'Same cash net'));
        runnerUpHtml = `
          <div id="topup-runnerup-line" class="p-3 rounded bg-[#080A0D] border border-white/[0.08] flex flex-wrap items-center justify-between gap-2 text-xs">
            <div class="min-w-0">
              <span class="text-muted font-bold">${esc(runnerPrefix)}</span>
              <strong class="text-[#EAECEF] font-extrabold ms-1">${esc(runnerUp.title)}</strong>
              <span class="text-muted">• ${esc(runnerUp.cardName)}</span>
            </div>
            <div class="mono-num shrink-0 flex items-center gap-2">
              <strong class="text-[#EAECEF] ltr-num" dir="ltr">${esc(fmtDisplay(runnerUp.netCostLocal, country, fx))}</strong>
              <span class="text-accent-2 font-bold">(${esc(diffText)})</span>
            </div>
          </div>
        `;
      }

      // Single conditional alert (highest priority, zero contradictions with winning card)
      const primaryAlert = radarAlerts && radarAlerts.length > 0 ? radarAlerts[0] : null;
      const showVisualSplitLoop = Boolean(primaryAlert && primaryAlert.id === 'sa_pack19_split' && splitComparison);

      bodyHtml = `
        <div class="space-y-4">
          <!-- Single Decisive Winning Recipe Card -->
          <div class="result-hero-chamfer space-y-3">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div class="flex items-center gap-2 min-w-0">
                ${getFlagSvg(country.code, true)}
                <span class="text-xs font-extrabold text-accent-2">${esc(t('v25.topupBestNowTitle'))}</span>
              </div>
              <span class="mono-num text-xs text-muted ltr-num" dir="ltr">${esc(gemsLabel)} • ${esc(fmtDisplay(storeGrossLocal, country, fx))}</span>
            </div>

            <div class="space-y-1.5">
              <h2 class="font-display text-xl sm:text-2xl font-extrabold text-[#EAECEF]">${esc(best.title)}</h2>
              <div class="flex flex-wrap items-center gap-1.5 text-xs">
                <span class="status-chip is-live">${esc(channelKindBadge)}</span>
                <span class="status-chip">${esc(best.cardName)}</span>
                ${best.appliedCbPct > 0 ? `<span class="status-chip is-ok ltr-num" dir="ltr">${esc(fmtPct(best.appliedCbPct))} ${isAr ? 'كاش باك' : 'CB'}</span>` : ''}
                ${best.feeLocal > 0.005 ? `<span class="status-chip ltr-num" dir="ltr">+${esc(fmtPct(best.feeRate * 100))} ${isAr ? 'رسوم' : 'fee'}</span>` : ''}
              </div>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-white/[0.08]">
              <div>
                <span class="text-xs text-muted block">${isAr ? 'الصافي النقدي المدفوع فعلياً' : 'Actual Net Cash Paid'}</span>
                <strong class="tabular-big text-3xl sm:text-4xl font-extrabold text-[#EAECEF] inline-block mt-0.5 ltr-num" dir="ltr" data-roll-key="topup-net" data-roll-val="${bestNetRoll.toFixed(4)}" data-roll-dec="${rollDec}" data-roll-prefix="${esc(rollPrefix)}" data-roll-suffix="${esc(rollSuffix)}">${esc(fmtDisplay(best.netCostLocal, country, fx))}</strong>
              </div>
              <div>
                <span class="text-xs text-muted block">${isAr ? 'التوفير النقدي الحقيقي' : 'Real Cash Savings'}</span>
                <strong class="tabular-big text-3xl sm:text-4xl font-extrabold ${best.cashSavingsPerTx > 0.005 ? 'text-[#34D399]' : 'text-[#EAECEF]'} inline-block mt-0.5 ltr-num" dir="ltr" data-roll-key="topup-save" data-roll-val="${bestSaveRoll.toFixed(4)}" data-roll-dec="${rollDec}" data-roll-signed="1" data-roll-prefix="${esc(rollPrefix)}" data-roll-suffix="${esc(rollSuffix)}">${best.cashSavingsPerTx > 0.005 ? esc(fmtSignedDisplay(best.cashSavingsPerTx, country, fx)) : esc(fmtDisplay(0, country, fx))}</strong>
              </div>
            </div>

            ${bonusSeparateLine ? `
              <div id="topup-bonus-line" class="pt-2 border-t border-white/[0.07] text-xs font-bold text-[#34D399]">
                ${esc(bonusSeparateLine)}
              </div>
            ` : ''}

            ${madaForeignNote ? `
              <p class="text-[11.5px] text-accent-2 font-semibold">${esc(madaForeignNote)}</p>
            ` : ''}
          </div>

          <!-- Single Runner-Up Line -->
          ${runnerUpHtml}

          <!-- Single Conditional Alert (Only if Applicable, Zero Contradiction) -->
          ${primaryAlert ? `
            <aside id="topup-single-alert" data-radar-id="${esc(primaryAlert.id)}" class="p-3.5 rounded bg-[#14100C] border ${primaryAlert.severity === 'warn' ? 'border-[#FF6B1A]/55' : 'border-white/[0.12]'} space-y-2">
              <strong class="text-xs sm:text-sm font-extrabold text-accent-2 block">${esc(primaryAlert.title)}</strong>
              <p class="text-xs text-[#C7CDD8] leading-relaxed">${esc(primaryAlert.body)}</p>
              ${showVisualSplitLoop ? renderPackTrapVisualLoopHtml(country, fx, splitComparison) : ''}
            </aside>
          ` : ''}

          <!-- Single Clear Price Variance Note -->
          <p class="text-xs text-muted text-center">${esc(t('v25.topupPricesNote'))}</p>

          <!-- Primary Action Row (>= 48px) -->
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button type="button" id="btn-topup-back" onclick="TACTIKOPS_TOPUP.goToStep(1)" class="btn-ghost min-h-[48px] px-5 py-3 text-sm font-bold">
              ${esc(t('v25.backStepBtn'))}
            </button>
            <button type="button" id="btn-copy-topup" onclick="TACTIKOPS_TOPUP.copyComparison()" class="btn-molten min-h-[48px] px-5 py-3 text-sm flex items-center justify-center gap-2">
              <span>${esc(t('topup.copyBtn'))}</span>
            </button>
          </div>

          <!-- Single Merged Controls & Calibration Drawer -->
          ${renderSingleControlsDrawerHtml(data)}
        </div>
      `;
    }

    root.innerHTML = `
      <div class="tool-progress-track" aria-hidden="true">
        <div class="tool-progress-fill" style="width: ${step * 50}%"></div>
      </div>

      ${stepperHtml}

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
    currentStep = stepNum <= 1 ? 1 : 2;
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

    // Remove mada automatically when switching away from SA
    st.ownedCards = normalizeOwnedCards(st.ownedCards, next.code, next.code === 'SA' ? 'mada' : 'standard');
    if (st.cardPreset === 'mada' && next.code !== 'SA') {
      st.cardPreset = st.ownedCards[0] || 'standard';
    }
    if (!st.ownedCards.includes(st.cardPreset)) {
      st.cardPreset = st.ownedCards[0];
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
      if (id === 'pc') {
        st.storePriceOverrideLocal = null;
        overrideEditorOpen = false;
      }
      persist();
      render();
    }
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
    st.monthlyCount = Math.round(safeNum(val, 1, 1, 20));
    persist();
    if (partialOnly) {
      const badge = document.getElementById('topup-monthly-badge');
      if (badge) badge.textContent = `${st.monthlyCount}× / ${t('topup.monthWord')}`;
      return;
    }
    render();
  }

  function toggleOwnedCard(id) {
    const country = getCountry(st.country);
    const fx = getEffectiveFx(country);
    const preset = CARD_PRESETS.find(c => c.id === id);
    if (!preset || (preset.saOnlyUi && country.code !== 'SA')) return;

    const current = normalizeOwnedCards(st.ownedCards, country.code, st.cardPreset);
    let next;
    if (current.includes(id)) {
      if (current.length <= 1) return; // Always keep at least 1 card
      next = current.filter(x => x !== id);
    } else {
      next = [...current, id];
    }
    st.ownedCards = next;
    if (next.includes('custom')) {
      st.cardPreset = 'custom';
    } else if (next.includes('gamer')) {
      st.cardPreset = 'gamer';
      applyCardPresetValues('gamer', country, fx);
    } else {
      st.cardPreset = next[0];
      applyCardPresetValues(next[0], country, fx);
    }
    persist();
    render();
  }

  function setCardPreset(id) {
    const country = getCountry(st.country);
    const fx = getEffectiveFx(country);
    const preset = CARD_PRESETS.find(c => c.id === id);
    if (!preset) return;
    const safeId = (preset.saOnlyUi && country.code !== 'SA') ? 'standard' : preset.id;
    st.ownedCards = [safeId];
    st.cardPreset = safeId;
    applyCardPresetValues(safeId, country, fx);
    persist();
    render();
  }

  function onToggleAdvanced(isOpen) {
    controlsOpen = Boolean(isOpen);
  }

  function setCardField(field, val) {
    const country = getCountry(st.country);
    if (field === 'cashbackPct') st.cashbackPct = safeNum(val, 0, 0, 50);
    if (field === 'minTxLocal') st.minTxLocal = safeNum(val, 0, 0, 1000000);
    if (field === 'cashbackCapLocal') st.cashbackCapLocal = safeNum(val, 0, 0, 1000000);
    if (field === 'fxFeePct') st.fxFeePct = safeNum(val, 0, 0, 25);
    if (field === 'crossBorderLocalFeePct') st.crossBorderLocalFeePct = safeNum(val, 0, 0, 25);

    if (st.cardPreset !== 'gamer') {
      st.cardPreset = 'custom';
      if (!st.ownedCards.includes('custom')) {
        st.ownedCards = normalizeOwnedCards([...st.ownedCards, 'custom'], country.code, 'custom');
      }
    }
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
    controlsOpen = false;
    overrideEditorOpen = false;
    persist();
    render();
    if (typeof window.showToast === 'function') {
      window.showToast(t('topup.resetToast'), 'info');
    }
  }

  function buildCopyText() {
    const data = lastComputed || computeAllRoutes();
    const { country, device, fx, packUsd, storeGrossLocal, monthlyCount, best, runnerUp, storeOverrideActive, usStateTaxPct } = data;
    const useLocal = isLocalDisplay(country);
    const isAr = getLang() === 'ar';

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

    lines.push(`#1 (${t('topup.bestBadge')}) ${best.title} — ${best.cardName}`);
    lines.push(`   ${isAr ? 'الصافي النقدي' : 'Net Cash'}: ${fmtDisplay(best.netCostLocal, country, fx)} | ${isAr ? 'التوفير الحقيقي' : 'Real Savings'}: ${fmtSignedDisplay(best.cashSavingsPerTx, country, fx)}`);
    if (best.bonusPct > 0) {
      lines.push(`   +${Number(best.bonusPct.toFixed(1))}% ${isAr ? 'بونص عملة إضافية' : 'extra bonus'} (${t('topup.copyEffectiveLine', { val: fmtDisplay(best.effectiveCostLocal, country, fx) })})`);
    }
    if (runnerUp) {
      lines.push(`#2 ${runnerUp.title} — ${runnerUp.cardName}: ${fmtDisplay(runnerUp.netCostLocal, country, fx)}`);
    }
    lines.push('');
    lines.push(t('topup.copyNote'));
    lines.push('TactikOps | https://tactikops.pages.dev');
    return lines.join('\n');
  }

  function copyComparison() {
    const text = buildCopyText();
    const toastMsg = t('topup.copiedToast');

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

  function getState() {
    return { ...st, ownedCards: [...(st.ownedCards || [])], fxOverrides: { ...(st.fxOverrides || {}) } };
  }

  return {
    COUNTRIES,
    DEVICES,
    PACK_PRESETS,
    CARD_PRESETS,
    render,
    rerender: render,
    computeAllRoutes,
    renderThresholdGaugeHtml,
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
    setPackPreset,
    onCustomAmountInput,
    commitCustomAmount,
    setCustomPack,
    setMonthlyCount,
    toggleOwnedCard,
    setCardPreset,
    onToggleAdvanced,
    setCardField,
    setRateField,
    resetDefaults,
    copyComparison
  };
})();
