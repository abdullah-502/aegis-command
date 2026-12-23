/* =====================================================================
   TactikOps — Smart Top-Up Comparator (js/topup.js)
   Smart Focus Flow (4 Focused Steps) • 2px Progress • Top Breadcrumb
   100% Clean Legal Routes • Crisp Data Bars • Collapsible Advanced Drawer
   ===================================================================== */
'use strict';

window.TACTIKOPS_TOPUP = (() => {
  const STORAGE_KEY = 'tactikops_topup_v1';

  const COUNTRIES = [
    { code: 'SA', currency: 'SAR', fxToLocal: 3.75, decimals: 2, vatRate: 0.15, shortName: { ar: 'السعودية', en: 'Saudi Arabia' }, meta: 'SAR • 15% VAT' },
    { code: 'AE', currency: 'AED', fxToLocal: 3.6725, decimals: 2, vatRate: 0.05, shortName: { ar: 'الإمارات', en: 'UAE' }, meta: 'AED • 5% VAT' },
    { code: 'KW', currency: 'KWD', fxToLocal: 0.307, decimals: 3, vatRate: 0, shortName: { ar: 'الكويت', en: 'Kuwait' }, meta: 'KWD • 0% VAT' },
    { code: 'US', currency: 'USD', fxToLocal: 1.0, decimals: 2, vatRate: 0, shortName: { ar: 'أمريكا', en: 'US' }, meta: 'USD' },
    { code: 'EU', currency: 'EUR', fxToLocal: 0.92, decimals: 2, vatRate: 0.20, shortName: { ar: 'أوروبا', en: 'Europe' }, meta: 'EUR • ~20% VAT' },
    { code: 'EG', currency: 'EGP', fxToLocal: 49.5, decimals: 2, vatRate: 0.14, shortName: { ar: 'مصر', en: 'Egypt' }, meta: 'EGP • 14% VAT' }
  ];

  const DEVICES = [
    { id: 'ios', short: 'iOS', label: { ar: 'iOS App Store', en: 'iOS App Store' }, storeName: { ar: 'App Store', en: 'App Store' } },
    { id: 'android', short: 'Android', label: { ar: 'Android Google Play', en: 'Android Google Play' }, storeName: { ar: 'Google Play', en: 'Google Play' } },
    { id: 'huawei', short: 'Huawei', label: { ar: 'Huawei AppGallery', en: 'Huawei AppGallery' }, storeName: { ar: 'AppGallery', en: 'AppGallery' } },
    { id: 'pc', short: 'PC', label: { ar: 'PC / Web', en: 'PC / Web' }, storeName: { ar: 'متجر PC الرسمي', en: 'Official PC Store' } }
  ];

  const PACK_PRESETS = [4.99, 9.99, 19.99, 49.99, 99.99];
  const MONTHLY_PRESETS = [1, 2, 4, 8, 12];

  const CARD_PRESETS = [
    {
      id: 'gamer',
      cashbackPct: 10,
      capSar: 100,
      fxFeePct: 2.0,
      short: { ar: 'بطاقة ألعاب', en: 'Gamer Card' },
      sub: { ar: '10% كاش باك • سقف 100 ر.س • 2% دولي', en: '10% cashback • 100 SAR cap • 2% FX' }
    },
    {
      id: 'travel',
      cashbackPct: 0,
      capSar: 0,
      fxFeePct: 0,
      short: { ar: 'بطاقة سفر', en: 'Travel Card' },
      sub: { ar: '0% رسوم صرف دولية', en: '0% international FX fee' }
    },
    {
      id: 'standard',
      cashbackPct: 0,
      capSar: 0,
      fxFeePct: 2.5,
      short: { ar: 'بطاقة عادية', en: 'Standard' },
      sub: { ar: '0% كاش باك • 2.5% رسوم دولية', en: '0% cashback • 2.5% FX fee' }
    },
    {
      id: 'custom',
      cashbackPct: null,
      capSar: null,
      fxFeePct: null,
      short: { ar: 'مخصص', en: 'Custom' },
      sub: { ar: 'ضبط النسب والسقف يدوياً', en: 'Edit rates & cap manually' }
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
    const n = Number(val);
    if (!Number.isFinite(n)) return fallback;
    return Math.min(max, Math.max(min, n));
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

  function convertSarCapToCountry(capSar, country) {
    if (!capSar || capSar <= 0) return 0;
    if (country.code === 'SA') return capSar;
    const raw = (capSar / 3.75) * country.fxToLocal;
    return country.decimals === 3 ? Math.round(raw * 10) / 10 : Math.round(raw);
  }

  function defaultState() {
    return {
      country: 'SA',
      device: 'ios',
      packPreset: '19.99',
      customPackUsd: 19.99,
      monthlyCount: 4,
      cardPreset: 'gamer',
      cashbackPct: 10,
      cashbackCapLocal: 100,
      fxFeePct: 2.0,
      webBonusPct: 5.0,
      voucherDiscountPct: 2.5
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
      const validPresets = [...PACK_PRESETS.map(String), 'custom'];
      if (!validPresets.includes(String(merged.packPreset))) merged.packPreset = def.packPreset;
      merged.packPreset = String(merged.packPreset);
      merged.customPackUsd = safeNum(merged.customPackUsd, 19.99, 0.99, 10000);
      merged.monthlyCount = Math.round(safeNum(merged.monthlyCount, 4, 1, 20));
      if (!CARD_PRESETS.some(c => c.id === merged.cardPreset)) merged.cardPreset = def.cardPreset;
      merged.cashbackPct = safeNum(merged.cashbackPct, def.cashbackPct, 0, 50);
      merged.cashbackCapLocal = safeNum(merged.cashbackCapLocal, def.cashbackCapLocal, 0, 1000000);
      merged.fxFeePct = safeNum(merged.fxFeePct, def.fxFeePct, 0, 25);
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

  function fmtMoney(amount, country) {
    const n = Number(amount);
    const safe = Number.isFinite(n) ? n : 0;
    const dec = country ? country.decimals : 2;
    return `${safe.toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec })} ${country.currency}`;
  }

  function fmtSignedMoney(amount, country) {
    const n = Number(amount);
    const safe = Number.isFinite(n) ? n : 0;
    const sign = safe > 0.0005 ? '+' : (safe < -0.0005 ? '-' : '');
    const dec = country ? country.decimals : 2;
    return `${sign}${Math.abs(safe).toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec })} ${country.currency}`;
  }

  function fmtRatio(val) {
    const n = Number(val);
    const safe = Number.isFinite(n) ? n : 0;
    return safe.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function getRouteSvg(id) {
    const svgs = window.TACTIKOPS_DATA?.TACTICAL_SVGS || {};
    if (id === 'web_official') return svgs.route_web || '';
    if (id === 'voucher') return svgs.route_voucher || '';
    if (id === 'inapp_card') return svgs.route_inapp || '';
    return svgs.route_baseline || '';
  }

  function computeCashback(grossLocal, monthlyCount, cashbackPct, cashbackCapLocal) {
    if (cashbackPct <= 0 || grossLocal <= 0 || monthlyCount <= 0) {
      return { perTx: 0, monthlyTotal: 0, capReached: false };
    }
    const uncappedMonthly = grossLocal * monthlyCount * (cashbackPct / 100);
    let actualMonthly = uncappedMonthly;
    let capReached = false;
    if (cashbackCapLocal > 0 && uncappedMonthly > cashbackCapLocal + 0.0001) {
      actualMonthly = cashbackCapLocal;
      capReached = true;
    }
    return { perTx: actualMonthly / monthlyCount, monthlyTotal: actualMonthly, capReached };
  }

  function computeAllRoutes() {
    const country = getCountry(st.country);
    const device = getDevice(st.device);
    const packUsd = st.packPreset === 'custom'
      ? safeNum(st.customPackUsd, 19.99, 0.99, 10000)
      : safeNum(st.packPreset, 19.99, 0.99, 10000);
    const monthlyCount = Math.round(safeNum(st.monthlyCount, 4, 1, 20));
    const baseLocal = packUsd * country.fxToLocal;
    const baseGrossLocal = baseLocal * (1 + country.vatRate);

    const webBonusMult = 1 + (safeNum(st.webBonusPct, 5, 0, 50) / 100);
    const voucherDiscMult = Math.max(0.1, 1 - (safeNum(st.voucherDiscountPct, 2.5, 0, 50) / 100));
    const cardFxRate = safeNum(st.fxFeePct, 0, 0, 25) / 100;
    const cardCbPct = safeNum(st.cashbackPct, 0, 0, 50);
    const cardCbCap = safeNum(st.cashbackCapLocal, 0, 0, 1000000);

    const baselineEffectiveLocal = baseGrossLocal * 1.025;

    function buildRoute(opts) {
      const grossLocal = opts.grossLocal;
      const fxLocal = grossLocal * opts.fxRate;
      const cb = computeCashback(grossLocal, monthlyCount, opts.cbPct, opts.cbCap);
      const netCostLocal = Math.max(0.01, grossLocal + fxLocal - cb.perTx);
      const valueMult = opts.valueMult || 1;
      const effectiveCostLocal = netCostLocal / valueMult;
      const valuePerLocalUnit = (baseGrossLocal * valueMult) / netCostLocal;
      const valuePerUsdPaid = (packUsd * valueMult) / (netCostLocal / country.fxToLocal);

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
        netCostLocal, effectiveCostLocal,
        valueMult, valuePerLocalUnit, valuePerUsdPaid,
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
        valueMult: webBonusMult, bonusPct: st.webBonusPct
      }),
      buildRoute({
        id: 'voucher',
        title: t('topup.routeVoucherTitle'),
        subtitle: t('topup.routeVoucherSub', { disc: st.voucherDiscountPct }),
        safetyBadge: t('topup.safetyVoucher'),
        grossLocal: baseGrossLocal * voucherDiscMult,
        fxRate: cardFxRate, cbPct: cardCbPct, cbCap: cardCbCap,
        valueMult: 1
      }),
      buildRoute({
        id: 'inapp_card',
        title: t('topup.routeInAppTitle', { store: storeLabel }),
        subtitle: t('topup.routeInAppSub', { country: L(country.shortName) }),
        safetyBadge: t('topup.safetyOfficial'),
        grossLocal: baseGrossLocal,
        fxRate: cardFxRate, cbPct: cardCbPct, cbCap: cardCbCap,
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
      country, device, packUsd, monthlyCount, routes,
      best: routes[0],
      baseline: routes.find(r => r.isBaseline) || routes[routes.length - 1]
    };
  }

  function renderAdvancedDrawerHtml(country) {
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
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div>
              <label for="topup-cb-pct" class="text-xs font-bold text-[#B4BAC5] block mb-1">${esc(t('topup.cbPctLabel'))}</label>
              <input id="topup-cb-pct" type="number" inputmode="decimal" min="0" max="50" step="0.5" value="${st.cashbackPct}" onchange="TACTIKOPS_TOPUP.setCardField('cashbackPct', this.value)" class="tactik-input w-full px-3 py-2 mono-num text-sm font-bold text-center" />
            </div>
            <div>
              <label for="topup-cb-cap" class="text-xs font-bold text-[#B4BAC5] block mb-1">${esc(t('topup.cbCapLabel', { cur: country.currency }))}</label>
              <input id="topup-cb-cap" type="number" inputmode="decimal" min="0" max="1000000" step="1" value="${st.cashbackCapLocal}" onchange="TACTIKOPS_TOPUP.setCardField('cashbackCapLocal', this.value)" class="tactik-input w-full px-3 py-2 mono-num text-sm font-bold text-center" />
            </div>
            <div>
              <label for="topup-fx-pct" class="text-xs font-bold text-[#B4BAC5] block mb-1">${esc(t('topup.fxPctLabel'))}</label>
              <input id="topup-fx-pct" type="number" inputmode="decimal" min="0" max="25" step="0.1" value="${st.fxFeePct}" onchange="TACTIKOPS_TOPUP.setCardField('fxFeePct', this.value)" class="tactik-input w-full px-3 py-2 mono-num text-sm font-bold text-center" />
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-white/[0.07]">
            <div>
              <label for="topup-web-bonus" class="text-xs font-bold text-[#B4BAC5] block mb-1">${esc(t('topup.webBonusLabel'))}</label>
              <input id="topup-web-bonus" type="number" inputmode="decimal" min="0" max="50" step="0.5" value="${st.webBonusPct}" onchange="TACTIKOPS_TOPUP.setRateField('webBonusPct', this.value)" class="tactik-input w-full px-3 py-2 mono-num text-sm font-bold text-center" />
            </div>
            <div>
              <label for="topup-voucher-disc" class="text-xs font-bold text-[#B4BAC5] block mb-1">${esc(t('topup.voucherDiscLabel'))}</label>
              <input id="topup-voucher-disc" type="number" inputmode="decimal" min="0" max="50" step="0.5" value="${st.voucherDiscountPct}" onchange="TACTIKOPS_TOPUP.setRateField('voucherDiscountPct', this.value)" class="tactik-input w-full px-3 py-2 mono-num text-sm font-bold text-center" />
            </div>
          </div>
        </div>
      </details>
    `;
  }

  function renderRoutesHtml(data) {
    const { country, monthlyCount, routes, best } = data;
    const isAr = getLang() === 'ar';

    return routes.map((r, idx) => {
      const isBest = idx === 0;
      const rankNum = idx + 1;
      const savingsClass = r.savingsPerTx > 0.005 ? 'text-[#34D399]' : (r.savingsPerTx < -0.005 ? 'text-[#F87171]' : 'text-muted');
      // Crisp relative efficiency bar (100% for #1 best value, scaled down proportionally for pricier routes)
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
                </div>
                <h3 class="font-display text-sm sm:text-base font-extrabold text-[#EAECEF] leading-snug">${esc(r.title)}</h3>
                <p class="text-xs text-muted">${esc(r.subtitle)}</p>
              </div>
            </div>

            <div class="flex items-baseline justify-between sm:block ${isAr ? 'sm:text-left' : 'sm:text-right'} shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-white/[0.06] gap-2">
              <span class="text-[11px] text-muted sm:block">${esc(t('topup.netCostLabel'))}</span>
              <div class="${isAr ? 'text-left' : 'text-right'}">
                <span class="tabular-big text-lg sm:text-xl font-extrabold ${isBest ? 'text-accent-2' : 'text-[#EAECEF]'} inline-block" dir="ltr">${esc(fmtMoney(r.netCostLocal, country))}</span>
                ${r.bonusPct > 0 ? `<span class="mono-num text-[11px] text-muted block">${esc(t('topup.effectiveAfterBonus', { val: fmtMoney(r.effectiveCostLocal, country), pct: r.bonusPct }))}</span>` : ''}
              </div>
            </div>
          </div>

          <!-- Crisp Data Bar Comparing Value Efficiency -->
          <div class="space-y-1">
            <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] mono-num">
              <span class="${savingsClass} font-bold">${esc(savePctTag)}</span>
              <span class="text-muted">${esc(t('topup.instantSavingsLabel'))}: <strong class="${savingsClass} inline-block" dir="ltr">${r.isBaseline ? esc(t('topup.baselineZero')) : esc(fmtSignedMoney(r.savingsPerTx, country))}</strong></span>
            </div>
            <div class="data-bar-track">
              <div class="data-bar-fill ${isBest ? 'is-winner' : ''}" style="width: ${barWidth}%"></div>
            </div>
          </div>

          <div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 pt-2 border-t border-white/[0.07] text-[11px] mono-num text-muted">
            <span>${esc(t('topup.bkBase'))}: <span class="inline-block" dir="ltr">${esc(fmtMoney(r.grossLocal, country))}</span></span>
            <span>${esc(t('topup.bkFx'))}: <span class="inline-block" dir="ltr">+${esc(fmtMoney(r.fxLocal, country))}</span></span>
            <span>${esc(t('topup.bkCb'))}: <span class="inline-block" dir="ltr">-${esc(fmtMoney(r.cashbackPerTx, country))}</span></span>
            <span class="${savingsClass} font-bold">${esc(t('topup.annualSavingsLabel', { count: monthlyCount }))}: <span class="inline-block" dir="ltr">${r.isBaseline ? '—' : esc(fmtSignedMoney(r.savingsAnnual, country))}</span></span>
          </div>
        </div>
      `;
    }).join('');
  }

  function render() {
    const root = document.getElementById('topup-root');
    if (!root) return;

    const data = computeAllRoutes();
    lastComputed = data;
    const { country, device, packUsd, monthlyCount, best } = data;
    const cardObj = getCardPreset(st.cardPreset);

    // Top Summary Breadcrumb Bar (Interactive: e.g. السعودية / iOS / $19.99 / بطاقة ألعاب)
    const crumbs = [
      { step: 1, label: `${L(country.shortName)} • ${device.short}` },
      { step: 2, label: `$${packUsd.toFixed(2)} • ${monthlyCount}×` },
      { step: 3, label: L(cardObj.short) },
      { step: 4, label: t('topup.crumbResult') }
    ];

    const crumbsHtml = crumbs.map((c, idx) => {
      const isCurrent = currentStep === c.step;
      const isDone = currentStep > c.step;
      const cls = isCurrent ? 'is-current' : (isDone ? 'is-done' : '');
      const sep = idx > 0 ? '<span class="focus-crumb-sep" aria-hidden="true">/</span>' : '';
      return `${sep}<button type="button" id="topup-crumb-${c.step}" onclick="TACTIKOPS_TOPUP.goToStep(${c.step})" class="focus-crumb-btn ${cls}" ${isCurrent ? 'aria-current="step"' : ''}>${esc(c.label)}</button>`;
    }).join('');

    let bodyHtml = '';

    if (currentStep === 1) {
      const countryCards = COUNTRIES.map(c => {
        const active = c.code === st.country;
        return `
          <button type="button" onclick="TACTIKOPS_TOPUP.setCountry('${c.code}')" class="event-choice-btn ${active ? 'is-active' : ''}">
            <strong class="text-sm block text-[#EAECEF]">${esc(L(c.shortName))}</strong>
            <span class="mono-num text-[11px] block mt-0.5 ${active ? 'text-accent-2' : 'text-muted'}">${esc(c.meta)}</span>
          </button>
        `;
      }).join('');

      const deviceCards = DEVICES.map(d => {
        const active = d.id === st.device;
        return `
          <button type="button" onclick="TACTIKOPS_TOPUP.pickDeviceAndAdvance('${d.id}', this)" class="day-pick-btn ${active ? 'is-active' : ''}">
            <span class="block">${esc(L(d.label))}</span>
          </button>
        `;
      }).join('');

      bodyHtml = `
        <div class="space-y-5">
          <div class="space-y-0.5">
            <h2 class="font-display text-lg sm:text-xl font-extrabold text-[#EAECEF]">${esc(t('topup.step1Title'))}</h2>
            <p class="text-xs sm:text-sm text-muted">${esc(t('topup.step1Sub'))}</p>
          </div>

          <div class="space-y-2">
            <div class="flex items-center justify-between gap-2">
              <span class="text-xs font-bold text-muted uppercase tracking-wider">${esc(t('topup.countryLabel'))}</span>
              <span class="mono-num text-xs text-muted">${esc(t('topup.countryNote', { fx: country.fxToLocal, cur: country.currency }))}</span>
            </div>
            <div class="grid grid-cols-2 sm:grid-cols-3 gap-2">${countryCards}</div>
          </div>

          <div class="tac-section space-y-2">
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
        return `<button type="button" onclick="TACTIKOPS_TOPUP.pickPackAndAdvance('${p}', this)" class="tier-btn mono-num py-3 text-base ${active ? 'is-active' : ''}">$${p.toFixed(2)}</button>`;
      }).join('') + `<button type="button" onclick="TACTIKOPS_TOPUP.setPackPreset('custom')" class="tier-btn py-3 ${st.packPreset === 'custom' ? 'is-active' : ''}">${esc(t('topup.customPackBtn'))}</button>`;

      const freqBtns = MONTHLY_PRESETS.map(cnt => `
        <button type="button" onclick="TACTIKOPS_TOPUP.setMonthlyCount(${cnt}, false)" class="quick-chip mono-num ${monthlyCount === cnt ? 'border-accent text-[#EAECEF]' : ''}">${cnt}×</button>
      `).join('');

      bodyHtml = `
        <div class="space-y-5">
          <div class="space-y-0.5">
            <h2 class="font-display text-lg sm:text-xl font-extrabold text-[#EAECEF]">${esc(t('topup.step2Title'))}</h2>
            <p class="text-xs sm:text-sm text-muted">${esc(t('topup.step2Sub'))}</p>
          </div>

          <div class="space-y-2.5">
            <span class="text-xs font-bold text-muted uppercase tracking-wider block">${esc(t('topup.packLabel'))}</span>
            <div class="grid grid-cols-3 gap-2">${packBtns}</div>
            ${st.packPreset === 'custom' ? `
              <div class="pt-2 flex items-center gap-2">
                <label for="topup-custom-usd" class="text-xs font-bold text-[#B4BAC5] shrink-0">${esc(t('topup.customUsdLabel'))}</label>
                <input id="topup-custom-usd" type="number" inputmode="decimal" min="0.99" max="10000" step="0.01" value="${packUsd}" onchange="TACTIKOPS_TOPUP.setCustomPack(this.value)" class="tactik-input w-36 px-3 py-2 mono-num text-base font-bold text-center" />
                <span class="mono-num text-xs text-muted">USD</span>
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
          <button type="button" onclick="TACTIKOPS_TOPUP.pickCardAndAdvance('${cp.id}', this)" class="topup-card-preset ${active ? 'is-active' : ''}">
            <strong class="text-sm block text-[#EAECEF]">${esc(L(cp.short))}</strong>
            <span class="text-xs block mt-0.5 ${active ? 'text-accent-2' : 'text-muted'}">${esc(L(cp.sub))}</span>
          </button>
        `;
      }).join('');

      bodyHtml = `
        <div class="space-y-5">
          <div class="space-y-0.5">
            <h2 class="font-display text-lg sm:text-xl font-extrabold text-[#EAECEF]">${esc(t('topup.step3Title'))}</h2>
            <p class="text-xs sm:text-sm text-muted">${esc(t('topup.step3Sub'))}</p>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">${cardBtns}</div>

          ${renderAdvancedDrawerHtml(country)}

          <div class="pt-3 border-t border-white/[0.07] flex items-center justify-between gap-2">
            <button type="button" onclick="TACTIKOPS_TOPUP.goToStep(2)" class="btn-ghost py-2.5 px-5 text-sm font-bold">${esc(t('topup.backBtn'))}</button>
            <button type="button" id="btn-topup-compare" onclick="TACTIKOPS_TOPUP.goToStep(4)" class="btn-molten py-2.5 px-6 text-sm">${esc(t('topup.showResultsBtn'))}</button>
          </div>
        </div>
      `;
    } else {
      bodyHtml = `
        <div class="space-y-5">
          <!-- Chamfered #1 Winner Panel -->
          <div class="result-hero-chamfer">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <span class="mono-num text-xs font-bold text-accent-2">${esc(t('topup.kpiBestTitle'))}</span>
              <span class="mono-num text-xs text-muted">$${packUsd.toFixed(2)} • ${monthlyCount}×/${esc(t('topup.monthWord'))}</span>
            </div>
            <h2 class="font-display text-lg sm:text-xl font-extrabold text-[#EAECEF] mt-1">${esc(best.title)}</h2>
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-3 pt-3 border-t border-white/[0.07]">
              <div>
                <span class="text-[11px] text-muted block">${esc(t('topup.netCostLabel'))}</span>
                <strong class="tabular-big text-2xl sm:text-3xl font-extrabold text-[#EAECEF] inline-block mt-0.5" dir="ltr">${esc(fmtMoney(best.netCostLocal, country))}</strong>
              </div>
              <div>
                <span class="text-[11px] text-muted block">${esc(t('topup.kpiMonthlyTitle', { count: monthlyCount }))}</span>
                <strong class="tabular-big text-2xl sm:text-3xl font-extrabold text-[#34D399] inline-block mt-0.5" dir="ltr">${esc(fmtSignedMoney(best.savingsMonthly, country))}</strong>
              </div>
              <div>
                <span class="text-[11px] text-muted block">${esc(t('topup.kpiAnnualTitle'))}</span>
                <strong class="tabular-big text-2xl sm:text-3xl font-extrabold text-[#34D399] inline-block mt-0.5" dir="ltr">${esc(fmtSignedMoney(best.savingsAnnual, country))}</strong>
              </div>
            </div>
          </div>

          <!-- Ranked 4 Clean Legal Routes with Crisp Data Bars -->
          <div id="topup-routes-list" class="space-y-2.5">
            ${renderRoutesHtml(data)}
          </div>

          <!-- Collapsible Advanced Settings (Closed by Default) -->
          ${renderAdvancedDrawerHtml(country)}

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
    st.country = next.code;
    if (st.cardPreset === 'gamer') {
      st.cashbackCapLocal = convertSarCapToCountry(100, next);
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
    }, reducedMotion() ? 0 : 180);
  }

  function setPackPreset(val) {
    st.packPreset = String(val);
    if (val !== 'custom') {
      st.customPackUsd = safeNum(val, 19.99, 0.99, 10000);
    }
    persist();
    render();
    if (val === 'custom' && window.TACTIKOPS_UI) {
      setTimeout(() => window.TACTIKOPS_UI.smartFocusInput('topup-custom-usd'), 50);
    }
  }

  function pickPackAndAdvance(val, btnEl) {
    st.packPreset = String(val);
    st.customPackUsd = safeNum(val, 19.99, 0.99, 10000);
    persist();
    if (btnEl) btnEl.classList.add('is-active', 'is-confirming');
    if (confirmTimer) clearTimeout(confirmTimer);
    confirmTimer = setTimeout(() => {
      confirmTimer = null;
      goToStep(3);
    }, reducedMotion() ? 0 : 180);
  }

  function setCustomPack(val) {
    st.packPreset = 'custom';
    st.customPackUsd = safeNum(val, 19.99, 0.99, 10000);
    persist();
    render();
  }

  function setMonthlyCount(val, partialOnly) {
    st.monthlyCount = Math.round(safeNum(val, 4, 1, 20));
    persist();
    if (partialOnly) {
      const badge = document.getElementById('topup-monthly-badge');
      if (badge) badge.textContent = `${st.monthlyCount}× / ${t('topup.monthWord')}`;
      const crumb = document.getElementById('topup-crumb-2');
      if (crumb) {
        const packUsd = st.packPreset === 'custom' ? st.customPackUsd : Number(st.packPreset);
        crumb.textContent = `$${packUsd.toFixed(2)} • ${st.monthlyCount}×`;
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
    if (preset.id !== 'custom') {
      st.cashbackPct = preset.cashbackPct;
      st.cashbackCapLocal = convertSarCapToCountry(preset.capSar, country);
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
    st.cashbackCapLocal = convertSarCapToCountry(preset.capSar, country);
    st.fxFeePct = preset.fxFeePct;
    persist();
    if (btnEl) btnEl.classList.add('is-active', 'is-confirming');
    if (confirmTimer) clearTimeout(confirmTimer);
    confirmTimer = setTimeout(() => {
      confirmTimer = null;
      goToStep(4);
    }, reducedMotion() ? 0 : 180);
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
    const { country, device, packUsd, monthlyCount, routes } = data;
    const lines = [
      t('topup.copyHeader', { country: L(country.shortName), cur: country.currency, usd: packUsd.toFixed(2) }),
      t('topup.copyMeta', { store: L(device.storeName), count: monthlyCount }),
      ''
    ];
    routes.forEach((r, i) => {
      const rankTag = i === 0 ? `#1 (${t('topup.bestBadge')})` : `#${i + 1}`;
      const savePart = r.isBaseline
        ? t('topup.baselineZero')
        : `${fmtSignedMoney(r.savingsPerTx, country)} (${t('topup.copyAnnual')}: ${fmtSignedMoney(r.savingsAnnual, country)})`;
      lines.push(`${rankTag} ${r.title}`);
      lines.push(`   ${t('topup.netCostLabel')}: ${fmtMoney(r.netCostLocal, country)} | ${t('topup.instantSavingsLabel')}: ${savePart}`);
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
    goToStep,
    setCountry,
    setDevice,
    pickDeviceAndAdvance,
    setPackPreset,
    pickPackAndAdvance,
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
