/* =====================================================================
   TactikOps — Smart Top-Up Comparator (js/topup.js)
   Smart Focus Flow • Original 4:3 SVG Flags • Local Currency Mode (SAR/AED/KWD/EUR/EGP <-> USD)
   Editable Estimated FX Rate • Cashback Cap Integrity • 100% Clean Legal Routes
   ===================================================================== */
'use strict';

window.TACTIKOPS_TOPUP = (() => {
  const STORAGE_KEY = 'tactikops_topup_v1';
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

  const COUNTRIES = [
    {
      code: 'SA', currency: 'SAR', symbol: { ar: 'ر.س', en: 'SAR' },
      fxToLocal: 3.75, decimals: 2, vatRate: 0.15, taxInclusiveStore: true,
      shortName: { ar: 'السعودية', en: 'Saudi Arabia' },
      meta: 'SAR • VAT incl.'
    },
    {
      code: 'AE', currency: 'AED', symbol: { ar: 'د.إ', en: 'AED' },
      fxToLocal: 3.6725, decimals: 2, vatRate: 0.05,
      shortName: { ar: 'الإمارات', en: 'UAE' },
      meta: 'AED • 5% VAT'
    },
    {
      code: 'KW', currency: 'KWD', symbol: { ar: 'د.ك', en: 'KWD' },
      fxToLocal: 0.307, decimals: 3, vatRate: 0,
      shortName: { ar: 'الكويت', en: 'Kuwait' },
      meta: 'KWD • 0% VAT'
    },
    {
      code: 'US', currency: 'USD', symbol: { ar: '$', en: '$' },
      fxToLocal: 1.0, decimals: 2, vatRate: 0,
      shortName: { ar: 'أمريكا', en: 'United States' },
      meta: 'USD • 0% VAT'
    },
    {
      code: 'EU', currency: 'EUR', symbol: { ar: '€', en: 'EUR' },
      fxToLocal: 0.92, decimals: 2, vatRate: 0.20,
      shortName: { ar: 'أوروبا', en: 'Europe' },
      meta: 'EUR • ~20% VAT'
    },
    {
      code: 'EG', currency: 'EGP', symbol: { ar: 'ج.م', en: 'EGP' },
      fxToLocal: 49.5, decimals: 2, vatRate: 0.14,
      shortName: { ar: 'مصر', en: 'Egypt' },
      meta: 'EGP • 14% VAT'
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

  // Actual Saudi App Store / Google Play tax-inclusive price tiers (VAT already included)
  const SA_STORE_TIERS = {
    '4.99': 19.99,
    '9.99': 39.99,
    '19.99': 79.99,
    '49.99': 199.99,
    '99.99': 399.99
  };
  const SA_CUSTOM_TAX_INCL_MULT = 1.07;

  const GAMER_MIN_TX_SAR = 50;
  const GAMER_FALLBACK_INTL_CB_PCT = 1.0;
  const GAMER_FALLBACK_LOCAL_CB_PCT = 0.6;

  const CARD_PRESETS = [
    {
      id: 'gamer',
      iconKey: 'card_gamer',
      cashbackPct: 10,
      capSar: 100,
      fxFeePct: 2.3,
      minTxSar: GAMER_MIN_TX_SAR,
      short: { ar: 'بطاقة ألعاب', en: 'Gamer Card' }
    },
    {
      id: 'travel',
      iconKey: 'card_travel',
      cashbackPct: 0,
      capSar: 0,
      fxFeePct: 0,
      short: { ar: 'بطاقة سفر', en: 'Travel Card' }
    },
    {
      id: 'standard',
      iconKey: 'card_standard',
      cashbackPct: 0,
      capSar: 0,
      fxFeePct: 2.5,
      short: { ar: 'بطاقة عادية', en: 'Standard' }
    },
    {
      id: 'custom',
      iconKey: 'card_custom',
      cashbackPct: null,
      capSar: null,
      fxFeePct: null,
      short: { ar: 'مخصص', en: 'Custom' }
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
    return CARD_PRESETS.find(c => c.id === id) || CARD_PRESETS[0];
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

  function convertSarCapToCountry(capSar, country, fxOverride) {
    if (!capSar || capSar <= 0) return 0;
    if (country.code === 'SA') return capSar;
    const fx = Number.isFinite(fxOverride) && fxOverride > 0 ? fxOverride : getEffectiveFx(country);
    const raw = (capSar / 3.75) * fx;
    return country.decimals === 3 ? Math.round(raw * 10) / 10 : Math.round(raw);
  }

  function defaultState() {
    return {
      country: 'SA',
      device: 'ios',
      currencyMode: 'local', // 'local' | 'usd'
      packPreset: '19.99',
      customPackUsd: 19.99,
      customPackLocal: 79.99,
      customInputSource: 'usd', // 'local' | 'usd'
      monthlyCount: 4,
      cardPreset: 'gamer',
      cashbackPct: 10,
      cashbackCapLocal: 100,
      fxFeePct: 2.3,
      webBonusPct: 5.0,
      voucherDiscountPct: 2.5,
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
      merged.monthlyCount = Math.round(safeNum(merged.monthlyCount, 4, 1, 20));
      if (!CARD_PRESETS.some(c => c.id === merged.cardPreset)) merged.cardPreset = def.cardPreset;
      merged.cashbackPct = safeNum(merged.cashbackPct, def.cashbackPct, 0, 50);
      merged.cashbackCapLocal = safeNum(merged.cashbackCapLocal, def.cashbackCapLocal, 0, 1000000);
      merged.fxFeePct = safeNum(merged.fxFeePct, def.fxFeePct, 0, 25);
      // Migrate legacy 2.0% Gamer Card default to accurate 2.3% (2% FX + 15% VAT on fee)
      if (merged.cardPreset === 'gamer' && Math.abs(merged.fxFeePct - 2.0) < 0.001) {
        merged.fxFeePct = 2.3;
      }
      merged.webBonusPct = safeNum(merged.webBonusPct, def.webBonusPct, 0, 50);
      merged.voucherDiscountPct = safeNum(merged.voucherDiscountPct, def.voucherDiscountPct, 0, 50);
      return merged;
    } catch {
      return def;
    }
  }

  let st = loadState();
  let currentStep = 1; // 1: Country/Device, 2: Pack/Monthly, 3: Card (+Advanced), 4: Comparison Output
  let advancedOpen = false;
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

  function getCardPresetSub(cp, country, fx) {
    const isAr = getLang() === 'ar';
    if (cp.id === 'gamer') {
      const cap = convertSarCapToCountry(cp.capSar, country, fx);
      const capStr = country.code === 'US' ? `$${cap}` : `${cap} ${L(country.symbol)}`;
      const minTag = country.code === 'SA'
        ? (isAr ? ' (≥50 ر.س)' : ' (≥50 SAR)')
        : '';
      return isAr
        ? `10% كاش باك${minTag} • سقف ${capStr} • 2.3% دولي`
        : `10% cashback${minTag} • ${capStr} cap • 2.3% FX`;
    }
    if (cp.id === 'travel') {
      return isAr ? '0% رسوم صرف دولية' : '0% international FX fee';
    }
    if (cp.id === 'standard') {
      return isAr ? '0% كاش باك • 2.5% رسوم دولية' : '0% cashback • 2.5% FX fee';
    }
    return isAr ? 'تعديل النسب والسقف يدوياً' : 'Edit rates & cap manually';
  }

  function getRouteSvg(id) {
    const svgs = window.TACTIKOPS_DATA?.TACTICAL_SVGS || {};
    if (id === 'web_official') return svgs.route_web || '';
    if (id === 'voucher') return svgs.route_voucher || '';
    if (id === 'inapp_card') return svgs.route_inapp || '';
    return svgs.route_baseline || '';
  }

  function getSaStoreTierPrice(packKey, fx) {
    const baseTier = SA_STORE_TIERS[String(packKey)];
    if (!baseTier) return null;
    const rate = fx && fx > 0 ? fx : 3.75;
    return roundDec(baseTier * (rate / 3.75), 2);
  }

  function resolveTaxInclusiveBase(country, fx, packUsd, baseLocal) {
    if (country.code === 'SA') {
      if (st.packPreset !== 'custom') {
        const tierPrice = getSaStoreTierPrice(st.packPreset, fx);
        if (tierPrice !== null) return tierPrice;
      }
      // Custom amount in SA: approximate tax-inclusive store multiplier (~1.07x USD converted)
      return roundDec(packUsd * fx * SA_CUSTOM_TAX_INCL_MULT, country.decimals);
    }
    return baseLocal * (1 + country.vatRate);
  }

  function computeCashback(grossLocal, monthlyCount, cashbackPct, cashbackCapLocal, opts = {}) {
    if (grossLocal <= 0 || monthlyCount <= 0) {
      return { perTx: 0, monthlyTotal: 0, capReached: false, belowMinTx: false, appliedCbPct: 0 };
    }

    let effectiveCbPct = cashbackPct;
    let belowMinTx = false;

    // Gamer Card (AlRajhi) 50 SAR minimum per transaction for 10% cashback
    if (opts.enforceGamerMin && opts.minTxLocal > 0 && grossLocal < opts.minTxLocal - 0.0001) {
      belowMinTx = true;
      effectiveCbPct = opts.isInternational ? GAMER_FALLBACK_INTL_CB_PCT : GAMER_FALLBACK_LOCAL_CB_PCT;
    }

    if (effectiveCbPct <= 0) {
      return { perTx: 0, monthlyTotal: 0, capReached: false, belowMinTx, appliedCbPct: 0 };
    }

    const uncappedMonthly = grossLocal * monthlyCount * (effectiveCbPct / 100);
    let actualMonthly = uncappedMonthly;
    let capReached = false;
    if (cashbackCapLocal > 0 && uncappedMonthly > cashbackCapLocal + 0.0001) {
      actualMonthly = cashbackCapLocal;
      capReached = true;
    }
    return {
      perTx: actualMonthly / monthlyCount,
      monthlyTotal: actualMonthly,
      capReached,
      belowMinTx,
      appliedCbPct: effectiveCbPct
    };
  }

  function resolvePackAmounts(country, fx) {
    if (st.packPreset === 'custom') {
      if (st.customInputSource === 'local' && country.code !== 'US') {
        const baseLocal = safeNum(st.customPackLocal, 79.99, 0.01, 10000000);
        const packUsd = baseLocal / fx;
        return { packUsd, baseLocal };
      }
      const packUsd = safeNum(st.customPackUsd, 19.99, 0.01, 100000);
      return { packUsd, baseLocal: packUsd * fx };
    }
    const packUsd = safeNum(st.packPreset, 19.99, 0.01, 100000);
    return { packUsd, baseLocal: packUsd * fx };
  }

  function computeAllRoutes() {
    const country = getCountry(st.country);
    const device = getDevice(st.device);
    const fx = getEffectiveFx(country);
    const { packUsd, baseLocal } = resolvePackAmounts(country, fx);
    const monthlyCount = Math.round(safeNum(st.monthlyCount, 4, 1, 20));
    const baseGrossLocal = resolveTaxInclusiveBase(country, fx, packUsd, baseLocal);

    const webBonusMult = 1 + (safeNum(st.webBonusPct, 5, 0, 50) / 100);
    const voucherDiscMult = Math.max(0.1, 1 - (safeNum(st.voucherDiscountPct, 2.5, 0, 50) / 100));
    const cardFxRate = safeNum(st.fxFeePct, 0, 0, 25) / 100;
    const cardCbPct = safeNum(st.cashbackPct, 0, 0, 50);
    const cardCbCap = safeNum(st.cashbackCapLocal, 0, 0, 1000000);
    const enforceGamerMin = st.cardPreset === 'gamer';
    const minTxLocal = country.code === 'SA'
      ? GAMER_MIN_TX_SAR
      : roundDec((GAMER_MIN_TX_SAR / 3.75) * fx, country.decimals);

    const baselineEffectiveLocal = baseGrossLocal * 1.025;

    function buildRoute(opts) {
      const grossLocal = opts.grossLocal;
      const fxLocal = grossLocal * opts.fxRate;
      const cb = computeCashback(grossLocal, monthlyCount, opts.cbPct, opts.cbCap, {
        enforceGamerMin: Boolean(opts.enforceGamerMin),
        minTxLocal,
        isInternational: opts.fxRate > 0.0001
      });
      const netCostLocal = Math.max(0.01, grossLocal + fxLocal - cb.perTx);
      const valueMult = opts.valueMult || 1;
      const effectiveCostLocal = netCostLocal / valueMult;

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
        grossLocal, fxLocal,
        cashbackPerTx: cb.perTx,
        cashbackMonthly: cb.monthlyTotal,
        capReached: cb.capReached,
        belowMinTx: cb.belowMinTx,
        appliedCbPct: cb.appliedCbPct,
        netCostLocal, effectiveCostLocal,
        valueMult,
        savingsPerTx, savingsMonthly, savingsAnnual, savingsPct,
        bonusPct: opts.bonusPct || 0
      };
    }

    const storeLabel = L(device.storeName);

    const routes = [
      buildRoute({
        id: 'web_official',
        title: t('topup.routeWebTitle'),
        subtitle: t('topup.routeWebSub', { bonus: st.webBonusPct }),
        safetyBadge: t('topup.safetyOfficial'),
        grossLocal: baseGrossLocal,
        fxRate: cardFxRate, cbPct: cardCbPct, cbCap: cardCbCap,
        enforceGamerMin,
        valueMult: webBonusMult, bonusPct: st.webBonusPct
      }),
      buildRoute({
        id: 'voucher',
        title: t('topup.routeVoucherTitle'),
        subtitle: t('topup.routeVoucherSub', { disc: st.voucherDiscountPct }),
        safetyBadge: t('topup.safetyVoucher'),
        grossLocal: baseGrossLocal * voucherDiscMult,
        fxRate: cardFxRate, cbPct: cardCbPct, cbCap: cardCbCap,
        enforceGamerMin,
        valueMult: 1
      }),
      buildRoute({
        id: 'inapp_card',
        title: t('topup.routeInAppTitle', { store: storeLabel }),
        subtitle: t('topup.routeInAppSub', { country: L(country.shortName) }),
        safetyBadge: t('topup.safetyOfficial'),
        grossLocal: baseGrossLocal,
        fxRate: cardFxRate, cbPct: cardCbPct, cbCap: cardCbCap,
        enforceGamerMin,
        valueMult: 1
      }),
      buildRoute({
        id: 'baseline',
        title: t('topup.routeBaselineTitle', { store: storeLabel }),
        subtitle: t('topup.routeBaselineSub'),
        safetyBadge: t('topup.safetyBaseline'),
        isBaseline: true,
        grossLocal: baseGrossLocal,
        fxRate: 0.025, cbPct: 0, cbCap: 0,
        enforceGamerMin: false,
        valueMult: 1
      })
    ];

    routes.sort((a, b) => {
      const diff = a.effectiveCostLocal - b.effectiveCostLocal;
      if (Math.abs(diff) > 0.0001) return diff;
      const tieOrder = { web_official: 0, voucher: 1, inapp_card: 2, baseline: 3 };
      return (tieOrder[a.id] ?? 9) - (tieOrder[b.id] ?? 9);
    });

    return {
      country, device, fx, packUsd, baseLocal, baseGrossLocal, monthlyCount, routes,
      best: routes[0],
      baseline: routes.find(r => r.isBaseline) || routes[routes.length - 1]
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

  function renderAdvancedDrawerHtml(country, fx) {
    const showFxInput = country.code !== 'US';
    const fxStep = country.decimals === 3 ? '0.001' : '0.01';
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
          ` : ''}

          <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div>
              <label for="topup-cb-pct" class="text-xs font-bold text-[#B4BAC5] block mb-1">${esc(t('topup.cbPctLabel'))}</label>
              <input id="topup-cb-pct" type="number" lang="en" inputmode="decimal" min="0" max="50" step="0.5" value="${st.cashbackPct}" onchange="TACTIKOPS_TOPUP.setCardField('cashbackPct', this.value)" class="tactik-input w-full px-3 py-2 mono-num text-sm font-bold text-center" dir="ltr" />
            </div>
            <div>
              <label for="topup-cb-cap" class="text-xs font-bold text-[#B4BAC5] block mb-1">${esc(t('topup.cbCapLabel', { cur: country.currency }))}</label>
              <input id="topup-cb-cap" type="number" lang="en" inputmode="decimal" min="0" max="1000000" step="1" value="${st.cashbackCapLocal}" onchange="TACTIKOPS_TOPUP.setCardField('cashbackCapLocal', this.value)" class="tactik-input w-full px-3 py-2 mono-num text-sm font-bold text-center" dir="ltr" />
            </div>
            <div>
              <label for="topup-fx-pct" class="text-xs font-bold text-[#B4BAC5] block mb-1">${esc(t('topup.fxPctLabel'))}</label>
              <input id="topup-fx-pct" type="number" lang="en" inputmode="decimal" min="0" max="25" step="0.1" value="${st.fxFeePct}" onchange="TACTIKOPS_TOPUP.setCardField('fxFeePct', this.value)" class="tactik-input w-full px-3 py-2 mono-num text-sm font-bold text-center" dir="ltr" />
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-white/[0.07]">
            <div>
              <label for="topup-web-bonus" class="text-xs font-bold text-[#B4BAC5] block mb-1">${esc(t('topup.webBonusLabel'))}</label>
              <input id="topup-web-bonus" type="number" lang="en" inputmode="decimal" min="0" max="50" step="0.5" value="${st.webBonusPct}" onchange="TACTIKOPS_TOPUP.setRateField('webBonusPct', this.value)" class="tactik-input w-full px-3 py-2 mono-num text-sm font-bold text-center" dir="ltr" />
            </div>
            <div>
              <label for="topup-voucher-disc" class="text-xs font-bold text-[#B4BAC5] block mb-1">${esc(t('topup.voucherDiscLabel'))}</label>
              <input id="topup-voucher-disc" type="number" lang="en" inputmode="decimal" min="0" max="50" step="0.5" value="${st.voucherDiscountPct}" onchange="TACTIKOPS_TOPUP.setRateField('voucherDiscountPct', this.value)" class="tactik-input w-full px-3 py-2 mono-num text-sm font-bold text-center" dir="ltr" />
            </div>
          </div>
        </div>
      </details>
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

      return `
        <div class="topup-route-row ${isBest ? 'is-best' : ''} space-y-3">
          <div class="flex flex-col sm:flex-row sm:items-start justify-between gap-2.5">
            <div class="flex items-start gap-2.5 min-w-0">
              ${getRouteSvg(r.id)}
              <div class="min-w-0 space-y-0.5">
                <div class="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                  <span class="mono-num text-xs font-extrabold ${isBest ? 'text-accent' : 'text-muted'}">${isBest ? esc(t('topup.bestBadge')) : `#${rankNum}`}</span>
                  <span class="text-[11px] font-semibold text-muted">${esc(r.safetyBadge)}</span>
                  ${r.capReached ? `<span class="mono-num text-[11px] font-bold text-accent-2">• ${esc(t('topup.capReachedBadge'))}</span>` : ''}
                  ${r.belowMinTx ? `<span class="inline-block text-[11px] font-bold text-[#F59E0B] bg-[#F59E0B]/10 border border-[#F59E0B]/30 px-1.5 py-0.5 rounded-sm">${esc(t('topup.gamerMinWarnBadge'))} (${r.appliedCbPct}%)</span>` : ''}
                </div>
                <h3 class="font-display text-sm sm:text-base font-extrabold text-[#EAECEF] leading-snug">${esc(r.title)}</h3>
                <p class="text-xs text-muted">${esc(r.subtitle)}</p>
                ${r.id === 'web_official' ? `<p class="text-[11px] text-[#B4BAC5] leading-snug pt-0.5">${esc(t('topup.webBonusEventNote'))}</p>` : ''}
              </div>
            </div>

            <div class="flex items-baseline justify-between sm:block ${isAr ? 'sm:text-left' : 'sm:text-right'} shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-white/[0.06] gap-2">
              <span class="text-[11px] text-muted sm:block">${esc(t('topup.netCostLabel'))}</span>
              <div class="${isAr ? 'text-left' : 'text-right'}">
                <span class="tabular-big text-lg sm:text-xl font-extrabold ${isBest ? 'text-accent-2' : 'text-[#EAECEF]'} inline-block ltr-num" dir="ltr">${esc(fmtDisplay(r.netCostLocal, country, fx))}</span>
                ${r.bonusPct > 0 ? `<span class="mono-num text-[11px] text-muted block">${esc(t('topup.effectiveAfterBonus', { val: fmtDisplay(r.effectiveCostLocal, country, fx), pct: r.bonusPct }))}</span>` : ''}
              </div>
            </div>
          </div>

          <div class="space-y-1">
            <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] mono-num">
              <span class="${savingsClass} font-bold">${esc(savePctTag)}</span>
              <span class="text-muted">${esc(t('topup.instantSavingsLabel'))}: <strong class="${savingsClass} inline-block ltr-num" dir="ltr">${r.isBaseline ? esc(t('topup.baselineZero')) : esc(fmtSignedDisplay(r.savingsPerTx, country, fx))}</strong></span>
            </div>
            <div class="data-bar-track">
              <div class="data-bar-fill ${isBest ? 'is-winner' : ''}" style="width: ${barWidth}%"></div>
            </div>
          </div>

          <div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 pt-2 border-t border-white/[0.07] text-[11px] mono-num text-muted">
            <span>${esc(t('topup.bkBase'))}: <span class="inline-block ltr-num" dir="ltr">${esc(fmtDisplay(r.grossLocal, country, fx))}</span></span>
            <span>${esc(t('topup.bkFx'))}: <span class="inline-block ltr-num" dir="ltr">+${esc(fmtDisplay(r.fxLocal, country, fx))}</span></span>
            <span>${esc(t('topup.bkCb'))}: <span class="inline-block ltr-num" dir="ltr">-${esc(fmtDisplay(r.cashbackPerTx, country, fx))}</span></span>
            <span class="${savingsClass} font-bold">${esc(t('topup.annualSavingsLabel', { count: monthlyCount }))}: <span class="inline-block ltr-num" dir="ltr">${r.isBaseline ? '—' : esc(fmtSignedDisplay(r.savingsAnnual, country, fx))}</span></span>
          </div>
        </div>
      `;
    }).join('');
  }

  function formatCrumbPackHtml(data) {
    const { country, fx, baseLocal, baseGrossLocal, monthlyCount } = data;
    const shownLocal = (country.code === 'SA' && isLocalDisplay(country)) ? baseGrossLocal : baseLocal;
    return `<span class="mono-num ltr-num" dir="ltr">${esc(fmtDisplay(shownLocal, country, fx))}</span><span class="opacity-45 mx-1" aria-hidden="true">•</span><span class="mono-num ltr-num" dir="ltr">${monthlyCount}×</span>`;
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
              <span class="mono-num text-[11px] font-bold uppercase tracking-widest text-accent-2">${esc(t('topup.lockTag'))}</span>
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
    const { country, device, fx, packUsd, baseLocal, monthlyCount, best } = data;
    const cardObj = getCardPreset(st.cardPreset);
    const useLocal = isLocalDisplay(country);
    const activeCurCode = getActiveCurrencyCode(country);

    // Interactive Top Summary Breadcrumb Bar with crisp 4:3 SVG Flag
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
        const saTierLocal = country.code === 'SA' ? getSaStoreTierPrice(p, fx) : null;
        const localShown = saTierLocal !== null ? saTierLocal : (p * fx);
        const primaryPrice = useLocal ? fmtLocal(localShown, country) : fmtUsd(p);
        const subRef = useLocal
          ? fmtUsd(p)
          : (country.code !== 'US' ? `≈ ${fmtLocal(localShown, country)}` : '');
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
      const customStep = useLocal && country.decimals === 3 ? '0.001' : '0.01';
      const customEqText = useLocal
        ? `≈ ${fmtUsd(packUsd)} USD`
        : (country.code !== 'US' ? `≈ ${fmtLocal(baseLocal, country)}` : '');

      const freqBtns = MONTHLY_PRESETS.map(cnt => `
        <button type="button" onclick="TACTIKOPS_TOPUP.setMonthlyCount(${cnt}, false)" class="quick-chip mono-num ${monthlyCount === cnt ? 'border-accent text-[#EAECEF]' : ''}">${cnt}×</button>
      `).join('');

      bodyHtml = `
        <div class="space-y-5">
          <div class="flex flex-wrap items-start justify-between gap-3">
            <div class="space-y-0.5">
              <h2 class="font-display text-lg sm:text-xl font-extrabold text-[#EAECEF]">${esc(t('topup.step2Title'))}</h2>
              <p class="text-xs sm:text-sm text-muted">${esc(t('topup.step2Sub'))}</p>
            </div>
            ${renderCurrencyToggleHtml(country)}
          </div>

          <div class="space-y-2.5">
            <div class="flex items-center justify-between gap-2">
              <span class="text-xs font-bold text-muted uppercase tracking-wider">${esc(t('topup.packLabel', { cur: activeCurCode }))}</span>
              ${country.code !== 'US' ? `<span class="mono-num text-[11px] text-muted ltr-num" dir="ltr">1 USD ≈ ${fx} ${country.currency}</span>` : ''}
            </div>
            <div class="grid grid-cols-2 sm:grid-cols-3 gap-2">${packBtns}</div>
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

          <div class="tac-section space-y-2.5">
            <div class="flex items-center justify-between gap-2">
              <label for="topup-monthly-count" class="text-xs font-bold text-muted uppercase tracking-wider">${esc(t('topup.monthlyLabel'))}</label>
              <span id="topup-monthly-badge" class="mono-num text-sm font-extrabold text-accent-2">${monthlyCount}× / ${esc(t('topup.monthWord'))}</span>
            </div>
            <input id="topup-monthly-count" type="range" min="1" max="20" step="1" value="${monthlyCount}" oninput="TACTIKOPS_TOPUP.setMonthlyCount(this.value, true)" onchange="TACTIKOPS_TOPUP.setMonthlyCount(this.value, false)" class="w-full accent-[#FF6B1A] cursor-pointer" />
            <div class="flex flex-wrap gap-1.5">${freqBtns}</div>
          </div>

          <div class="pt-3 border-t border-white/[0.07] flex items-center justify-between gap-2">
            <button type="button" onclick="TACTIKOPS_TOPUP.goToStep(1)" class="btn-ghost py-2.5 px-5 text-sm font-bold">${esc(t('topup.backBtn'))}</button>
            <button type="button" onclick="TACTIKOPS_TOPUP.goToStep(3)" class="btn-molten py-2.5 px-6 text-sm">${esc(t('topup.nextBtn'))}</button>
          </div>
        </div>
      `;
    } else if (currentStep === 3) {
      const cardBtns = CARD_PRESETS.map(cp => {
        const active = cp.id === st.cardPreset;
        return `
          <button type="button" data-card="${cp.id}" onclick="TACTIKOPS_TOPUP.pickCardAndAdvance('${cp.id}', this)" class="icon-choice-btn ${active ? 'is-active' : ''}">
            ${getTacticalSvg(cp.iconKey)}
            <div class="min-w-0">
              <strong class="text-sm block text-[#EAECEF] leading-snug">${esc(L(cp.short))}</strong>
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

          ${renderAdvancedDrawerHtml(country, fx)}

          <div class="pt-3 border-t border-white/[0.07] flex items-center justify-between gap-2">
            <button type="button" onclick="TACTIKOPS_TOPUP.goToStep(2)" class="btn-ghost py-2.5 px-5 text-sm font-bold">${esc(t('topup.backBtn'))}</button>
            <button type="button" id="btn-topup-compare" onclick="TACTIKOPS_TOPUP.goToStep(4)" class="btn-molten py-2.5 px-6 text-sm">${esc(t('topup.showResultsBtn'))}</button>
          </div>
        </div>
      `;
    } else {
      const shownPackLocal = country.code === 'SA' ? data.baseGrossLocal : baseLocal;
      const packMetaHtml = useLocal
        ? `<span class="inline-block ltr-num" dir="ltr">${esc(fmtLocal(shownPackLocal, country))}</span> <span class="inline-block ltr-num opacity-75" dir="ltr">(${esc(fmtUsd(packUsd))})</span> <span class="opacity-45">•</span> <span class="inline-block ltr-num" dir="ltr">${monthlyCount}×</span>`
        : `<span class="inline-block ltr-num" dir="ltr">${esc(fmtUsd(packUsd))}</span> <span class="opacity-45">•</span> <span class="inline-block ltr-num" dir="ltr">${monthlyCount}×</span>`;

      bodyHtml = `
        <div class="space-y-5">
          <!-- Chamfered #1 Winner Panel with Live Currency Switch -->
          <div class="result-hero-chamfer">
            <div class="flex flex-wrap items-center justify-between gap-2.5">
              <div class="flex items-center gap-2 min-w-0">
                ${getFlagSvg(country.code, true)}
                <span class="mono-num text-xs font-bold text-accent-2">${esc(t('topup.kpiBestTitle'))}</span>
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
                <strong class="tabular-big text-2xl sm:text-3xl font-extrabold text-[#EAECEF] inline-block mt-0.5 ltr-num" dir="ltr">${esc(fmtDisplay(best.netCostLocal, country, fx))}</strong>
              </div>
              <div>
                <span class="text-[11px] text-muted block">${esc(t('topup.kpiMonthlyTitle', { count: monthlyCount }))}</span>
                <strong class="tabular-big text-2xl sm:text-3xl font-extrabold text-[#34D399] inline-block mt-0.5 ltr-num" dir="ltr">${esc(fmtSignedDisplay(best.savingsMonthly, country, fx))}</strong>
              </div>
              <div>
                <span class="text-[11px] text-muted block">${esc(t('topup.kpiAnnualTitle'))}</span>
                <strong class="tabular-big text-2xl sm:text-3xl font-extrabold text-[#34D399] inline-block mt-0.5 ltr-num" dir="ltr">${esc(fmtSignedDisplay(best.savingsAnnual, country, fx))}</strong>
              </div>
            </div>
          </div>

          <!-- Ranked 4 Clean Legal Routes with Crisp Data Bars -->
          <div id="topup-routes-list" class="space-y-2.5">
            ${renderRoutesHtml(data)}
          </div>

          <!-- Collapsible Advanced Settings (Editable Estimated FX Rate, Cashback Cap, Rates) -->
          ${renderAdvancedDrawerHtml(country, fx)}

          <!-- Actions -->
          <div class="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <button type="button" id="btn-copy-topup" onclick="TACTIKOPS_TOPUP.copyComparison()" class="btn-molten flex-1 py-3 px-5 text-sm sm:text-base flex items-center justify-center gap-2">
              <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24" aria-hidden="true">
                <rect x="9" y="9" width="11" height="11" />
                <path stroke-linecap="square" d="M5 15H4V4h11v1" />
              </svg>
              <span>${esc(t('topup.copyBtn'))}</span>
            </button>
            <button type="button" onclick="TACTIKOPS_TOPUP.resetDefaults()" class="btn-ghost py-3 px-5 text-sm font-bold">
              ${esc(t('topup.resetBtn'))}
            </button>
          </div>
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
        <span class="focus-step-index"><strong>0${currentStep}</strong> / 04</span>
      </nav>

      <div class="p-4 sm:p-6">
        ${bodyHtml}
      </div>

      <!-- Quiet Compact Inline Mandatory Legal & Financial Disclosure (Red Rules #1 & #4) -->
      <div class="legal-inline-strip">
        <p>${t('topup.disclaimerCompact')}</p>
      </div>
    `;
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

  function setCountry(code) {
    const next = getCountry(code);
    const fx = getEffectiveFx(next);
    st.country = next.code;
    // Default to local currency for all non-US countries; USD for US
    st.currencyMode = next.code === 'US' ? 'usd' : 'local';
    if (st.cardPreset === 'gamer') {
      st.cashbackCapLocal = convertSarCapToCountry(100, next, fx);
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

    // Preserve exact economic amount when switching display/input currency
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
    if (preset.id !== 'custom') {
      st.cashbackPct = preset.cashbackPct;
      st.cashbackCapLocal = convertSarCapToCountry(preset.capSar, country, fx);
      st.fxFeePct = preset.fxFeePct;
    }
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
    st.cashbackPct = preset.cashbackPct;
    st.cashbackCapLocal = convertSarCapToCountry(preset.capSar, country, fx);
    st.fxFeePct = preset.fxFeePct;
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
    if (field === 'cashbackCapLocal') st.cashbackCapLocal = safeNum(val, 0, 0, 1000000);
    if (field === 'fxFeePct') st.fxFeePct = safeNum(val, 0, 0, 25);
    persist();
    render();
  }

  function setRateField(field, val) {
    if (field === 'webBonusPct') st.webBonusPct = safeNum(val, 5, 0, 50);
    if (field === 'voucherDiscountPct') st.voucherDiscountPct = safeNum(val, 2.5, 0, 50);
    persist();
    render();
  }

  function resetDefaults() {
    st = defaultState();
    advancedOpen = false;
    persist();
    render();
    if (typeof window.showToast === 'function') {
      window.showToast(t('topup.resetToast'), 'info');
    }
  }

  function copyComparison() {
    const data = lastComputed || computeAllRoutes();
    const { country, device, fx, packUsd, baseLocal, baseGrossLocal, monthlyCount, routes } = data;
    const useLocal = isLocalDisplay(country);
    const shownPackLocal = country.code === 'SA' ? baseGrossLocal : baseLocal;

    const headerLine = useLocal
      ? t('topup.copyHeader', {
          country: L(country.shortName),
          cur: country.currency,
          pack: fmtLocal(shownPackLocal, country),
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
    }
    lines.push('');

    routes.forEach((r, i) => {
      const rankTag = i === 0 ? `#1 (${t('topup.bestBadge')})` : `#${i + 1}`;
      const savePart = r.isBaseline
        ? t('topup.baselineZero')
        : `${fmtSignedDisplay(r.savingsPerTx, country, fx)} (${t('topup.copyAnnual')}: ${fmtSignedDisplay(r.savingsAnnual, country, fx)})`;
      lines.push(`${rankTag} ${r.title}`);
      lines.push(`   ${t('topup.netCostLabel')}: ${fmtDisplay(r.netCostLocal, country, fx)} | ${t('topup.instantSavingsLabel')}: ${savePart}`);
    });
    lines.push('');
    lines.push(t('topup.copyNote'));
    lines.push('TactikOps | https://tactikops.pages.dev');

    const text = lines.join('\n');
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

  return {
    render,
    rerender: render,
    computeAllRoutes,
    isQaUnlocked,
    hasQaUrlParam,
    exitQaMode,
    goToStep,
    setCountry,
    setCurrencyMode,
    setFxRate,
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
